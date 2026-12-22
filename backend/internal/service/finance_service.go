package service

import (
	"context"
	"time"

	"github.com/google/uuid"

	"ra-finance-backend/internal/middleware"
	"ra-finance-backend/internal/model"
	"ra-finance-backend/internal/repository"
)

type FinanceService struct {
	accounts     *repository.AccountRepository
	transactions *repository.TransactionRepository
	budgets      *repository.BudgetRepository
	categories   *repository.CategoryRepository
	dashboard    *repository.DashboardRepository
	profiles     *repository.ProfileRepository
}

func NewFinanceService(
	accounts *repository.AccountRepository,
	transactions *repository.TransactionRepository,
	budgets *repository.BudgetRepository,
	categories *repository.CategoryRepository,
	dashboard *repository.DashboardRepository,
	profiles *repository.ProfileRepository,
) *FinanceService {
	return &FinanceService{
		accounts:     accounts,
		transactions: transactions,
		budgets:      budgets,
		categories:   categories,
		dashboard:    dashboard,
		profiles:     profiles,
	}
}

func (s *FinanceService) resolveCycleWindow(ctx context.Context, userID string, month, year *int, todayStr string) (time.Time, int, string, string, string, error) {
	now := NowJakarta()
	if todayStr != "" {
		parsed, err := time.ParseInLocation("2006-01-02", todayStr, jakartaLoc)
		if err != nil {
			return time.Time{}, 1, "", "", "", repository.NewValidationError("Format parameter today harus YYYY-MM-DD.")
		}
		now = parsed
	}

	cycleStartDay, err := s.profiles.GetCycleStartDay(ctx, userID)
	if err != nil {
		return time.Time{}, 1, "", "", "", err
	}

	if year != nil || month != nil {
		y := now.Year()
		m := int(now.Month())
		if year != nil {
			y = *year
		}
		if month != nil {
			m = *month
		}
		if m < 1 || m > 12 {
			return time.Time{}, 1, "", "", "", repository.NewValidationError("Parameter bulan harus antara 1 sampai 12.")
		}
		if y < 1900 || y > 2100 {
			return time.Time{}, 1, "", "", "", repository.NewValidationError("Parameter tahun tidak valid.")
		}
		start, next, end := CycleWindowForYearMonth(y, m, cycleStartDay)
		return now, cycleStartDay, start, next, end, nil
	}

	start, next, end := CycleWindow(now, cycleStartDay)
	return now, cycleStartDay, start, next, end, nil
}

func (s *FinanceService) GetDashboard(ctx context.Context, userID string, month, year *int, todayStr string) (model.DashboardData, error) {
	now, cycleStartDay, periodStart, nextPeriodStart, periodEnd, err := s.resolveCycleWindow(ctx, userID, month, year, todayStr)
	if err != nil {
		return model.DashboardData{}, err
	}

	summary, err := s.dashboard.GetSummary(ctx, userID, now, periodStart, nextPeriodStart)
	if err != nil {
		return model.DashboardData{}, err
	}
	summary.CycleStartDay = cycleStartDay
	summary.PeriodStart = periodStart
	summary.PeriodEnd = periodEnd
	return summary, nil
}

func (s *FinanceService) ListAccounts(ctx context.Context, userID string) ([]model.Account, error) {
	return s.accounts.List(ctx, userID, true)
}

func (s *FinanceService) CreateAccount(ctx context.Context, userID string, input model.AccountInput) (model.Account, error) {
	normalized, openingBalance, err := ValidateAndNormalizeAccount(input, true)
	if err != nil {
		return model.Account{}, err
	}
	return s.accounts.Create(ctx, userID, normalized, openingBalance)
}

func (s *FinanceService) UpdateAccount(ctx context.Context, userID, id string, input model.AccountInput) (model.Account, error) {
	if _, err := uuid.Parse(id); err != nil {
		return model.Account{}, repository.NewValidationError("ID dompet tidak valid.")
	}
	normalized, _, err := ValidateAndNormalizeAccount(input, false)
	if err != nil {
		return model.Account{}, err
	}
	return s.accounts.Update(ctx, userID, id, normalized)
}

func (s *FinanceService) DeleteAccount(ctx context.Context, userID, id string, archive bool) (bool, error) {
	if _, err := uuid.Parse(id); err != nil {
		return false, repository.NewValidationError("ID dompet tidak valid.")
	}
	return s.accounts.Delete(ctx, userID, id, archive)
}

func (s *FinanceService) ListTransactions(ctx context.Context, userID string, filter model.TransactionFilter) (model.TransactionListResult, model.PeriodInfo, error) {
	if filter.AccountID != "" {
		if _, err := uuid.Parse(filter.AccountID); err != nil {
			return model.TransactionListResult{}, model.PeriodInfo{}, repository.NewValidationError("Filter account_id tidak valid.")
		}
	}
	if filter.CategoryID != "" {
		if _, err := uuid.Parse(filter.CategoryID); err != nil {
			return model.TransactionListResult{}, model.PeriodInfo{}, repository.NewValidationError("Filter category_id tidak valid.")
		}
	}
	if filter.Type != "" && !model.ValidTransactionType(model.TransactionType(filter.Type)) {
		return model.TransactionListResult{}, model.PeriodInfo{}, repository.NewValidationError("Filter tipe transaksi tidak valid.")
	}
	if filter.Cursor != "" {
		if _, _, _, err := repository.ParseTransactionCursor(filter.Cursor); err != nil {
			return model.TransactionListResult{}, model.PeriodInfo{}, err
		}
	}

	now, cycleStartDay, periodStart, nextPeriodStart, periodEnd, err := s.resolveCycleWindow(ctx, userID, filter.Month, filter.Year, filter.Today)
	if err != nil {
		return model.TransactionListResult{}, model.PeriodInfo{}, err
	}

	period := model.PeriodInfo{
		CycleStartDay: cycleStartDay,
		PeriodStart:   periodStart,
		PeriodEnd:     periodEnd,
	}

	var queryStart, queryNext string
	switch {
	case filter.Month != nil || filter.Year != nil || filter.Range == "month":
		queryStart = periodStart
		queryNext = nextPeriodStart
	case filter.Range == "today":
		queryStart = now.Format("2006-01-02")
		queryNext = now.AddDate(0, 0, 1).Format("2006-01-02")
	case filter.Range == "week":
		offsetFromMonday := (int(now.Weekday()) + 6) % 7
		weekStart := now.AddDate(0, 0, -offsetFromMonday)
		queryStart = weekStart.Format("2006-01-02")
		queryNext = weekStart.AddDate(0, 0, 7).Format("2006-01-02")
	}

	result, err := s.transactions.List(ctx, userID, filter, queryStart, queryNext)
	if err != nil {
		return model.TransactionListResult{}, model.PeriodInfo{}, err
	}
	return result, period, nil
}

func (s *FinanceService) CreateTransaction(ctx context.Context, userID string, input model.TransactionInput) (model.TransactionWithRelations, error) {
	normalized, err := ValidateAndNormalizeTransaction(input)
	if err != nil {
		return model.TransactionWithRelations{}, err
	}
	return s.transactions.Create(ctx, userID, normalized)
}

func (s *FinanceService) UpdateTransaction(ctx context.Context, userID, id string, input model.TransactionInput) (model.TransactionWithRelations, error) {
	if _, err := uuid.Parse(id); err != nil {
		return model.TransactionWithRelations{}, repository.NewValidationError("ID transaksi tidak valid.")
	}
	normalized, err := ValidateAndNormalizeTransaction(input)
	if err != nil {
		return model.TransactionWithRelations{}, err
	}
	return s.transactions.Update(ctx, userID, id, normalized)
}

func (s *FinanceService) DeleteTransaction(ctx context.Context, userID, id string) error {
	if _, err := uuid.Parse(id); err != nil {
		return repository.NewValidationError("ID transaksi tidak valid.")
	}
	return s.transactions.Delete(ctx, userID, id)
}

func (s *FinanceService) ListBudgets(ctx context.Context, userID string, month, year *int, todayStr string) ([]model.BudgetWithSpend, model.PeriodInfo, error) {
	_, cycleStartDay, periodStart, nextPeriodStart, periodEnd, err := s.resolveCycleWindow(ctx, userID, month, year, todayStr)
	if err != nil {
		return nil, model.PeriodInfo{}, err
	}
	budgets, err := s.budgets.ListWithSpend(ctx, userID, periodStart, nextPeriodStart)
	if err != nil {
		return nil, model.PeriodInfo{}, err
	}
	return budgets, model.PeriodInfo{
		CycleStartDay: cycleStartDay,
		PeriodStart:   periodStart,
		PeriodEnd:     periodEnd,
	}, nil
}

func (s *FinanceService) CreateBudget(ctx context.Context, userID string, input model.BudgetCreateInput) (model.Budget, error) {
	normalized, err := ValidateBudgetCreate(input)
	if err != nil {
		return model.Budget{}, err
	}
	return s.budgets.Create(ctx, userID, normalized)
}

func (s *FinanceService) UpdateBudget(ctx context.Context, userID, id string, input model.BudgetUpdateInput) (model.Budget, error) {
	if _, err := uuid.Parse(id); err != nil {
		return model.Budget{}, repository.NewValidationError("ID anggaran tidak valid.")
	}
	limit, err := ValidateBudgetLimit(input.LimitAmount)
	if err != nil {
		return model.Budget{}, err
	}
	return s.budgets.Update(ctx, userID, id, limit)
}

func (s *FinanceService) DeleteBudget(ctx context.Context, userID, id string) error {
	if _, err := uuid.Parse(id); err != nil {
		return repository.NewValidationError("ID anggaran tidak valid.")
	}
	return s.budgets.Delete(ctx, userID, id)
}

func (s *FinanceService) ListCategories(ctx context.Context, userID string) ([]model.Category, error) {
	return s.categories.List(ctx, userID)
}

func (s *FinanceService) CreateCategory(ctx context.Context, userID string, input model.CategoryInput) (model.Category, error) {
	normalized, err := ValidateAndNormalizeCategory(input)
	if err != nil {
		return model.Category{}, err
	}
	return s.categories.Create(ctx, userID, normalized)
}

func (s *FinanceService) UpdateCategory(ctx context.Context, userID, id string, input model.CategoryInput) (model.Category, error) {
	if _, err := uuid.Parse(id); err != nil {
		return model.Category{}, repository.NewValidationError("ID kategori tidak valid.")
	}
	normalized, err := ValidateAndNormalizeCategory(input)
	if err != nil {
		return model.Category{}, err
	}
	return s.categories.Update(ctx, userID, id, normalized)
}

func (s *FinanceService) DeleteCategory(ctx context.Context, userID, id string) error {
	if _, err := uuid.Parse(id); err != nil {
		return repository.NewValidationError("ID kategori tidak valid.")
	}
	return s.categories.Delete(ctx, userID, id)
}

func (s *FinanceService) GetProfile(ctx context.Context, user middleware.AuthUser) (model.Profile, error) {
	return s.profiles.Get(ctx, user)
}

func (s *FinanceService) UpdateProfile(ctx context.Context, user middleware.AuthUser, input model.ProfileInput) (model.Profile, error) {
	normalized, err := ValidateAndNormalizeProfile(input)
	if err != nil {
		return model.Profile{}, err
	}
	return s.profiles.Update(ctx, user, normalized)
}
