package repository

import (
	"context"
	"errors"
	"fmt"
	"math"
	"sort"
	"strings"
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
	"github.com/jackc/pgx/v5/pgxpool"

	"ra-finance-backend/internal/model"
)

type TransactionRepository struct {
	pool *pgxpool.Pool
}

func NewTransactionRepository(pool *pgxpool.Pool) *TransactionRepository {
	return &TransactionRepository{pool: pool}
}

// EncodeTransactionCursor builds a deterministic keyset pagination token: YYYY-MM-DD|RFC3339Nano|uuid.
func EncodeTransactionCursor(dateStr string, createdAt time.Time, id string) string {
	return fmt.Sprintf("%s|%s|%s", dateStr, createdAt.UTC().Format(time.RFC3339Nano), id)
}

// ParseTransactionCursor validates and decodes a keyset pagination token.
func ParseTransactionCursor(raw string) (string, time.Time, string, error) {
	parts := strings.Split(strings.TrimSpace(raw), "|")
	if len(parts) != 3 {
		return "", time.Time{}, "", NewValidationError("Format parameter cursor tidak valid.")
	}
	if _, err := time.Parse("2006-01-02", parts[0]); err != nil {
		return "", time.Time{}, "", NewValidationError("Format tanggal pada cursor tidak valid.")
	}
	createdAt, err := time.Parse(time.RFC3339Nano, parts[1])
	if err != nil {
		return "", time.Time{}, "", NewValidationError("Format waktu pada cursor tidak valid.")
	}
	if _, err := uuid.Parse(parts[2]); err != nil {
		return "", time.Time{}, "", NewValidationError("Format ID pada cursor tidak valid.")
	}
	return parts[0], createdAt.UTC(), parts[2], nil
}

// ListRecent fetches the top-N latest transactions for Dashboard without window-count overhead.
func (r *TransactionRepository) ListRecent(
	ctx context.Context,
	userID string,
	limit int,
) ([]model.TransactionWithRelations, error) {
	ctx, cancel := withQueryTimeout(ctx)
	defer cancel()

	if limit <= 0 {
		limit = 5
	}

	const query = `
		SELECT
			t.id::text,
			t.user_id::text,
			t.account_id::text,
			t.to_account_id::text,
			t.category_id::text,
			t.amount::double precision,
			t.type,
			t.date::text,
			t.note,
			t.created_at,
			c.id::text,
			c.name,
			c.icon_name,
			c.type,
			COALESCE(c.expense_nature, 'spending_limit'),
			a.id::text,
			a.name,
			a.icon_name,
			a.color,
			ta.id::text,
			ta.name
		FROM public.transactions t
		LEFT JOIN public.categories c ON c.id = t.category_id AND c.user_id = t.user_id
		LEFT JOIN public.accounts a ON a.id = t.account_id AND a.user_id = t.user_id
		LEFT JOIN public.accounts ta ON ta.id = t.to_account_id AND ta.user_id = t.user_id
		WHERE t.user_id = $1::uuid
		ORDER BY t.date DESC, t.created_at DESC, t.id DESC
		LIMIT $2
	`

	rows, err := r.pool.Query(ctx, query, userID, limit)
	if err != nil {
		return nil, fmt.Errorf("list recent transactions: %w", err)
	}
	defer rows.Close()

	items := make([]model.TransactionWithRelations, 0, limit)
	for rows.Next() {
		item, err := scanTransactionRow(rows)
		if err != nil {
			return nil, err
		}
		items = append(items, item)
	}
	if err := rows.Err(); err != nil {
		return nil, fmt.Errorf("iterate recent transactions: %w", err)
	}

	return items, nil
}

func (r *TransactionRepository) List(
	ctx context.Context,
	userID string,
	filter model.TransactionFilter,
	monthStart, nextMonthStart string,
) (model.TransactionListResult, error) {
	var (
		cursorDate      string
		cursorCreatedAt time.Time
		cursorID        string
	)
	if filter.Cursor != "" {
		var err error
		cursorDate, cursorCreatedAt, cursorID, err = ParseTransactionCursor(filter.Cursor)
		if err != nil {
			return model.TransactionListResult{}, err
		}
	}

	ctx, cancel := withQueryTimeout(ctx)
	defer cancel()

	baseConditions := []string{"t.user_id = $1::uuid"}
	baseArgs := []interface{}{userID}
	argIdx := 2

	if monthStart != "" && nextMonthStart != "" {
		baseConditions = append(baseConditions, fmt.Sprintf("t.date >= $%d::date AND t.date < $%d::date", argIdx, argIdx+1))
		baseArgs = append(baseArgs, monthStart, nextMonthStart)
		argIdx += 2
	}

	if filter.AccountID != "" {
		baseConditions = append(baseConditions, fmt.Sprintf("(t.account_id = $%d::uuid OR t.to_account_id = $%d::uuid)", argIdx, argIdx))
		baseArgs = append(baseArgs, filter.AccountID)
		argIdx++
	}

	if filter.CategoryID != "" {
		baseConditions = append(baseConditions, fmt.Sprintf("t.category_id = $%d::uuid", argIdx))
		baseArgs = append(baseArgs, filter.CategoryID)
		argIdx++
	}

	if filter.Type != "" {
		baseConditions = append(baseConditions, fmt.Sprintf("t.type = $%d", argIdx))
		baseArgs = append(baseArgs, filter.Type)
		argIdx++
	}

	if filter.Search != "" {
		searchPattern := "%" + filter.Search + "%"
		baseConditions = append(baseConditions, fmt.Sprintf(
			"(COALESCE(t.note, '') ILIKE $%d OR COALESCE(c.name, '') ILIKE $%d OR COALESCE(a.name, '') ILIKE $%d OR COALESCE(ta.name, '') ILIKE $%d)",
			argIdx, argIdx, argIdx, argIdx,
		))
		baseArgs = append(baseArgs, searchPattern)
		argIdx++
	}

	baseWhere := strings.Join(baseConditions, " AND ")

	// Accurate total count & income/expense summary across the active filter
	// (avoids total=0 bug when offset >= total and avoids scanning relations when Search is empty).
	aggJoins := ""
	if filter.Search != "" {
		aggJoins = `
			LEFT JOIN public.categories c ON c.id = t.category_id AND c.user_id = t.user_id
			LEFT JOIN public.accounts a ON a.id = t.account_id AND a.user_id = t.user_id
			LEFT JOIN public.accounts ta ON ta.id = t.to_account_id AND ta.user_id = t.user_id
		`
	}
	aggQuery := fmt.Sprintf(`
		SELECT
			COUNT(*)::int,
			COALESCE(SUM(CASE WHEN t.type = 'income' THEN t.amount ELSE 0 END), 0)::double precision,
			COALESCE(SUM(CASE WHEN t.type = 'expense' THEN t.amount ELSE 0 END), 0)::double precision
		FROM public.transactions t
		%s
		WHERE %s
	`, aggJoins, baseWhere)

	var (
		total        int
		totalIncome  float64
		totalExpense float64
	)
	if err := r.pool.QueryRow(ctx, aggQuery, baseArgs...).Scan(&total, &totalIncome, &totalExpense); err != nil {
		return model.TransactionListResult{}, fmt.Errorf("aggregate transactions: %w", err)
	}

	if total == 0 || (filter.Cursor == "" && filter.Offset > 0 && filter.Offset >= total) {
		return model.TransactionListResult{
			Items:        []model.TransactionWithRelations{},
			Total:        total,
			TotalIncome:  totalIncome,
			TotalExpense: totalExpense,
			HasMore:      false,
			NextCursor:   nil,
		}, nil
	}

	conditions := make([]string, len(baseConditions), len(baseConditions)+1)
	copy(conditions, baseConditions)
	args := make([]interface{}, len(baseArgs), len(baseArgs)+5)
	copy(args, baseArgs)
	itemArgIdx := argIdx

	if filter.Cursor != "" {
		conditions = append(conditions, fmt.Sprintf(
			"(t.date, t.created_at, t.id) < ($%d::date, $%d::timestamptz, $%d::uuid)",
			itemArgIdx, itemArgIdx+1, itemArgIdx+2,
		))
		args = append(args, cursorDate, cursorCreatedAt, cursorID)
		itemArgIdx += 3
	}

	whereClause := strings.Join(conditions, " AND ")

	limitClause := ""
	if filter.Limit > 0 {
		fetchLimit := filter.Limit + 1
		if filter.Cursor != "" {
			limitClause = fmt.Sprintf(" LIMIT $%d", itemArgIdx)
			args = append(args, fetchLimit)
		} else {
			limitClause = fmt.Sprintf(" LIMIT $%d OFFSET $%d", itemArgIdx, itemArgIdx+1)
			args = append(args, fetchLimit, filter.Offset)
		}
	}

	query := fmt.Sprintf(`
		SELECT
			t.id::text,
			t.user_id::text,
			t.account_id::text,
			t.to_account_id::text,
			t.category_id::text,
			t.amount::double precision,
			t.type,
			t.date::text,
			t.note,
			t.created_at,
			c.id::text,
			c.name,
			c.icon_name,
			c.type,
			COALESCE(c.expense_nature, 'spending_limit'),
			a.id::text,
			a.name,
			a.icon_name,
			a.color,
			ta.id::text,
			ta.name
		FROM public.transactions t
		LEFT JOIN public.categories c ON c.id = t.category_id AND c.user_id = t.user_id
		LEFT JOIN public.accounts a ON a.id = t.account_id AND a.user_id = t.user_id
		LEFT JOIN public.accounts ta ON ta.id = t.to_account_id AND ta.user_id = t.user_id
		WHERE %s
		ORDER BY t.date DESC, t.created_at DESC, t.id DESC%s
	`, whereClause, limitClause)

	rows, err := r.pool.Query(ctx, query, args...)
	if err != nil {
		return model.TransactionListResult{}, fmt.Errorf("list transactions: %w", err)
	}
	defer rows.Close()

	items := make([]model.TransactionWithRelations, 0)
	for rows.Next() {
		item, err := scanTransactionRow(rows)
		if err != nil {
			return model.TransactionListResult{}, err
		}
		items = append(items, item)
	}
	if err := rows.Err(); err != nil {
		return model.TransactionListResult{}, fmt.Errorf("iterate transactions: %w", err)
	}

	hasMore := false
	var nextCursor *string
	if filter.Limit > 0 && len(items) > filter.Limit {
		hasMore = true
		items = items[:filter.Limit]
		last := items[len(items)-1]
		cur := EncodeTransactionCursor(last.Date, last.CreatedAt, last.ID)
		nextCursor = &cur
	}

	return model.TransactionListResult{
		Items:        items,
		Total:        total,
		TotalIncome:  totalIncome,
		TotalExpense: totalExpense,
		HasMore:      hasMore,
		NextCursor:   nextCursor,
	}, nil
}

// Create inserts a transaction atomically after verifying ownership of referenced accounts & category
// and locking ALL affected account rows in deterministic order to prevent deadlocks and negative balances.
func (r *TransactionRepository) Create(ctx context.Context, userID string, input model.TransactionInput) (model.TransactionWithRelations, error) {
	ctx, cancel := withQueryTimeout(ctx)
	defer cancel()

	tx, err := r.pool.Begin(ctx)
	if err != nil {
		return model.TransactionWithRelations{}, fmt.Errorf("begin tx: %w", err)
	}
	defer tx.Rollback(ctx)

	if err := verifyTransactionReferences(ctx, tx, userID, input); err != nil {
		return model.TransactionWithRelations{}, err
	}

	nextEff := TxBalanceEffect{
		Type:        input.Type,
		AccountID:   input.AccountID,
		ToAccountID: input.ToAccountID,
		Amount:      input.Amount,
	}
	deltas := ComputeBalanceDeltasCents(nil, &nextEff)
	if err := lockAndCheckAccountBalances(ctx, tx, userID, deltas); err != nil {
		return model.TransactionWithRelations{}, err
	}

	const insertQuery = `
		INSERT INTO public.transactions (user_id, account_id, to_account_id, category_id, amount, type, date, note)
		VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5, $6, $7::date, $8)
		RETURNING id::text
	`

	var createdID string
	if err := tx.QueryRow(
		ctx,
		insertQuery,
		userID,
		input.AccountID,
		input.ToAccountID,
		input.CategoryID,
		input.Amount,
		string(input.Type),
		input.Date,
		input.Note,
	).Scan(&createdID); err != nil {
		return model.TransactionWithRelations{}, mapBalanceTriggerError(err, "insert transaction")
	}

	item, err := fetchTransactionByID(ctx, tx, userID, createdID)
	if err != nil {
		return model.TransactionWithRelations{}, err
	}

	if err := tx.Commit(ctx); err != nil {
		return model.TransactionWithRelations{}, fmt.Errorf("commit transaction create: %w", err)
	}
	return item, nil
}

// Update modifies a transaction atomically after verifying ownership, locking ALL affected accounts
// in deterministic order, and verifying net balance deltas will not make non-credit wallets negative.
func (r *TransactionRepository) Update(ctx context.Context, userID, id string, input model.TransactionInput) (model.TransactionWithRelations, error) {
	ctx, cancel := withQueryTimeout(ctx)
	defer cancel()

	tx, err := r.pool.Begin(ctx)
	if err != nil {
		return model.TransactionWithRelations{}, fmt.Errorf("begin tx: %w", err)
	}
	defer tx.Rollback(ctx)

	var (
		oldTypeStr string
		oldEff     TxBalanceEffect
	)
	err = tx.QueryRow(
		ctx,
		`SELECT type, account_id::text, to_account_id::text, amount::double precision
		 FROM public.transactions
		 WHERE id = $1::uuid AND user_id = $2::uuid
		 FOR UPDATE`,
		id,
		userID,
	).Scan(&oldTypeStr, &oldEff.AccountID, &oldEff.ToAccountID, &oldEff.Amount)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return model.TransactionWithRelations{}, ErrNotFound
		}
		return model.TransactionWithRelations{}, fmt.Errorf("lock existing transaction: %w", err)
	}
	oldEff.Type = model.TransactionType(oldTypeStr)

	if err := verifyTransactionReferences(ctx, tx, userID, input); err != nil {
		return model.TransactionWithRelations{}, err
	}

	newEff := TxBalanceEffect{
		Type:        input.Type,
		AccountID:   input.AccountID,
		ToAccountID: input.ToAccountID,
		Amount:      input.Amount,
	}
	deltas := ComputeBalanceDeltasCents(&oldEff, &newEff)
	if err := lockAndCheckAccountBalances(ctx, tx, userID, deltas); err != nil {
		return model.TransactionWithRelations{}, err
	}

	const updateQuery = `
		UPDATE public.transactions
		SET type = $3,
		    amount = $4,
		    account_id = $5::uuid,
		    to_account_id = $6::uuid,
		    category_id = $7::uuid,
		    date = $8::date,
		    note = $9
		WHERE id = $1::uuid AND user_id = $2::uuid
	`

	tag, err := tx.Exec(
		ctx,
		updateQuery,
		id,
		userID,
		string(input.Type),
		input.Amount,
		input.AccountID,
		input.ToAccountID,
		input.CategoryID,
		input.Date,
		input.Note,
	)
	if err != nil {
		return model.TransactionWithRelations{}, mapBalanceTriggerError(err, "update transaction")
	}
	if tag.RowsAffected() == 0 {
		return model.TransactionWithRelations{}, ErrNotFound
	}

	item, err := fetchTransactionByID(ctx, tx, userID, id)
	if err != nil {
		return model.TransactionWithRelations{}, err
	}

	if err := tx.Commit(ctx); err != nil {
		return model.TransactionWithRelations{}, fmt.Errorf("commit transaction update: %w", err)
	}
	return item, nil
}

// Delete removes a user's transaction atomically after locking affected accounts and ensuring reversing it won't leave non-credit wallets negative.
func (r *TransactionRepository) Delete(ctx context.Context, userID, id string) error {
	ctx, cancel := withQueryTimeout(ctx)
	defer cancel()

	tx, err := r.pool.Begin(ctx)
	if err != nil {
		return fmt.Errorf("begin tx: %w", err)
	}
	defer tx.Rollback(ctx)

	var (
		oldTypeStr string
		oldEff     TxBalanceEffect
	)
	err = tx.QueryRow(
		ctx,
		`SELECT type, account_id::text, to_account_id::text, amount::double precision
		 FROM public.transactions
		 WHERE id = $1::uuid AND user_id = $2::uuid
		 FOR UPDATE`,
		id,
		userID,
	).Scan(&oldTypeStr, &oldEff.AccountID, &oldEff.ToAccountID, &oldEff.Amount)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return ErrNotFound
		}
		return fmt.Errorf("lock transaction for delete: %w", err)
	}
	oldEff.Type = model.TransactionType(oldTypeStr)

	deltas := ComputeBalanceDeltasCents(&oldEff, nil)
	if err := lockAndCheckAccountBalances(ctx, tx, userID, deltas); err != nil {
		return err
	}

	tag, err := tx.Exec(ctx, `DELETE FROM public.transactions WHERE id = $1::uuid AND user_id = $2::uuid`, id, userID)
	if err != nil {
		return mapBalanceTriggerError(err, "delete transaction")
	}
	if tag.RowsAffected() == 0 {
		return ErrNotFound
	}

	if err := tx.Commit(ctx); err != nil {
		return fmt.Errorf("commit transaction delete: %w", err)
	}
	return nil
}

// TxBalanceEffect captures only the balance-affecting fields of a transaction.
type TxBalanceEffect struct {
	Type        model.TransactionType
	AccountID   string
	ToAccountID *string
	Amount      float64
}

func moneyToCents(amount float64) int64 {
	return int64(math.Round(amount * 100))
}

// ComputeBalanceDeltasCents calculates exact integer-cent balance changes per affected account ID
// for reversing `prev` (if non-nil) and applying `next` (if non-nil).
func ComputeBalanceDeltasCents(prev, next *TxBalanceEffect) map[string]int64 {
	deltas := make(map[string]int64, 2)
	apply := func(eff *TxBalanceEffect, sign int64) {
		if eff == nil {
			return
		}
		cents := moneyToCents(eff.Amount) * sign
		switch eff.Type {
		case model.TransactionTypeIncome:
			deltas[eff.AccountID] += cents
		case model.TransactionTypeExpense:
			deltas[eff.AccountID] -= cents
		case model.TransactionTypeTransfer:
			deltas[eff.AccountID] -= cents
			if eff.ToAccountID != nil && *eff.ToAccountID != "" {
				deltas[*eff.ToAccountID] += cents
			}
		}
	}
	apply(prev, -1)
	apply(next, 1)
	return deltas
}

// SortedDeltaAccountIDs returns ALL distinct non-empty account IDs involved in deltasCents
// (both negative and positive/zero deltas) sorted deterministically to prevent deadlocks.
func SortedDeltaAccountIDs(deltasCents map[string]int64) []string {
	ids := make([]string, 0, len(deltasCents))
	for id := range deltasCents {
		if id != "" {
			ids = append(ids, id)
		}
	}
	sort.Strings(ids)
	return ids
}

// ValidateBalanceDeltasCents ensures no account with a negative net delta falls below zero.
func ValidateBalanceDeltasCents(balancesCents map[string]int64, names map[string]string, deltasCents map[string]int64) error {
	return ValidateAccountBalancesCents(balancesCents, names, nil, deltasCents)
}

// ValidateAccountBalancesCents ensures no non-credit account with a negative net delta falls below zero.
func ValidateAccountBalancesCents(
	balancesCents map[string]int64,
	names map[string]string,
	accountTypes map[string]model.AccountType,
	deltasCents map[string]int64,
) error {
	ids := make([]string, 0, len(deltasCents))
	for id, d := range deltasCents {
		if d < 0 {
			if accountTypes != nil && accountTypes[id] == model.AccountTypeCredit {
				continue
			}
			ids = append(ids, id)
		}
	}
	sort.Strings(ids)

	for _, id := range ids {
		cur := balancesCents[id]
		delta := deltasCents[id]
		if cur+delta < 0 {
			name := names[id]
			if name == "" {
				name = "tersebut"
			}
			return NewValidationError(fmt.Sprintf(
				"Saldo dompet %s tidak mencukupi (tersedia %s).",
				name,
				formatIDRShortFromCents(cur),
			))
		}
	}
	return nil
}

func lockAndCheckAccountBalances(ctx context.Context, tx pgx.Tx, userID string, deltasCents map[string]int64) error {
	// Lock ALL affected accounts (both negative and positive deltas) in sorted order
	// so concurrent opposing transfers (A->B and B->A) can never deadlock inside triggers.
	ids := SortedDeltaAccountIDs(deltasCents)
	if len(ids) == 0 {
		return nil
	}

	balancesCents := make(map[string]int64, len(ids))
	names := make(map[string]string, len(ids))
	accountTypes := make(map[string]model.AccountType, len(ids))

	for _, id := range ids {
		var (
			name    string
			accType string
			cents   int64
		)
		err := tx.QueryRow(
			ctx,
			`SELECT name, type, ROUND(balance * 100)::bigint
			 FROM public.accounts
			 WHERE id = $1::uuid AND user_id = $2::uuid
			 FOR UPDATE`,
			id,
			userID,
		).Scan(&name, &accType, &cents)
		if err != nil {
			if errors.Is(err, pgx.ErrNoRows) {
				return NewValidationError("Dompet tidak ditemukan.")
			}
			return fmt.Errorf("lock account balance: %w", err)
		}
		names[id] = name
		accountTypes[id] = model.AccountType(accType)
		balancesCents[id] = cents
	}

	return ValidateAccountBalancesCents(balancesCents, names, accountTypes, deltasCents)
}

func mapBalanceTriggerError(err error, action string) error {
	var pgErr *pgconn.PgError
	if errors.As(err, &pgErr) && pgErr.Code == "P0001" && pgErr.Message != "" {
		return NewValidationError(pgErr.Message)
	}
	return fmt.Errorf("%s: %w", action, err)
}

func formatIDRShortFromCents(cents int64) string {
	rupiah := cents / 100
	sign := ""
	if rupiah < 0 {
		sign = "-"
		rupiah = -rupiah
	}
	s := fmt.Sprintf("%d", rupiah)
	n := len(s)
	if n <= 3 {
		return sign + "Rp" + s
	}
	var b strings.Builder
	b.WriteString(sign)
	b.WriteString("Rp")
	rem := n % 3
	if rem > 0 {
		b.WriteString(s[:rem])
		if n > rem {
			b.WriteByte('.')
		}
	}
	for i := rem; i < n; i += 3 {
		if i > rem {
			b.WriteByte('.')
		}
		b.WriteString(s[i : i+3])
	}
	return b.String()
}

func verifyTransactionReferences(ctx context.Context, tx pgx.Tx, userID string, input model.TransactionInput) error {
	var srcOwned bool
	if err := tx.QueryRow(
		ctx,
		`SELECT EXISTS(SELECT 1 FROM public.accounts WHERE id = $1::uuid AND user_id = $2::uuid)`,
		input.AccountID,
		userID,
	).Scan(&srcOwned); err != nil {
		return fmt.Errorf("verify source account: %w", err)
	}
	if !srcOwned {
		return NewValidationError("Dompet sumber dana tidak ditemukan.")
	}

	if input.Type == model.TransactionTypeTransfer {
		if input.ToAccountID == nil {
			return NewValidationError("Pilih dompet tujuan.")
		}
		var dstOwned bool
		if err := tx.QueryRow(
			ctx,
			`SELECT EXISTS(SELECT 1 FROM public.accounts WHERE id = $1::uuid AND user_id = $2::uuid)`,
			*input.ToAccountID,
			userID,
		).Scan(&dstOwned); err != nil {
			return fmt.Errorf("verify destination account: %w", err)
		}
		if !dstOwned {
			return NewValidationError("Dompet tujuan tidak ditemukan.")
		}
	} else if input.CategoryID != nil {
		var catType string
		err := tx.QueryRow(
			ctx,
			`SELECT type FROM public.categories WHERE id = $1::uuid AND user_id = $2::uuid`,
			*input.CategoryID,
			userID,
		).Scan(&catType)
		if err != nil {
			if errors.Is(err, pgx.ErrNoRows) {
				return NewValidationError("Kategori tidak ditemukan.")
			}
			return fmt.Errorf("verify category: %w", err)
		}
		if catType != string(input.Type) {
			return NewValidationError("Kategori tidak sesuai dengan tipe transaksi.")
		}
	}

	return nil
}

func fetchTransactionByID(ctx context.Context, tx pgx.Tx, userID, id string) (model.TransactionWithRelations, error) {
	const query = `
		SELECT
			t.id::text,
			t.user_id::text,
			t.account_id::text,
			t.to_account_id::text,
			t.category_id::text,
			t.amount::double precision,
			t.type,
			t.date::text,
			t.note,
			t.created_at,
			c.id::text,
			c.name,
			c.icon_name,
			c.type,
			COALESCE(c.expense_nature, 'spending_limit'),
			a.id::text,
			a.name,
			a.icon_name,
			a.color,
			ta.id::text,
			ta.name
		FROM public.transactions t
		LEFT JOIN public.categories c ON c.id = t.category_id AND c.user_id = t.user_id
		LEFT JOIN public.accounts a ON a.id = t.account_id AND a.user_id = t.user_id
		LEFT JOIN public.accounts ta ON ta.id = t.to_account_id AND ta.user_id = t.user_id
		WHERE t.id = $1::uuid AND t.user_id = $2::uuid
	`

	rows, err := tx.Query(ctx, query, id, userID)
	if err != nil {
		return model.TransactionWithRelations{}, fmt.Errorf("fetch transaction: %w", err)
	}
	defer rows.Close()

	if !rows.Next() {
		if err := rows.Err(); err != nil {
			return model.TransactionWithRelations{}, fmt.Errorf("fetch transaction rows: %w", err)
		}
		return model.TransactionWithRelations{}, ErrNotFound
	}
	item, err := scanTransactionRow(rows)
	if err != nil {
		return model.TransactionWithRelations{}, err
	}
	return item, nil
}

func scanTransactionRow(rows pgx.Rows) (model.TransactionWithRelations, error) {
	var item model.TransactionWithRelations
	var (
		catID, catName, catIcon, catType *string
		catExpenseNature                 string
		accID, accName, accIcon, accColor *string
		toAccID, toAccName                *string
	)

	if err := rows.Scan(
		&item.ID,
		&item.UserID,
		&item.AccountID,
		&item.ToAccountID,
		&item.CategoryID,
		&item.Amount,
		&item.Type,
		&item.Date,
		&item.Note,
		&item.CreatedAt,
		&catID,
		&catName,
		&catIcon,
		&catType,
		&catExpenseNature,
		&accID,
		&accName,
		&accIcon,
		&accColor,
		&toAccID,
		&toAccName,
	); err != nil {
		return model.TransactionWithRelations{}, fmt.Errorf("scan transaction: %w", err)
	}

	if catID != nil && catName != nil && catType != nil {
		item.Category = &model.TransactionCategoryRel{
			ID:            *catID,
			Name:          *catName,
			IconName:      catIcon,
			Type:          model.CategoryKind(*catType),
			ExpenseNature: catExpenseNature,
		}
	}
	if accID != nil && accName != nil {
		item.Account = &model.TransactionAccountRel{
			ID:       *accID,
			Name:     *accName,
			IconName: accIcon,
			Color:    accColor,
		}
	}
	if toAccID != nil && toAccName != nil {
		item.ToAccount = &model.TransactionToAccountRel{
			ID:   *toAccID,
			Name: *toAccName,
		}
	}

	return item, nil
}
