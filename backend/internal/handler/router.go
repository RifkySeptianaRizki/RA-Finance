package handler

import (
	"net/http"
	"time"

	"github.com/go-chi/chi/v5"
	chiMiddleware "github.com/go-chi/chi/v5/middleware"

	"ra-finance-backend/internal/middleware"
)

func NewRouter(
	h *Handler,
	verifier *middleware.Verifier,
	allowedOrigins []string,
	requestTimeout time.Duration,
) http.Handler {
	r := chi.NewRouter()

	r.Use(chiMiddleware.RequestID)
	r.Use(chiMiddleware.RealIP)
	r.Use(chiMiddleware.Logger)
	r.Use(chiMiddleware.Recoverer)
	r.Use(middleware.CORS(allowedOrigins))
	r.Use(middleware.MaxBodyBytes(1 << 20))
	r.Use(middleware.RateLimit(15, 30))
	r.Use(chiMiddleware.Compress(5, "application/json", "text/plain"))
	r.Use(middleware.Timeout(requestTimeout))

	r.NotFound(func(w http.ResponseWriter, r *http.Request) {
		writeError(w, http.StatusNotFound, "Endpoint tidak ditemukan.")
	})
	r.MethodNotAllowed(func(w http.ResponseWriter, r *http.Request) {
		writeError(w, http.StatusMethodNotAllowed, "Metode HTTP tidak diizinkan.")
	})

	r.Route("/api/v1", func(api chi.Router) {
		api.Get("/health", h.Health)

		api.Group(func(protected chi.Router) {
			protected.Use(middleware.NoStore)
			protected.Use(middleware.RequireAuth(verifier))
			protected.Use(middleware.MethodRateLimit(
				[]string{http.MethodPost, http.MethodPut, http.MethodPatch, http.MethodDelete},
				2,
				10,
			))

			protected.Get("/dashboard", h.GetDashboard)

			protected.Get("/accounts", h.ListAccounts)
			protected.Post("/accounts", h.CreateAccount)
			protected.Put("/accounts/{id}", h.UpdateAccount)
			protected.Patch("/accounts/{id}/archive", h.ArchiveAccount)
			protected.Delete("/accounts/{id}", h.DeleteAccount)

			protected.Get("/transactions", h.ListTransactions)
			protected.Post("/transactions", h.CreateTransaction)
			protected.Put("/transactions/{id}", h.UpdateTransaction)
			protected.Delete("/transactions/{id}", h.DeleteTransaction)

			protected.Get("/budgets", h.ListBudgets)
			protected.Post("/budgets", h.CreateBudget)
			protected.Put("/budgets/{id}", h.UpdateBudget)
			protected.Delete("/budgets/{id}", h.DeleteBudget)

			protected.Get("/categories", h.ListCategories)
			protected.Post("/categories", h.CreateCategory)
			protected.Put("/categories/{id}", h.UpdateCategory)
			protected.Delete("/categories/{id}", h.DeleteCategory)

			protected.Get("/profile", h.GetProfile)
			protected.Put("/profile", h.UpdateProfile)
		})
	})

	return r
}
