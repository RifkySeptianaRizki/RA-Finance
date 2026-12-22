package model

import (
	"encoding/json"
	"time"
)

type AccountType string

const (
	AccountTypeCash    AccountType = "cash"
	AccountTypeBank    AccountType = "bank"
	AccountTypeEWallet AccountType = "ewallet"
	AccountTypeCredit  AccountType = "credit"
	AccountTypeSavings AccountType = "savings"
	AccountTypeOther   AccountType = "other"
)

func ValidAccountType(t AccountType) bool {
	switch t {
	case AccountTypeCash, AccountTypeBank, AccountTypeEWallet, AccountTypeCredit, AccountTypeSavings, AccountTypeOther:
		return true
	default:
		return false
	}
}

type TransactionType string

const (
	TransactionTypeIncome   TransactionType = "income"
	TransactionTypeExpense  TransactionType = "expense"
	TransactionTypeTransfer TransactionType = "transfer"
)

func ValidTransactionType(t TransactionType) bool {
	switch t {
	case TransactionTypeIncome, TransactionTypeExpense, TransactionTypeTransfer:
		return true
	default:
		return false
	}
}

type CategoryKind string

const (
	CategoryKindIncome  CategoryKind = "income"
	CategoryKindExpense CategoryKind = "expense"
)

func ValidCategoryKind(k CategoryKind) bool {
	switch k {
	case CategoryKindIncome, CategoryKindExpense:
		return true
	default:
		return false
	}
}

type ExpenseNature string

const (
	ExpenseNatureSpendingLimit ExpenseNature = "spending_limit"
	ExpenseNatureFixedBill     ExpenseNature = "fixed_bill"
)

func ValidExpenseNature(n string) bool {
	switch ExpenseNature(n) {
	case ExpenseNatureSpendingLimit, ExpenseNatureFixedBill:
		return true
	default:
		return false
	}
}

// Account mirrors public.accounts (plus optional computed tx_count).
type Account struct {
	ID            string      `json:"id"`
	UserID        string      `json:"user_id"`
	Name          string      `json:"name"`
	Type          AccountType `json:"type"`
	Balance       float64     `json:"balance"`
	AccountNumber *string     `json:"account_number"`
	IconName      *string     `json:"icon_name"`
	Color         *string     `json:"color"`
	IsArchived    bool        `json:"is_archived"`
	CreatedAt     time.Time   `json:"created_at"`
	TxCount       int         `json:"tx_count"`
}

// Category mirrors public.categories.
type Category struct {
	ID            string       `json:"id"`
	UserID        string       `json:"user_id"`
	Name          string       `json:"name"`
	Type          CategoryKind `json:"type"`
	ExpenseNature string       `json:"expense_nature"`
	IconName      *string      `json:"icon_name"`
	CreatedAt     time.Time    `json:"created_at"`
}

// Transaction mirrors public.transactions.
type Transaction struct {
	ID          string          `json:"id"`
	UserID      string          `json:"user_id"`
	AccountID   string          `json:"account_id"`
	ToAccountID *string         `json:"to_account_id"`
	CategoryID  *string         `json:"category_id"`
	Amount      float64         `json:"amount"`
	Type        TransactionType `json:"type"`
	Date        string          `json:"date"`
	Note        *string         `json:"note"`
	CreatedAt   time.Time       `json:"created_at"`
}

type TransactionCategoryRel struct {
	ID            string       `json:"id"`
	Name          string       `json:"name"`
	IconName      *string      `json:"icon_name"`
	Type          CategoryKind `json:"type"`
	ExpenseNature string       `json:"expense_nature,omitempty"`
}

type TransactionAccountRel struct {
	ID       string  `json:"id"`
	Name     string  `json:"name"`
	IconName *string `json:"icon_name"`
	Color    *string `json:"color"`
}

type TransactionToAccountRel struct {
	ID   string `json:"id"`
	Name string `json:"name"`
}

type TransactionWithRelations struct {
	Transaction
	Category  *TransactionCategoryRel  `json:"category"`
	Account   *TransactionAccountRel   `json:"account"`
	ToAccount *TransactionToAccountRel `json:"to_account"`
}

type TransactionListResult struct {
	Items        []TransactionWithRelations
	Total        int
	TotalIncome  float64
	TotalExpense float64
	HasMore      bool
	NextCursor   *string
}

// Budget mirrors public.budgets.
type Budget struct {
	ID          string    `json:"id"`
	UserID      string    `json:"user_id"`
	CategoryID  string    `json:"category_id"`
	LimitAmount float64   `json:"limit_amount"`
	CreatedAt   time.Time `json:"created_at"`
}

type BudgetWithSpend struct {
	Budget
	ExpenseNature string                  `json:"expense_nature"`
	Category      *TransactionCategoryRel `json:"category"`
	Spent         float64                 `json:"spent"`
}

type DashboardSeriesPoint struct {
	Date    string  `json:"date"`
	Income  float64 `json:"income"`
	Expense float64 `json:"expense"`
	Net     float64 `json:"net"`
}

type PeriodInfo struct {
	CycleStartDay int    `json:"cycle_start_day"`
	PeriodStart   string `json:"period_start"`
	PeriodEnd     string `json:"period_end"`
}

type DashboardData struct {
	Accounts           []Account                  `json:"accounts"`
	TotalBalance       float64                    `json:"total_balance"`
	MonthIncome        float64                    `json:"month_income"`
	MonthExpense       float64                    `json:"month_expense"`
	AllIncome          float64                    `json:"all_income"`
	AllExpense         float64                    `json:"all_expense"`
	CycleStartDay      int                        `json:"cycle_start_day"`
	PeriodStart        string                     `json:"period_start"`
	PeriodEnd          string                     `json:"period_end"`
	Series             []DashboardSeriesPoint     `json:"series"`
	RecentTransactions []TransactionWithRelations `json:"recent_transactions"`
	Budgets            []BudgetWithSpend          `json:"budgets"`
}

type Profile struct {
	ID            string     `json:"id"`
	Email         string     `json:"email"`
	FullName      *string    `json:"full_name"`
	AvatarURL     *string    `json:"avatar_url"`
	CycleStartDay int        `json:"cycle_start_day"`
	UpdatedAt     *time.Time `json:"updated_at"`
}

// --- Request DTOs ---

type AccountInput struct {
	Name          string      `json:"name"`
	Type          AccountType `json:"type"`
	AccountNumber *string     `json:"account_number"`
	IconName      *string     `json:"icon_name"`
	Color         *string     `json:"color"`
	Balance       *float64    `json:"balance"`
}

type TransactionInput struct {
	Type        TransactionType `json:"type"`
	Amount      float64         `json:"amount"`
	AccountID   string          `json:"account_id"`
	ToAccountID *string         `json:"to_account_id"`
	CategoryID  *string         `json:"category_id"`
	Date        string          `json:"date"`
	Note        *string         `json:"note"`
}

type TransactionFilter struct {
	Month      *int
	Year       *int
	Today      string
	Range      string // "today" | "week" | "month" | "all"
	AccountID  string
	CategoryID string
	Type       string
	Search     string
	Cursor     string // keyset cursor: YYYY-MM-DD|RFC3339Nano|uuid
	Limit      int
	Offset     int
}

type BudgetCreateInput struct {
	CategoryID  string  `json:"category_id"`
	LimitAmount float64 `json:"limit_amount"`
}

type BudgetUpdateInput struct {
	LimitAmount float64 `json:"limit_amount"`
}

type CategoryInput struct {
	Name          string       `json:"name"`
	Type          CategoryKind `json:"type"`
	ExpenseNature string       `json:"expense_nature"`
	IconName      *string      `json:"icon_name"`
}

type ProfileInput struct {
	FullName      *string `json:"full_name"`
	FullNameSet   bool    `json:"-"`
	AvatarURL     *string `json:"avatar_url"`
	AvatarURLSet  bool    `json:"-"`
	CycleStartDay *int    `json:"cycle_start_day"`
}

func (p *ProfileInput) UnmarshalJSON(data []byte) error {
	var raw map[string]json.RawMessage
	if err := json.Unmarshal(data, &raw); err != nil {
		return err
	}
	type alias ProfileInput
	var decoded alias
	if err := json.Unmarshal(data, &decoded); err != nil {
		return err
	}
	*p = ProfileInput(decoded)
	_, p.FullNameSet = raw["full_name"]
	_, p.AvatarURLSet = raw["avatar_url"]
	return nil
}
