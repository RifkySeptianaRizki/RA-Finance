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

type CategoryRepository struct {
	pool *pgxpool.Pool
}

func NewCategoryRepository(pool *pgxpool.Pool) *CategoryRepository {
	return &CategoryRepository{pool: pool}
}

func (r *CategoryRepository) List(ctx context.Context, userID string) ([]model.Category, error) {
	ctx, cancel := withQueryTimeout(ctx)
	defer cancel()

	const query = `
		SELECT id::text, user_id::text, name, type, expense_nature, icon_name, created_at
		FROM public.categories
		WHERE user_id = $1::uuid
		ORDER BY type ASC, name ASC
	`

	rows, err := r.pool.Query(ctx, query, userID)
	if err != nil {
		return nil, fmt.Errorf("list categories: %w", err)
	}
	defer rows.Close()

	categories := make([]model.Category, 0)
	for rows.Next() {
		var c model.Category
		if err := rows.Scan(&c.ID, &c.UserID, &c.Name, &c.Type, &c.ExpenseNature, &c.IconName, &c.CreatedAt); err != nil {
			return nil, fmt.Errorf("scan category: %w", err)
		}
		categories = append(categories, c)
	}
	if err := rows.Err(); err != nil {
		return nil, fmt.Errorf("iterate categories: %w", err)
	}

	return categories, nil
}

func (r *CategoryRepository) Create(ctx context.Context, userID string, input model.CategoryInput) (model.Category, error) {
	ctx, cancel := withQueryTimeout(ctx)
	defer cancel()

	const query = `
		INSERT INTO public.categories (user_id, name, type, expense_nature, icon_name)
		VALUES ($1::uuid, $2, $3, $4, $5)
		RETURNING id::text, user_id::text, name, type, expense_nature, icon_name, created_at
	`

	var c model.Category
	err := r.pool.QueryRow(ctx, query, userID, input.Name, string(input.Type), input.ExpenseNature, input.IconName).Scan(
		&c.ID, &c.UserID, &c.Name, &c.Type, &c.ExpenseNature, &c.IconName, &c.CreatedAt,
	)
	if err != nil {
		return model.Category{}, fmt.Errorf("create category: %w", err)
	}
	return c, nil
}

func isCategoryInUse(ctx context.Context, tx pgx.Tx, userID, categoryID string) (bool, error) {
	var inUse bool
	err := tx.QueryRow(
		ctx,
		`SELECT (
			EXISTS(SELECT 1 FROM public.transactions WHERE user_id = $1::uuid AND category_id = $2::uuid)
			OR
			EXISTS(SELECT 1 FROM public.budgets WHERE user_id = $1::uuid AND category_id = $2::uuid)
		)`,
		userID,
		categoryID,
	).Scan(&inUse)
	if err != nil {
		return false, fmt.Errorf("check category usage: %w", err)
	}
	return inUse, nil
}

func (r *CategoryRepository) Update(ctx context.Context, userID, id string, input model.CategoryInput) (model.Category, error) {
	ctx, cancel := withQueryTimeout(ctx)
	defer cancel()

	tx, err := r.pool.Begin(ctx)
	if err != nil {
		return model.Category{}, fmt.Errorf("begin tx: %w", err)
	}
	defer tx.Rollback(ctx)

	var existingType string
	err = tx.QueryRow(
		ctx,
		`SELECT type FROM public.categories WHERE id = $1::uuid AND user_id = $2::uuid FOR UPDATE`,
		id,
		userID,
	).Scan(&existingType)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return model.Category{}, ErrNotFound
		}
		return model.Category{}, fmt.Errorf("lock category for update: %w", err)
	}

	if existingType != string(input.Type) {
		inUse, err := isCategoryInUse(ctx, tx, userID, id)
		if err != nil {
			return model.Category{}, err
		}
		if inUse {
			return model.Category{}, NewValidationError("Tipe kategori tidak dapat diubah karena sudah digunakan dalam transaksi atau anggaran.")
		}
	}

	const query = `
		UPDATE public.categories
		SET name = $3,
		    type = $4,
		    expense_nature = $5,
		    icon_name = $6
		WHERE id = $1::uuid AND user_id = $2::uuid
		RETURNING id::text, user_id::text, name, type, expense_nature, icon_name, created_at
	`

	var c model.Category
	err = tx.QueryRow(ctx, query, id, userID, input.Name, string(input.Type), input.ExpenseNature, input.IconName).Scan(
		&c.ID, &c.UserID, &c.Name, &c.Type, &c.ExpenseNature, &c.IconName, &c.CreatedAt,
	)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return model.Category{}, ErrNotFound
		}
		return model.Category{}, fmt.Errorf("update category: %w", err)
	}

	if err := tx.Commit(ctx); err != nil {
		return model.Category{}, fmt.Errorf("commit category update: %w", err)
	}
	return c, nil
}

func (r *CategoryRepository) Delete(ctx context.Context, userID, id string) error {
	ctx, cancel := withQueryTimeout(ctx)
	defer cancel()

	tx, err := r.pool.Begin(ctx)
	if err != nil {
		return fmt.Errorf("begin tx: %w", err)
	}
	defer tx.Rollback(ctx)

	var exists int
	if err := tx.QueryRow(
		ctx,
		`SELECT 1 FROM public.categories WHERE id = $1::uuid AND user_id = $2::uuid FOR UPDATE`,
		id,
		userID,
	).Scan(&exists); err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return ErrNotFound
		}
		return fmt.Errorf("lock category for delete: %w", err)
	}

	inUse, err := isCategoryInUse(ctx, tx, userID, id)
	if err != nil {
		return err
	}
	if inUse {
		return ErrCategoryInUse
	}

	tag, err := tx.Exec(ctx, `DELETE FROM public.categories WHERE id = $1::uuid AND user_id = $2::uuid`, id, userID)
	if err != nil {
		var pgErr *pgconn.PgError
		if errors.As(err, &pgErr) && pgErr.Code == "23503" {
			return ErrCategoryInUse
		}
		return fmt.Errorf("delete category: %w", err)
	}
	if tag.RowsAffected() == 0 {
		return ErrNotFound
	}

	if err := tx.Commit(ctx); err != nil {
		return fmt.Errorf("commit category delete: %w", err)
	}
	return nil
}
