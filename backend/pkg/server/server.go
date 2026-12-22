package server

import (
	"context"
	"fmt"
	"net/http"

	"github.com/jackc/pgx/v5/pgxpool"

	"ra-finance-backend/internal/config"
	"ra-finance-backend/internal/database"
	"ra-finance-backend/internal/handler"
	"ra-finance-backend/internal/middleware"
	"ra-finance-backend/internal/repository"
	"ra-finance-backend/internal/service"
)

// Options configures database pool limits when constructing the HTTP handler.
type Options struct {
	MaxConns int32
	MinConns int32
}

// New initializes configuration, pgxpool, repositories, services, and returns the HTTP router.
func New(ctx context.Context, opts Options) (http.Handler, *pgxpool.Pool, *config.Config, error) {
	cfg, err := config.Load()
	if err != nil {
		return nil, nil, nil, fmt.Errorf("config error: %w", err)
	}

	maxConns := opts.MaxConns
	if maxConns <= 0 {
		maxConns = 15
	}
	minConns := opts.MinConns
	if minConns < 0 {
		minConns = 0
	}

	pool, err := database.NewPoolWithOptions(ctx, cfg.DatabaseURL, maxConns, minConns)
	if err != nil {
		return nil, nil, nil, fmt.Errorf("database init error: %w", err)
	}

	accountRepo := repository.NewAccountRepository(pool)
	txRepo := repository.NewTransactionRepository(pool)
	budgetRepo := repository.NewBudgetRepository(pool)
	categoryRepo := repository.NewCategoryRepository(pool)
	dashboardRepo := repository.NewDashboardRepository(pool, accountRepo, txRepo, budgetRepo)
	profileRepo := repository.NewProfileRepository(pool)

	svc := service.NewFinanceService(
		accountRepo,
		txRepo,
		budgetRepo,
		categoryRepo,
		dashboardRepo,
		profileRepo,
	)

	verifier := middleware.NewVerifier(cfg.SupabaseJWTSecret, cfg.SupabaseJWKSURL).WithSupabaseURL(cfg.SupabaseURL)
	h := handler.NewHandler(svc, pool)
	router := handler.NewRouter(h, verifier, cfg.AllowedOrigins, cfg.RequestTimeout)

	return router, pool, cfg, nil
}
