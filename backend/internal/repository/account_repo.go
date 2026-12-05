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

func (r *AccountRepository) List(ctx context.Context, userID string) ([]model.Account, error) {
	ctx, cancel := withQueryTimeout(ctx)
	defer cancel()

	const query = `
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

func (r *AccountRepository) Delete(ctx context.Context, userID, id string) error {
	ctx, cancel := withQueryTimeout(ctx)
	defer cancel()

	tx, err := r.pool.Begin(ctx)
	if err != nil {
		return fmt.Errorf("begin tx: %w", err)
	}
	defer tx.Rollback(ctx)

	var count int
	if err := tx.QueryRow(ctx, `SELECT COUNT(*)::int FROM public.accounts WHERE user_id = $1::uuid`, userID).Scan(&count); err != nil {
		return fmt.Errorf("count accounts: %w", err)
	}
	if count <= 1 {
		return ErrMinimumAccountRequired
	}

	tag, err := tx.Exec(ctx, `DELETE FROM public.accounts WHERE id = $1::uuid AND user_id = $2::uuid`, id, userID)
	if err != nil {
		return fmt.Errorf("delete account: %w", err)
	}
	if tag.RowsAffected() == 0 {
		return ErrNotFound
	}

	if err := tx.Commit(ctx); err != nil {
		return fmt.Errorf("commit account delete: %w", err)
	}
	return nil
}
