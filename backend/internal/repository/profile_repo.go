package repository

import (
	"context"
	"errors"
	"fmt"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
	"github.com/jackc/pgx/v5/pgxpool"

	"ra-finance-backend/internal/middleware"
	"ra-finance-backend/internal/model"
)

type ProfileRepository struct {
	pool *pgxpool.Pool
}

func NewProfileRepository(pool *pgxpool.Pool) *ProfileRepository {
	return &ProfileRepository{pool: pool}
}

// GetCycleStartDay returns the user's configured cycle start day (1..31), defaulting to 1.
func (r *ProfileRepository) GetCycleStartDay(ctx context.Context, userID string) (int, error) {
	ctx, cancel := withQueryTimeout(ctx)
	defer cancel()

	var day int
	err := r.pool.QueryRow(
		ctx,
		`SELECT COALESCE(cycle_start_day, 1)::int FROM public.profiles WHERE id = $1::uuid`,
		userID,
	).Scan(&day)
	if err == nil {
		if day < 1 || day > 31 {
			return 1, nil
		}
		return day, nil
	}
	if errors.Is(err, pgx.ErrNoRows) || isUndefinedTableError(err) || isUndefinedColumnError(err) {
		return 1, nil
	}
	return 1, fmt.Errorf("query cycle_start_day: %w", err)
}

func (r *ProfileRepository) Get(ctx context.Context, user middleware.AuthUser) (model.Profile, error) {
	ctx, cancel := withQueryTimeout(ctx)
	defer cancel()

	var p model.Profile
	const profileQuery = `
		SELECT id::text, COALESCE(email, ''), full_name, avatar_url, COALESCE(cycle_start_day, 1)::int, updated_at
		FROM public.profiles
		WHERE id = $1::uuid
	`

	err := r.pool.QueryRow(ctx, profileQuery, user.UserID).Scan(
		&p.ID, &p.Email, &p.FullName, &p.AvatarURL, &p.CycleStartDay, &p.UpdatedAt,
	)
	if err == nil {
		if p.Email == "" {
			p.Email = user.Email
		}
		if p.CycleStartDay < 1 || p.CycleStartDay > 31 {
			p.CycleStartDay = 1
		}
		return p, nil
	}

	tableMissing := isUndefinedTableError(err)
	if !errors.Is(err, pgx.ErrNoRows) && !tableMissing {
		return model.Profile{}, fmt.Errorf("query profile: %w", err)
	}

	// Fallback to reading auth.users or JWT claims.
	p = model.Profile{
		ID:            user.UserID,
		Email:         user.Email,
		CycleStartDay: 1,
	}
	if user.FullName != "" {
		fn := user.FullName
		p.FullName = &fn
	}

	const authQuery = `
		SELECT
			COALESCE(email, ''),
			NULLIF(TRIM(COALESCE(raw_user_meta_data->>'full_name', '')), ''),
			NULLIF(TRIM(COALESCE(raw_user_meta_data->>'avatar_url', '')), ''),
			updated_at
		FROM auth.users
		WHERE id = $1::uuid
	`
	var authEmail string
	var authName, authAvatar *string
	var authUpdated *time.Time
	if authErr := r.pool.QueryRow(ctx, authQuery, user.UserID).Scan(&authEmail, &authName, &authAvatar, &authUpdated); authErr == nil {
		if authEmail != "" {
			p.Email = authEmail
		}
		if authName != nil {
			p.FullName = authName
		}
		if authAvatar != nil {
			p.AvatarURL = authAvatar
		}
		p.UpdatedAt = authUpdated
	}

	// If public.profiles exists, backfill the missing row lazily.
	if !tableMissing {
		const seedQuery = `
			INSERT INTO public.profiles (id, email, full_name, avatar_url, cycle_start_day)
			VALUES ($1::uuid, $2, $3, $4, 1)
			ON CONFLICT (id) DO NOTHING
		`
		_, _ = r.pool.Exec(ctx, seedQuery, p.ID, p.Email, p.FullName, p.AvatarURL)
	}

	return p, nil
}

func (r *ProfileRepository) Update(ctx context.Context, user middleware.AuthUser, input model.ProfileInput) (model.Profile, error) {
	ctx, cancel := withQueryTimeout(ctx)
	defer cancel()

	fullNameSet := input.FullNameSet || input.FullName != nil
	avatarURLSet := input.AvatarURLSet || input.AvatarURL != nil

	var initialFullName *string
	if fullNameSet {
		initialFullName = input.FullName
	} else if user.FullName != "" {
		fn := user.FullName
		initialFullName = &fn
	}

	const upsertQuery = `
		INSERT INTO public.profiles (id, email, full_name, avatar_url, cycle_start_day, updated_at)
		VALUES ($1::uuid, $2, $3, $4, COALESCE($5, 1), now())
		ON CONFLICT (id) DO UPDATE
		SET email = CASE WHEN EXCLUDED.email <> '' THEN EXCLUDED.email ELSE public.profiles.email END,
		    full_name = CASE WHEN $6::boolean THEN $8 ELSE public.profiles.full_name END,
		    avatar_url = CASE WHEN $7::boolean THEN $4 ELSE public.profiles.avatar_url END,
		    cycle_start_day = COALESCE($5, public.profiles.cycle_start_day),
		    updated_at = now()
		RETURNING id::text, COALESCE(email, ''), full_name, avatar_url, COALESCE(cycle_start_day, 1)::int, updated_at
	`

	var p model.Profile
	err := r.pool.QueryRow(
		ctx,
		upsertQuery,
		user.UserID,
		user.Email,
		initialFullName,
		input.AvatarURL,
		input.CycleStartDay,
		fullNameSet,
		avatarURLSet,
		input.FullName,
	).Scan(
		&p.ID, &p.Email, &p.FullName, &p.AvatarURL, &p.CycleStartDay, &p.UpdatedAt,
	)
	if err == nil {
		if fullNameSet {
			// Best-effort sync to auth.users metadata only when full_name was explicitly updated.
			_, _ = r.pool.Exec(
				ctx,
				`UPDATE auth.users
				 SET raw_user_meta_data = COALESCE(raw_user_meta_data, '{}'::jsonb) || jsonb_build_object('full_name', COALESCE($2::text, ''))
				 WHERE id = $1::uuid`,
				user.UserID,
				input.FullName,
			)
		}
		return p, nil
	}

	if !isUndefinedTableError(err) {
		return model.Profile{}, fmt.Errorf("update profile: %w", err)
	}

	// Fallback if 0004_profiles.sql has not been applied yet: update auth.users directly.
	const authUpdate = `
		UPDATE auth.users
		SET raw_user_meta_data = CASE
			WHEN $3::boolean THEN COALESCE(raw_user_meta_data, '{}'::jsonb) || jsonb_build_object('full_name', COALESCE($2::text, ''))
			ELSE COALESCE(raw_user_meta_data, '{}'::jsonb)
		END,
		    updated_at = now()
		WHERE id = $1::uuid
		RETURNING id::text, COALESCE(email, ''), NULLIF(TRIM(COALESCE(raw_user_meta_data->>'full_name', '')), ''), NULLIF(TRIM(COALESCE(raw_user_meta_data->>'avatar_url', '')), ''), updated_at
	`
	if authErr := r.pool.QueryRow(ctx, authUpdate, user.UserID, input.FullName, fullNameSet).Scan(
		&p.ID, &p.Email, &p.FullName, &p.AvatarURL, &p.UpdatedAt,
	); authErr != nil {
		return model.Profile{}, fmt.Errorf("update profile metadata: %w", authErr)
	}
	p.CycleStartDay = 1
	return p, nil
}

func isUndefinedTableError(err error) bool {
	var pgErr *pgconn.PgError
	return errors.As(err, &pgErr) && pgErr.Code == "42P01"
}

func isUndefinedColumnError(err error) bool {
	var pgErr *pgconn.PgError
	return errors.As(err, &pgErr) && pgErr.Code == "42703"
}
