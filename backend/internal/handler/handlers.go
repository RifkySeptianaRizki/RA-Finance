package handler

import (
	"context"
	"net/http"
	"strconv"
	"strings"

	"github.com/go-chi/chi/v5"

	"ra-finance-backend/internal/middleware"
	"ra-finance-backend/internal/model"
)

// Pinger abstracts database health checks for unit testing.
type Pinger interface {
	Ping(ctx context.Context) error
}

// FinanceUseCases defines the service interface consumed by HTTP handlers.
type FinanceUseCases interface {
	GetDashboard(ctx context.Context, userID string, month, year *int, todayStr string) (model.DashboardData, error)
	ListAccounts(ctx context.Context, userID string) ([]model.Account, error)
	CreateAccount(ctx context.Context, userID string, input model.AccountInput) (model.Account, error)
	UpdateAccount(ctx context.Context, userID, id string, input model.AccountInput) (model.Account, error)
	DeleteAccount(ctx context.Context, userID, id string, archive bool) (bool, error)
	ListTransactions(ctx context.Context, userID string, filter model.TransactionFilter) (model.TransactionListResult, model.PeriodInfo, error)
	CreateTransaction(ctx context.Context, userID string, input model.TransactionInput) (model.TransactionWithRelations, error)
	UpdateTransaction(ctx context.Context, userID, id string, input model.TransactionInput) (model.TransactionWithRelations, error)
	DeleteTransaction(ctx context.Context, userID, id string) error
	ListBudgets(ctx context.Context, userID string, month, year *int, todayStr string) ([]model.BudgetWithSpend, model.PeriodInfo, error)
	CreateBudget(ctx context.Context, userID string, input model.BudgetCreateInput) (model.Budget, error)
	UpdateBudget(ctx context.Context, userID, id string, input model.BudgetUpdateInput) (model.Budget, error)
	DeleteBudget(ctx context.Context, userID, id string) error
	ListCategories(ctx context.Context, userID string) ([]model.Category, error)
	CreateCategory(ctx context.Context, userID string, input model.CategoryInput) (model.Category, error)
	UpdateCategory(ctx context.Context, userID, id string, input model.CategoryInput) (model.Category, error)
	DeleteCategory(ctx context.Context, userID, id string) error
	GetProfile(ctx context.Context, user middleware.AuthUser) (model.Profile, error)
	UpdateProfile(ctx context.Context, user middleware.AuthUser, input model.ProfileInput) (model.Profile, error)
}

type Handler struct {
	svc    FinanceUseCases
	pinger Pinger
}

func NewHandler(svc FinanceUseCases, pinger Pinger) *Handler {
	return &Handler{svc: svc, pinger: pinger}
}

func (h *Handler) Health(w http.ResponseWriter, r *http.Request) {
	if h.pinger != nil {
		if err := h.pinger.Ping(r.Context()); err != nil {
			writeError(w, http.StatusServiceUnavailable, "Database tidak dapat dijangkau.")
			return
		}
	}
	writeJSON(w, http.StatusOK, map[string]string{
		"status":   "ok",
		"database": "connected",
	})
}

func (h *Handler) GetDashboard(w http.ResponseWriter, r *http.Request) {
	userID, ok := middleware.UserIDFromContext(r.Context())
	if !ok {
		writeError(w, http.StatusUnauthorized, "Sesi berakhir. Silakan masuk kembali.")
		return
	}

	month, year, err := parseOptionalMonthYear(r)
	if err != nil {
		writeError(w, http.StatusBadRequest, err.Error())
		return
	}
	if month != nil && (*month < 1 || *month > 12) {
		writeError(w, http.StatusBadRequest, "Parameter bulan harus antara 1 sampai 12.")
		return
	}
	if year != nil && (*year < 1900 || *year > 2100) {
		writeError(w, http.StatusBadRequest, "Parameter tahun tidak valid.")
		return
	}

	todayStr := strings.TrimSpace(r.URL.Query().Get("today"))

	data, err := h.svc.GetDashboard(r.Context(), userID, month, year, todayStr)
	if err != nil {
		handleServiceError(w, r, err)
		return
	}
	writeJSON(w, http.StatusOK, data)
}

func (h *Handler) ListAccounts(w http.ResponseWriter, r *http.Request) {
	userID, ok := middleware.UserIDFromContext(r.Context())
	if !ok {
		writeError(w, http.StatusUnauthorized, "Sesi berakhir. Silakan masuk kembali.")
		return
	}
	accounts, err := h.svc.ListAccounts(r.Context(), userID)
	if err != nil {
		handleServiceError(w, r, err)
		return
	}
	writeJSON(w, http.StatusOK, accounts)
}

func (h *Handler) CreateAccount(w http.ResponseWriter, r *http.Request) {
	userID, ok := middleware.UserIDFromContext(r.Context())
	if !ok {
		writeError(w, http.StatusUnauthorized, "Sesi berakhir. Silakan masuk kembali.")
		return
	}
	var input model.AccountInput
	if err := decodeJSON(w, r, &input); err != nil {
		handleServiceError(w, r, err)
		return
	}
	acc, err := h.svc.CreateAccount(r.Context(), userID, input)
	if err != nil {
		handleServiceError(w, r, err)
		return
	}
	writeJSON(w, http.StatusCreated, acc)
}

func (h *Handler) UpdateAccount(w http.ResponseWriter, r *http.Request) {
	userID, ok := middleware.UserIDFromContext(r.Context())
	if !ok {
		writeError(w, http.StatusUnauthorized, "Sesi berakhir. Silakan masuk kembali.")
		return
	}
	id := chi.URLParam(r, "id")
	var input model.AccountInput
	if err := decodeJSON(w, r, &input); err != nil {
		handleServiceError(w, r, err)
		return
	}
	acc, err := h.svc.UpdateAccount(r.Context(), userID, id, input)
	if err != nil {
		handleServiceError(w, r, err)
		return
	}
	writeJSON(w, http.StatusOK, acc)
}

func (h *Handler) ArchiveAccount(w http.ResponseWriter, r *http.Request) {
	userID, ok := middleware.UserIDFromContext(r.Context())
	if !ok {
		writeError(w, http.StatusUnauthorized, "Sesi berakhir. Silakan masuk kembali.")
		return
	}
	id := chi.URLParam(r, "id")
	archived, err := h.svc.DeleteAccount(r.Context(), userID, id, true)
	if err != nil {
		handleServiceError(w, r, err)
		return
	}
	writeJSON(w, http.StatusOK, map[string]interface{}{
		"deleted":  !archived,
		"archived": archived,
		"id":       id,
	})
}

func (h *Handler) DeleteAccount(w http.ResponseWriter, r *http.Request) {
	userID, ok := middleware.UserIDFromContext(r.Context())
	if !ok {
		writeError(w, http.StatusUnauthorized, "Sesi berakhir. Silakan masuk kembali.")
		return
	}
	id := chi.URLParam(r, "id")
	archiveMode := strings.EqualFold(strings.TrimSpace(r.URL.Query().Get("mode")), "archive")
	archived, err := h.svc.DeleteAccount(r.Context(), userID, id, archiveMode)
	if err != nil {
		handleServiceError(w, r, err)
		return
	}
	writeJSON(w, http.StatusOK, map[string]interface{}{
		"deleted":  !archived,
		"archived": archived,
		"id":       id,
	})
}

func (h *Handler) ListTransactions(w http.ResponseWriter, r *http.Request) {
	userID, ok := middleware.UserIDFromContext(r.Context())
	if !ok {
		writeError(w, http.StatusUnauthorized, "Sesi berakhir. Silakan masuk kembali.")
		return
	}

	q := r.URL.Query()
	month, year, err := parseOptionalMonthYear(r)
	if err != nil {
		writeError(w, http.StatusBadRequest, err.Error())
		return
	}

	limit := 0
	if rawLimit := strings.TrimSpace(q.Get("limit")); rawLimit != "" {
		v, err := strconv.Atoi(rawLimit)
		if err != nil || v < 1 || v > 1000 {
			writeError(w, http.StatusBadRequest, "Parameter limit harus antara 1 sampai 1000.")
			return
		}
		limit = v
	}

	cursor := strings.TrimSpace(q.Get("cursor"))
	if cursor != "" && limit == 0 {
		limit = 30
	}

	offset := 0
	if rawOffset := strings.TrimSpace(q.Get("offset")); rawOffset != "" {
		v, err := strconv.Atoi(rawOffset)
		if err != nil || v < 0 {
			writeError(w, http.StatusBadRequest, "Parameter offset tidak valid.")
			return
		}
		offset = v
	} else if rawPage := strings.TrimSpace(q.Get("page")); rawPage != "" {
		p, err := strconv.Atoi(rawPage)
		if err != nil || p < 1 {
			writeError(w, http.StatusBadRequest, "Parameter page tidak valid.")
			return
		}
		if limit == 0 {
			limit = 50
		}
		offset = (p - 1) * limit
	}

	search := strings.TrimSpace(q.Get("q"))
	if search == "" {
		search = strings.TrimSpace(q.Get("search"))
	}

	filter := model.TransactionFilter{
		Month:      month,
		Year:       year,
		Today:      strings.TrimSpace(q.Get("today")),
		Range:      strings.TrimSpace(q.Get("range")),
		AccountID:  strings.TrimSpace(q.Get("account_id")),
		CategoryID: strings.TrimSpace(q.Get("category_id")),
		Type:       strings.TrimSpace(q.Get("type")),
		Search:     search,
		Cursor:     cursor,
		Limit:      limit,
		Offset:     offset,
	}

	res, period, err := h.svc.ListTransactions(r.Context(), userID, filter)
	if err != nil {
		handleServiceError(w, r, err)
		return
	}

	writeJSONWithMeta(w, http.StatusOK, res.Items, map[string]interface{}{
		"total":           res.Total,
		"limit":           limit,
		"offset":          offset,
		"has_more":        res.HasMore,
		"next_cursor":     res.NextCursor,
		"total_income":    res.TotalIncome,
		"total_expense":   res.TotalExpense,
		"cycle_start_day": period.CycleStartDay,
		"period_start":    period.PeriodStart,
		"period_end":      period.PeriodEnd,
	})
}

func (h *Handler) CreateTransaction(w http.ResponseWriter, r *http.Request) {
	userID, ok := middleware.UserIDFromContext(r.Context())
	if !ok {
		writeError(w, http.StatusUnauthorized, "Sesi berakhir. Silakan masuk kembali.")
		return
	}
	var input model.TransactionInput
	if err := decodeJSON(w, r, &input); err != nil {
		handleServiceError(w, r, err)
		return
	}
	tx, err := h.svc.CreateTransaction(r.Context(), userID, input)
	if err != nil {
		handleServiceError(w, r, err)
		return
	}
	writeJSON(w, http.StatusCreated, tx)
}

func (h *Handler) UpdateTransaction(w http.ResponseWriter, r *http.Request) {
	userID, ok := middleware.UserIDFromContext(r.Context())
	if !ok {
		writeError(w, http.StatusUnauthorized, "Sesi berakhir. Silakan masuk kembali.")
		return
	}
	id := chi.URLParam(r, "id")
	var input model.TransactionInput
	if err := decodeJSON(w, r, &input); err != nil {
		handleServiceError(w, r, err)
		return
	}
	tx, err := h.svc.UpdateTransaction(r.Context(), userID, id, input)
	if err != nil {
		handleServiceError(w, r, err)
		return
	}
	writeJSON(w, http.StatusOK, tx)
}

func (h *Handler) DeleteTransaction(w http.ResponseWriter, r *http.Request) {
	userID, ok := middleware.UserIDFromContext(r.Context())
	if !ok {
		writeError(w, http.StatusUnauthorized, "Sesi berakhir. Silakan masuk kembali.")
		return
	}
	id := chi.URLParam(r, "id")
	if err := h.svc.DeleteTransaction(r.Context(), userID, id); err != nil {
		handleServiceError(w, r, err)
		return
	}
	writeJSON(w, http.StatusOK, map[string]interface{}{
		"deleted": true,
		"id":      id,
	})
}

func (h *Handler) ListBudgets(w http.ResponseWriter, r *http.Request) {
	userID, ok := middleware.UserIDFromContext(r.Context())
	if !ok {
		writeError(w, http.StatusUnauthorized, "Sesi berakhir. Silakan masuk kembali.")
		return
	}
	month, year, err := parseOptionalMonthYear(r)
	if err != nil {
		writeError(w, http.StatusBadRequest, err.Error())
		return
	}
	todayStr := strings.TrimSpace(r.URL.Query().Get("today"))
	budgets, period, err := h.svc.ListBudgets(r.Context(), userID, month, year, todayStr)
	if err != nil {
		handleServiceError(w, r, err)
		return
	}
	writeJSONWithMeta(w, http.StatusOK, budgets, period)
}

func (h *Handler) CreateBudget(w http.ResponseWriter, r *http.Request) {
	userID, ok := middleware.UserIDFromContext(r.Context())
	if !ok {
		writeError(w, http.StatusUnauthorized, "Sesi berakhir. Silakan masuk kembali.")
		return
	}
	var input model.BudgetCreateInput
	if err := decodeJSON(w, r, &input); err != nil {
		handleServiceError(w, r, err)
		return
	}
	budget, err := h.svc.CreateBudget(r.Context(), userID, input)
	if err != nil {
		handleServiceError(w, r, err)
		return
	}
	writeJSON(w, http.StatusCreated, budget)
}

func (h *Handler) UpdateBudget(w http.ResponseWriter, r *http.Request) {
	userID, ok := middleware.UserIDFromContext(r.Context())
	if !ok {
		writeError(w, http.StatusUnauthorized, "Sesi berakhir. Silakan masuk kembali.")
		return
	}
	id := chi.URLParam(r, "id")
	var input model.BudgetUpdateInput
	if err := decodeJSON(w, r, &input); err != nil {
		handleServiceError(w, r, err)
		return
	}
	budget, err := h.svc.UpdateBudget(r.Context(), userID, id, input)
	if err != nil {
		handleServiceError(w, r, err)
		return
	}
	writeJSON(w, http.StatusOK, budget)
}

func (h *Handler) DeleteBudget(w http.ResponseWriter, r *http.Request) {
	userID, ok := middleware.UserIDFromContext(r.Context())
	if !ok {
		writeError(w, http.StatusUnauthorized, "Sesi berakhir. Silakan masuk kembali.")
		return
	}
	id := chi.URLParam(r, "id")
	if err := h.svc.DeleteBudget(r.Context(), userID, id); err != nil {
		handleServiceError(w, r, err)
		return
	}
	writeJSON(w, http.StatusOK, map[string]interface{}{
		"deleted": true,
		"id":      id,
	})
}

func (h *Handler) ListCategories(w http.ResponseWriter, r *http.Request) {
	userID, ok := middleware.UserIDFromContext(r.Context())
	if !ok {
		writeError(w, http.StatusUnauthorized, "Sesi berakhir. Silakan masuk kembali.")
		return
	}
	categories, err := h.svc.ListCategories(r.Context(), userID)
	if err != nil {
		handleServiceError(w, r, err)
		return
	}
	writeJSON(w, http.StatusOK, categories)
}

func (h *Handler) CreateCategory(w http.ResponseWriter, r *http.Request) {
	userID, ok := middleware.UserIDFromContext(r.Context())
	if !ok {
		writeError(w, http.StatusUnauthorized, "Sesi berakhir. Silakan masuk kembali.")
		return
	}
	var input model.CategoryInput
	if err := decodeJSON(w, r, &input); err != nil {
		handleServiceError(w, r, err)
		return
	}
	cat, err := h.svc.CreateCategory(r.Context(), userID, input)
	if err != nil {
		handleServiceError(w, r, err)
		return
	}
	writeJSON(w, http.StatusCreated, cat)
}

func (h *Handler) UpdateCategory(w http.ResponseWriter, r *http.Request) {
	userID, ok := middleware.UserIDFromContext(r.Context())
	if !ok {
		writeError(w, http.StatusUnauthorized, "Sesi berakhir. Silakan masuk kembali.")
		return
	}
	id := chi.URLParam(r, "id")
	var input model.CategoryInput
	if err := decodeJSON(w, r, &input); err != nil {
		handleServiceError(w, r, err)
		return
	}
	cat, err := h.svc.UpdateCategory(r.Context(), userID, id, input)
	if err != nil {
		handleServiceError(w, r, err)
		return
	}
	writeJSON(w, http.StatusOK, cat)
}

func (h *Handler) DeleteCategory(w http.ResponseWriter, r *http.Request) {
	userID, ok := middleware.UserIDFromContext(r.Context())
	if !ok {
		writeError(w, http.StatusUnauthorized, "Sesi berakhir. Silakan masuk kembali.")
		return
	}
	id := chi.URLParam(r, "id")
	if err := h.svc.DeleteCategory(r.Context(), userID, id); err != nil {
		handleServiceError(w, r, err)
		return
	}
	writeJSON(w, http.StatusOK, map[string]interface{}{
		"deleted": true,
		"id":      id,
	})
}

func (h *Handler) GetProfile(w http.ResponseWriter, r *http.Request) {
	user, ok := middleware.AuthUserFromContext(r.Context())
	if !ok {
		writeError(w, http.StatusUnauthorized, "Sesi berakhir. Silakan masuk kembali.")
		return
	}
	profile, err := h.svc.GetProfile(r.Context(), user)
	if err != nil {
		handleServiceError(w, r, err)
		return
	}
	writeJSON(w, http.StatusOK, profile)
}

func (h *Handler) UpdateProfile(w http.ResponseWriter, r *http.Request) {
	user, ok := middleware.AuthUserFromContext(r.Context())
	if !ok {
		writeError(w, http.StatusUnauthorized, "Sesi berakhir. Silakan masuk kembali.")
		return
	}
	var input model.ProfileInput
	if err := decodeJSON(w, r, &input); err != nil {
		handleServiceError(w, r, err)
		return
	}
	profile, err := h.svc.UpdateProfile(r.Context(), user, input)
	if err != nil {
		handleServiceError(w, r, err)
		return
	}
	writeJSON(w, http.StatusOK, profile)
}

func parseOptionalMonthYear(r *http.Request) (*int, *int, error) {
	q := r.URL.Query()
	var month, year *int
	if rawMonth := strings.TrimSpace(q.Get("month")); rawMonth != "" {
		m, err := strconv.Atoi(rawMonth)
		if err != nil {
			return nil, nil, errInvalidParam("month")
		}
		month = &m
	}
	if rawYear := strings.TrimSpace(q.Get("year")); rawYear != "" {
		y, err := strconv.Atoi(rawYear)
		if err != nil {
			return nil, nil, errInvalidParam("year")
		}
		year = &y
	}
	return month, year, nil
}

type paramError string

func (e paramError) Error() string { return string(e) }

func errInvalidParam(name string) error {
	return paramError("Parameter " + name + " harus berupa angka.")
}
