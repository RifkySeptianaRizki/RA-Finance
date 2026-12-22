package service

import (
	"math"
	"strings"
	"time"
	"unicode/utf8"

	"github.com/google/uuid"

	"ra-finance-backend/internal/model"
	"ra-finance-backend/internal/repository"
)

var jakartaLoc = loadJakartaLocation()

func loadJakartaLocation() *time.Location {
	loc, err := time.LoadLocation("Asia/Jakarta")
	if err != nil {
		return time.FixedZone("WIB", 7*3600)
	}
	return loc
}

// NowJakarta returns the current time in Asia/Jakarta (WIB, UTC+7).
func NowJakarta() time.Time {
	return time.Now().In(jakartaLoc)
}

// MonthWindow returns [monthStart, nextMonthStart) as YYYY-MM-DD strings.
func MonthWindow(year, month int) (string, string) {
	start := time.Date(year, time.Month(month), 1, 0, 0, 0, 0, jakartaLoc)
	next := start.AddDate(0, 1, 0)
	return start.Format("2006-01-02"), next.Format("2006-01-02")
}

// ClampDay clamps a desired day-of-month (1..31) to the actual number of days in (year, month).
func ClampDay(year int, month time.Month, day int) int {
	if day < 1 {
		return 1
	}
	lastDay := time.Date(year, month+1, 0, 0, 0, 0, 0, time.UTC).Day()
	if day > lastDay {
		return lastDay
	}
	return day
}

// CycleWindow computes the active billing cycle [periodStart, nextPeriodStart) and inclusive periodEnd
// for a given reference date `today` and user `startDay` (1..31).
func CycleWindow(today time.Time, startDay int) (periodStart, nextPeriodStart, periodEnd string) {
	if startDay < 1 {
		startDay = 1
	}
	if startDay > 31 {
		startDay = 31
	}

	y, m, d := today.Year(), today.Month(), today.Day()
	curAnchorDay := ClampDay(y, m, startDay)

	var startYear int
	var startMonth time.Month
	if d >= curAnchorDay {
		startYear, startMonth = y, m
	} else {
		prev := time.Date(y, m-1, 1, 0, 0, 0, 0, today.Location())
		startYear, startMonth = prev.Year(), prev.Month()
	}

	return CycleWindowForYearMonth(startYear, int(startMonth), startDay)
}

// CycleWindowForYearMonth returns [periodStart, nextPeriodStart) and inclusive periodEnd
// starting in (year, month) on `startDay` (clamped for short months).
func CycleWindowForYearMonth(year, month, startDay int) (periodStart, nextPeriodStart, periodEnd string) {
	if startDay < 1 {
		startDay = 1
	}
	if startDay > 31 {
		startDay = 31
	}
	m := time.Month(month)
	start := time.Date(year, m, ClampDay(year, m, startDay), 0, 0, 0, 0, jakartaLoc)
	nextBase := time.Date(year, m+1, 1, 0, 0, 0, 0, jakartaLoc)
	next := time.Date(nextBase.Year(), nextBase.Month(), ClampDay(nextBase.Year(), nextBase.Month(), startDay), 0, 0, 0, 0, jakartaLoc)
	end := next.AddDate(0, 0, -1)
	return start.Format("2006-01-02"), next.Format("2006-01-02"), end.Format("2006-01-02")
}

func trimOptionalString(s *string) *string {
	if s == nil {
		return nil
	}
	trimmed := strings.TrimSpace(*s)
	if trimmed == "" {
		return nil
	}
	return &trimmed
}

func roundMoney(v float64) float64 {
	return math.Round(v*100) / 100
}

func ValidateAndNormalizeAccount(input model.AccountInput, isCreate bool) (model.AccountInput, float64, error) {
	name := strings.TrimSpace(input.Name)
	if name == "" {
		return model.AccountInput{}, 0, repository.NewValidationError("Nama dompet wajib diisi.")
	}
	if utf8.RuneCountInString(name) > 60 {
		return model.AccountInput{}, 0, repository.NewValidationError("Nama dompet terlalu panjang (maksimal 60 karakter).")
	}
	if !model.ValidAccountType(input.Type) {
		return model.AccountInput{}, 0, repository.NewValidationError("Jenis dompet tidak valid.")
	}

	accNum := trimOptionalString(input.AccountNumber)
	if accNum != nil && utf8.RuneCountInString(*accNum) > 60 {
		return model.AccountInput{}, 0, repository.NewValidationError("Nomor rekening terlalu panjang (maksimal 60 karakter).")
	}

	var openingBalance float64
	if isCreate && input.Balance != nil {
		b := *input.Balance
		if math.IsNaN(b) || math.IsInf(b, 0) {
			return model.AccountInput{}, 0, repository.NewValidationError("Saldo awal tidak valid.")
		}
		if b < 0 {
			return model.AccountInput{}, 0, repository.NewValidationError("Saldo awal tidak boleh negatif.")
		}
		openingBalance = roundMoney(b)
	}

	normalized := model.AccountInput{
		Name:          name,
		Type:          input.Type,
		AccountNumber: accNum,
		IconName:      trimOptionalString(input.IconName),
		Color:         trimOptionalString(input.Color),
	}
	return normalized, openingBalance, nil
}

func ValidateAndNormalizeTransaction(input model.TransactionInput) (model.TransactionInput, error) {
	if !model.ValidTransactionType(input.Type) {
		return model.TransactionInput{}, repository.NewValidationError("Tipe transaksi tidak valid.")
	}

	if math.IsNaN(input.Amount) || math.IsInf(input.Amount, 0) || input.Amount <= 0 {
		return model.TransactionInput{}, repository.NewValidationError("Nominal harus lebih dari 0.")
	}
	amount := roundMoney(input.Amount)
	if amount <= 0 {
		return model.TransactionInput{}, repository.NewValidationError("Nominal harus lebih dari 0.")
	}

	accountID := strings.TrimSpace(input.AccountID)
	if accountID == "" {
		return model.TransactionInput{}, repository.NewValidationError("Pilih sumber dana.")
	}
	if _, err := uuid.Parse(accountID); err != nil {
		return model.TransactionInput{}, repository.NewValidationError("ID dompet sumber tidak valid.")
	}

	dateStr := strings.TrimSpace(input.Date)
	if dateStr == "" {
		return model.TransactionInput{}, repository.NewValidationError("Tanggal wajib diisi.")
	}
	if _, err := time.Parse("2006-01-02", dateStr); err != nil {
		return model.TransactionInput{}, repository.NewValidationError("Format tanggal harus YYYY-MM-DD.")
	}

	note := trimOptionalString(input.Note)
	if note != nil && utf8.RuneCountInString(*note) > 250 {
		return model.TransactionInput{}, repository.NewValidationError("Catatan terlalu panjang (maksimal 250 karakter).")
	}

	var toAccountID *string
	var categoryID *string

	if input.Type == model.TransactionTypeTransfer {
		rawTo := trimOptionalString(input.ToAccountID)
		if rawTo == nil {
			return model.TransactionInput{}, repository.NewValidationError("Pilih dompet tujuan.")
		}
		if _, err := uuid.Parse(*rawTo); err != nil {
			return model.TransactionInput{}, repository.NewValidationError("ID dompet tujuan tidak valid.")
		}
		if *rawTo == accountID {
			return model.TransactionInput{}, repository.NewValidationError("Dompet tujuan harus berbeda.")
		}
		toAccountID = rawTo
		categoryID = nil
	} else {
		toAccountID = nil
		rawCat := trimOptionalString(input.CategoryID)
		if rawCat != nil {
			if _, err := uuid.Parse(*rawCat); err != nil {
				return model.TransactionInput{}, repository.NewValidationError("ID kategori tidak valid.")
			}
			categoryID = rawCat
		}
	}

	return model.TransactionInput{
		Type:        input.Type,
		Amount:      amount,
		AccountID:   accountID,
		ToAccountID: toAccountID,
		CategoryID:  categoryID,
		Date:        dateStr,
		Note:        note,
	}, nil
}

func ValidateBudgetCreate(input model.BudgetCreateInput) (model.BudgetCreateInput, error) {
	catID := strings.TrimSpace(input.CategoryID)
	if catID == "" {
		return model.BudgetCreateInput{}, repository.NewValidationError("Pilih kategori.")
	}
	if _, err := uuid.Parse(catID); err != nil {
		return model.BudgetCreateInput{}, repository.NewValidationError("ID kategori tidak valid.")
	}

	limit, err := ValidateBudgetLimit(input.LimitAmount)
	if err != nil {
		return model.BudgetCreateInput{}, err
	}

	return model.BudgetCreateInput{
		CategoryID:  catID,
		LimitAmount: limit,
	}, nil
}

func ValidateBudgetLimit(limit float64) (float64, error) {
	if math.IsNaN(limit) || math.IsInf(limit, 0) || limit <= 0 {
		return 0, repository.NewValidationError("Batas anggaran harus lebih dari 0.")
	}
	rounded := roundMoney(limit)
	if rounded <= 0 {
		return 0, repository.NewValidationError("Batas anggaran harus lebih dari 0.")
	}
	return rounded, nil
}

func ValidateAndNormalizeCategory(input model.CategoryInput) (model.CategoryInput, error) {
	name := strings.TrimSpace(input.Name)
	if name == "" {
		return model.CategoryInput{}, repository.NewValidationError("Nama kategori tidak boleh kosong.")
	}
	if utf8.RuneCountInString(name) > 60 {
		return model.CategoryInput{}, repository.NewValidationError("Nama kategori terlalu panjang (maksimal 60 karakter).")
	}
	if !model.ValidCategoryKind(input.Type) {
		return model.CategoryInput{}, repository.NewValidationError("Tipe kategori tidak valid.")
	}

	expenseNature := strings.TrimSpace(input.ExpenseNature)
	if expenseNature == "" {
		expenseNature = string(model.ExpenseNatureSpendingLimit)
	} else if !model.ValidExpenseNature(expenseNature) {
		return model.CategoryInput{}, repository.NewValidationError("Sifat pengeluaran tidak valid.")
	}
	if input.Type == model.CategoryKindIncome {
		expenseNature = string(model.ExpenseNatureSpendingLimit)
	}

	icon := trimOptionalString(input.IconName)
	if icon == nil {
		def := "ellipsis"
		icon = &def
	}

	return model.CategoryInput{
		Name:          name,
		Type:          input.Type,
		ExpenseNature: expenseNature,
		IconName:      icon,
	}, nil
}

func ValidateAndNormalizeProfile(input model.ProfileInput) (model.ProfileInput, error) {
	fullNameSet := input.FullNameSet || input.FullName != nil
	avatarURLSet := input.AvatarURLSet || input.AvatarURL != nil

	fullName := trimOptionalString(input.FullName)
	if fullName != nil && utf8.RuneCountInString(*fullName) > 100 {
		return model.ProfileInput{}, repository.NewValidationError("Nama lengkap terlalu panjang (maksimal 100 karakter).")
	}
	avatarURL := trimOptionalString(input.AvatarURL)
	if avatarURL != nil && utf8.RuneCountInString(*avatarURL) > 500 {
		return model.ProfileInput{}, repository.NewValidationError("URL avatar terlalu panjang.")
	}
	if input.CycleStartDay != nil && (*input.CycleStartDay < 1 || *input.CycleStartDay > 31) {
		return model.ProfileInput{}, repository.NewValidationError("Tanggal mulai siklus bulanan harus antara 1 sampai 31.")
	}
	return model.ProfileInput{
		FullName:      fullName,
		FullNameSet:   fullNameSet,
		AvatarURL:     avatarURL,
		AvatarURLSet:  avatarURLSet,
		CycleStartDay: input.CycleStartDay,
	}, nil
}
