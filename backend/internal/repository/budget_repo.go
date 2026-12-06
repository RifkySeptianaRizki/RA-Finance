package repository

import (
	"context"
	"errors"
	"fmt"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
	"github.com/jackc/pgx/v5/pgxpool"

	"ra-finance-backend/internal/model"
)

type BudgetRepository struct {
	pool *pgxpool.Pool
}

func NewBudgetRepository(pool *pgxpool.Pool) *BudgetRepository {
	return &BudgetRepository{pool: pool}
}

func (r *BudgetRepository) ListWithSpend(ctx context.Context, userID, monthStart, nextMonthStart string) ([]model.BudgetWithSpend, error) {
	ctx, cancel := withQueryTimeout(ctx)
	defer cancel()

	const query = `
		SELECT
			b.id::text,
			b.user_id::text,
			b.category_id::text,
			b.limit_amount::double precision,
			b.created_at,
			c.id::text,
			c.name,
			c.icon_name,
			c.type,
			COALESCE(c.expense_nature, 'spending_limit') AS expense_nature,
			COALESCE(sp.spent, 0)::double precision AS spent
		FROM public.budgets b
		LEFT JOIN public.categories c ON c.id = b.category_id AND c.user_id = b.user_id
		LEFT JOIN (
			SELECT category_id, SUM(amount)::double precision AS spent
			FROM public.transactions
			WHERE user_id = $1::uuid
			  AND type = 'expense'
			  AND date >= $2::date
			  AND date < $3::date
			  AND category_id IS NOT NULL
			GROUP BY category_id
		) sp ON sp.category_id = b.category_id
		WHERE b.user_id = $1::uuid
		ORDER BY b.created_at ASC
	`

	rows, err := r.pool.Query(ctx, query, userID, monthStart, nextMonthStart)
	if err != nil {
		return nil, fmt.Errorf("list budgets: %w", err)
	}
	defer rows.Close()

	budgets := make([]model.BudgetWithSpend, 0)
	for rows.Next() {
		var b model.BudgetWithSpend
		var catID, catName, catIcon, catType *string
		var catExpenseNature string
		if err := rows.Scan(
			&b.ID,
			&b.UserID,
			&b.CategoryID,
			&b.LimitAmount,
			&b.CreatedAt,
			&catID,
			&catName,
			&catIcon,
			&catType,
			&catExpenseNature,
			&b.Spent,
		); err != nil {
			return nil, fmt.Errorf("scan budget: %w", err)
		}
		b.ExpenseNature = catExpenseNature
		if catID != nil && catName != nil && catType != nil {
			b.Category = &model.TransactionCategoryRel{
				ID:            *catID,
				Name:          *catName,
				IconName:      catIcon,
				Type:          model.CategoryKind(*catType),
				ExpenseNature: catExpenseNature,
			}
		}
		budgets = append(budgets, b)
	}
	if err := rows.Err(); err != nil {
		return nil, fmt.Errorf("iterate budgets: %w", err)
	}

	return budgets, nil
}

func (r *BudgetRepository) Create(ctx context.Context, userID string, input model.BudgetCreateInput) (model.Budget, error) {
	ctx, cancel := withQueryTimeout(ctx)
	defer cancel()

	tx, err := r.pool.Begin(ctx)
	if err != nil {
		return model.Budget{}, fmt.Errorf("begin tx: %w", err)
	}
	defer tx.Rollback(ctx)

	var catType string
	err = tx.QueryRow(
		ctx,
		`SELECT type FROM public.categories WHERE id = $1::uuid AND user_id = $2::uuid`,
		input.CategoryID,
		userID,
	).Scan(&catType)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return model.Budget{}, NewValidationError("Kategori tidak ditemukan.")
		}
		return model.Budget{}, fmt.Errorf("verify budget category: %w", err)
	}
	if catType != string(model.CategoryKindExpense) {
		return model.Budget{}, NewValidationError("Anggaran hanya dapat dibuat untuk kategori pengeluaran.")
	}

	const insertQuery = `
		INSERT INTO public.budgets (user_id, category_id, limit_amount)
		VALUES ($1::uuid, $2::uuid, $3)
		RETURNING id::text, user_id::text, category_id::text, limit_amount::double precision, created_at
	`
	var b model.Budget
	err = tx.QueryRow(ctx, insertQuery, userID, input.CategoryID, input.LimitAmount).Scan(
		&b.ID, &b.UserID, &b.CategoryID, &b.LimitAmount, &b.CreatedAt,
	)
	if err != nil {
		var pgErr *pgconn.PgError
		if errors.As(err, &pgErr) && pgErr.Code == "23505" {
			return model.Budget{}, ErrDuplicateBudget
		}
		return model.Budget{}, fmt.Errorf("create budget: %w", err)
	}

	if err := tx.Commit(ctx); err != nil {
		return model.Budget{}, fmt.Errorf("commit budget create: %w", err)
	}
	return b, nil
}

func (r *BudgetRepository) Update(ctx context.Context, userID, id string, limitAmount float64) (model.Budget, error) {
	ctx, cancel := withQueryTimeout(ctx)
	defer cancel()

	const query = `
		UPDATE public.budgets
		SET limit_amount = $3
		WHERE id = $1::uuid AND user_id = $2::uuid
		RETURNING id::text, user_id::text, category_id::text, limit_amount::double precision, created_at
	`

	var b model.Budget
	err := r.pool.QueryRow(ctx, query, id, userID, limitAmount).Scan(
		&b.ID, &b.UserID, &b.CategoryID, &b.LimitAmount, &b.CreatedAt,
	)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return model.Budget{}, ErrNotFound
		}
		return model.Budget{}, fmt.Errorf("update budget: %w", err)
	}
	return b, nil
}

func (r *BudgetRepository) Delete(ctx context.Context, userID, id string) error {
	ctx, cancel := withQueryTimeout(ctx)
	defer cancel()

	tag, err := r.pool.Exec(ctx, `DELETE FROM public.budgets WHERE id = $1::uuid AND user_id = $2::uuid`, id, userID)
	if err != nil {
		return fmt.Errorf("delete budget: %w", err)
	}
	if tag.RowsAffected() == 0 {
		return ErrNotFound
	}
	return nil
}
