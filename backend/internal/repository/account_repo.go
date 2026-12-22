package repository

import (
	"context"
	"errors"
	"fmt"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"

	"ra-finance-backend/internal/model"
)

type AccountRepository struct {
	pool *pgxpool.Pool
}

func NewAccountRepository(pool *pgxpool.Pool) *AccountRepository {
	return &AccountRepository{pool: pool}
}

func (r *AccountRepository) List(ctx context.Context, userID string, includeTxCount bool) ([]model.Account, error) {
	ctx, cancel := withQueryTimeout(ctx)
	defer cancel()

	const queryFast = `
		SELECT
			a.id::text,
			a.user_id::text,
			a.name,
			a.type,
			a.balance::double precision,
			a.account_number,
			a.icon_name,
			a.color,
			a.is_archived,
			a.created_at,
			0::int AS tx_count
		FROM public.accounts a
		WHERE a.user_id = $1::uuid AND a.is_archived = false
		ORDER BY a.created_at ASC
	`

	const queryWithTxCount = `
		SELECT
			a.id::text,
			a.user_id::text,
			a.name,
			a.type,
			a.balance::double precision,
			a.account_number,
			a.icon_name,
			a.color,
			a.is_archived,
			a.created_at,
			COALESCE(txc.cnt, 0)::int AS tx_count
		FROM public.accounts a
		LEFT JOIN (
			SELECT acc_id, COUNT(*)::int AS cnt
			FROM (
				SELECT account_id AS acc_id
				FROM public.transactions
				WHERE user_id = $1::uuid
				UNION ALL
				SELECT to_account_id AS acc_id
				FROM public.transactions
				WHERE user_id = $1::uuid AND to_account_id IS NOT NULL
			) sub
			GROUP BY acc_id
		) txc ON txc.acc_id = a.id
		WHERE a.user_id = $1::uuid AND a.is_archived = false
		ORDER BY a.created_at ASC
	`

	selectedQuery := queryFast
	if includeTxCount {
		selectedQuery = queryWithTxCount
	}

	rows, err := r.pool.Query(ctx, selectedQuery, userID)
	if err != nil {
		if isUndefinedColumnError(err) {
			return r.listLegacyWithoutArchiveCol(ctx, userID, includeTxCount)
		}
		return nil, fmt.Errorf("list accounts: %w", err)
	}
	defer rows.Close()

	accounts := make([]model.Account, 0)
	for rows.Next() {
		var a model.Account
		if err := rows.Scan(
			&a.ID,
			&a.UserID,
			&a.Name,
			&a.Type,
			&a.Balance,
			&a.AccountNumber,
			&a.IconName,
			&a.Color,
			&a.IsArchived,
			&a.CreatedAt,
			&a.TxCount,
		); err != nil {
			return nil, fmt.Errorf("scan account: %w", err)
		}
		accounts = append(accounts, a)
	}
	if err := rows.Err(); err != nil {
		return nil, fmt.Errorf("iterate accounts: %w", err)
	}

	return accounts, nil
}

func (r *AccountRepository) listLegacyWithoutArchiveCol(ctx context.Context, userID string, includeTxCount bool) ([]model.Account, error) {
	query := `
		SELECT
			a.id::text,
			a.user_id::text,
			a.name,
			a.type,
			a.balance::double precision,
			a.account_number,
			a.icon_name,
			a.color,
			a.created_at,
			0::int AS tx_count
		FROM public.accounts a
		WHERE a.user_id = $1::uuid
		ORDER BY a.created_at ASC
	`
	if includeTxCount {
		query = `
			SELECT
				a.id::text,
				a.user_id::text,
				a.name,
				a.type,
				a.balance::double precision,
				a.account_number,
				a.icon_name,
				a.color,
				a.created_at,
				COALESCE(txc.cnt, 0)::int AS tx_count
			FROM public.accounts a
			LEFT JOIN (
				SELECT acc_id, COUNT(*)::int AS cnt
				FROM (
					SELECT account_id AS acc_id
					FROM public.transactions
					WHERE user_id = $1::uuid
					UNION ALL
					SELECT to_account_id AS acc_id
					FROM public.transactions
					WHERE user_id = $1::uuid AND to_account_id IS NOT NULL
				) sub
				GROUP BY acc_id
			) txc ON txc.acc_id = a.id
			WHERE a.user_id = $1::uuid
			ORDER BY a.created_at ASC
		`
	}

	rows, err := r.pool.Query(ctx, query, userID)
	if err != nil {
		return nil, fmt.Errorf("list accounts: %w", err)
	}
	defer rows.Close()

	accounts := make([]model.Account, 0)
	for rows.Next() {
		var a model.Account
		if err := rows.Scan(
			&a.ID,
			&a.UserID,
			&a.Name,
			&a.Type,
			&a.Balance,
			&a.AccountNumber,
			&a.IconName,
			&a.Color,
			&a.CreatedAt,
			&a.TxCount,
		); err != nil {
			return nil, fmt.Errorf("scan account: %w", err)
		}
		accounts = append(accounts, a)
	}
	if err := rows.Err(); err != nil {
		return nil, fmt.Errorf("iterate accounts: %w", err)
	}
	return accounts, nil
}

func (r *AccountRepository) Create(ctx context.Context, userID string, input model.AccountInput, openingBalance float64) (model.Account, error) {
	ctx, cancel := withQueryTimeout(ctx)
	defer cancel()

	const query = `
		INSERT INTO public.accounts (user_id, name, type, balance, account_number, icon_name, color)
		VALUES ($1::uuid, $2, $3, $4, $5, $6, $7)
		RETURNING
			id::text,
			user_id::text,
			name,
			type,
			balance::double precision,
			account_number,
			icon_name,
			color,
			created_at
	`

	var a model.Account
	err := r.pool.QueryRow(
		ctx,
		query,
		userID,
		input.Name,
		string(input.Type),
		openingBalance,
		input.AccountNumber,
		input.IconName,
		input.Color,
	).Scan(
		&a.ID,
		&a.UserID,
		&a.Name,
		&a.Type,
		&a.Balance,
		&a.AccountNumber,
		&a.IconName,
		&a.Color,
		&a.CreatedAt,
	)
	if err != nil {
		return model.Account{}, fmt.Errorf("create account: %w", err)
	}

	return a, nil
}

// Update modifies account metadata only; balance is intentionally immutable here.
func (r *AccountRepository) Update(ctx context.Context, userID, id string, input model.AccountInput) (model.Account, error) {
	ctx, cancel := withQueryTimeout(ctx)
	defer cancel()

	const query = `
		UPDATE public.accounts
		SET name = $3,
		    type = $4,
		    account_number = $5,
		    icon_name = $6,
		    color = $7
		WHERE id = $1::uuid AND user_id = $2::uuid
		RETURNING
			id::text,
			user_id::text,
			name,
			type,
			balance::double precision,
			account_number,
			icon_name,
			color,
			created_at
	`

	var a model.Account
	err := r.pool.QueryRow(
		ctx,
		query,
		id,
		userID,
		input.Name,
		string(input.Type),
		input.AccountNumber,
		input.IconName,
		input.Color,
	).Scan(
		&a.ID,
		&a.UserID,
		&a.Name,
		&a.Type,
		&a.Balance,
		&a.AccountNumber,
		&a.IconName,
		&a.Color,
		&a.CreatedAt,
	)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return model.Account{}, ErrNotFound
		}
		return model.Account{}, fmt.Errorf("update account: %w", err)
	}

	return a, nil
}

// Delete removes or archives a wallet safely while locking all active user accounts with FOR UPDATE
// to enforce at least 1 active wallet and mapping P0001 trigger errors to HTTP 422 ValidationError.
func (r *AccountRepository) Delete(ctx context.Context, userID, id string, archiveRequested bool) (bool, error) {
	ctx, cancel := withQueryTimeout(ctx)
	defer cancel()

	tx, err := r.pool.Begin(ctx)
	if err != nil {
		return false, fmt.Errorf("begin tx: %w", err)
	}
	defer tx.Rollback(ctx)

	// Lock all active accounts of this user in deterministic order so concurrent deletes/archives
	// cannot leave the user with 0 active accounts.
	rows, err := tx.Query(
		ctx,
		`SELECT id::text
		 FROM public.accounts
		 WHERE user_id = $1::uuid AND is_archived = false
		 ORDER BY id ASC
		 FOR UPDATE`,
		userID,
	)
	if err != nil {
		return false, fmt.Errorf("lock active accounts: %w", err)
	}
	activeIDs := make([]string, 0, 8)
	targetIsActive := false
	for rows.Next() {
		var accID string
		if err := rows.Scan(&accID); err != nil {
			rows.Close()
			return false, fmt.Errorf("scan locked account: %w", err)
		}
		activeIDs = append(activeIDs, accID)
		if accID == id {
			targetIsActive = true
		}
	}
	if err := rows.Err(); err != nil {
		rows.Close()
		return false, fmt.Errorf("iterate locked accounts: %w", err)
	}
	rows.Close()

	if !targetIsActive {
		var alreadyArchived bool
		err := tx.QueryRow(
			ctx,
			`SELECT is_archived FROM public.accounts WHERE id = $1::uuid AND user_id = $2::uuid FOR UPDATE`,
			id,
			userID,
		).Scan(&alreadyArchived)
		if err != nil {
			if errors.Is(err, pgx.ErrNoRows) {
				return false, ErrNotFound
			}
			return false, fmt.Errorf("check target account: %w", err)
		}
		if archiveRequested && alreadyArchived {
			if err := tx.Commit(ctx); err != nil {
				return false, fmt.Errorf("commit noop archive: %w", err)
			}
			return true, nil
		}
	} else if len(activeIDs) <= 1 {
		return false, ErrMinimumAccountRequired
	}

	if archiveRequested {
		tag, err := tx.Exec(
			ctx,
			`UPDATE public.accounts SET is_archived = true WHERE id = $1::uuid AND user_id = $2::uuid`,
			id,
			userID,
		)
		if err != nil {
			return false, fmt.Errorf("archive account: %w", err)
		}
		if tag.RowsAffected() == 0 {
			return false, ErrNotFound
		}
		if err := tx.Commit(ctx); err != nil {
			return false, fmt.Errorf("commit account archive: %w", err)
		}
		return true, nil
	}

	tag, err := tx.Exec(ctx, `DELETE FROM public.accounts WHERE id = $1::uuid AND user_id = $2::uuid`, id, userID)
	if err != nil {
		return false, mapBalanceTriggerError(err, "delete account")
	}
	if tag.RowsAffected() == 0 {
		return false, ErrNotFound
	}

	if err := tx.Commit(ctx); err != nil {
		return false, fmt.Errorf("commit account delete: %w", err)
	}
	return false, nil
}
