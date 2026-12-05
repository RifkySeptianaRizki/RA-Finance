package main

import (
	"context"
	"errors"
	"log"
	"net/http"
	"os/signal"
	"syscall"
	"time"

	"ra-finance-backend/internal/config"
	"ra-finance-backend/internal/database"
	"ra-finance-backend/internal/handler"
	"ra-finance-backend/internal/middleware"
	"ra-finance-backend/internal/repository"
	"ra-finance-backend/internal/service"
)

func main() {
	cfg, err := config.Load()
	if err != nil {
		log.Fatalf("config error: %v", err)
	}

	ctx, stop := signal.NotifyContext(context.Background(), syscall.SIGINT, syscall.SIGTERM)
	defer stop()

	pool, err := database.NewPool(ctx, cfg.DatabaseURL)
	if err != nil {
		log.Fatalf("database init error: %v", err)
	}
	defer pool.Close()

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

	verifier := middleware.NewVerifier(cfg.SupabaseJWTSecret, cfg.SupabaseJWKSURL)
	h := handler.NewHandler(svc, pool)
	router := handler.NewRouter(h, verifier, cfg.AllowedOrigins, cfg.RequestTimeout)

	srv := &http.Server{
		Addr:              ":" + cfg.Port,
		Handler:           router,
		ReadHeaderTimeout: 5 * time.Second,
		ReadTimeout:       10 * time.Second,
		WriteTimeout:      15 * time.Second,
		IdleTimeout:       60 * time.Second,
	}

	go func() {
		log.Printf("RA-Finance API listening on :%s", cfg.Port)
		if err := srv.ListenAndServe(); err != nil && !errors.Is(err, http.ErrServerClosed) {
			log.Fatalf("server error: %v", err)
		}
	}()

	<-ctx.Done()
	log.Println("shutting down server...")

	shutdownCtx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()
	if err := srv.Shutdown(shutdownCtx); err != nil {
		log.Printf("graceful shutdown error: %v", err)
	}
}
