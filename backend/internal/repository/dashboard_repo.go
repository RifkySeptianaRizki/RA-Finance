package repository

import (
	"context"
	"fmt"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"
	"golang.org/x/sync/errgroup"

	"ra-finance-backend/internal/model"
)

type DashboardRepository struct {
	pool     *pgxpool.Pool
	accounts *AccountRepository
	txs      *TransactionRepository
	budgets  *BudgetRepository
}

func NewDashboardRepository(
	pool *pgxpool.Pool,
	accounts *AccountRepository,
	txs *TransactionRepository,
	budgets *BudgetRepository,
) *DashboardRepository {
	return &DashboardRepository{
		pool:     pool,
		accounts: accounts,
		txs:      txs,
		budgets:  budgets,
	}
}

func (r *DashboardRepository) GetSummary(
	ctx context.Context,
	userID string,
	today time.Time,
	monthStart, nextMonthStart string,
) (model.DashboardData, error) {
	const days = 14
	seriesStart := today.AddDate(0, 0, -(days - 1))
	seriesStartISO := seriesStart.Format("2006-01-02")
	todayISO := today.Format("2006-01-02")

	var (
		accounts     []model.Account
		allIncome    float64
		allExpense   float64
		monthIncome  float64
		monthExpense float64
		byDate       map[string]model.DashboardSeriesPoint
		recent       []model.TransactionWithRelations
		budgets      []model.BudgetWithSpend
	)

	g, gCtx := errgroup.WithContext(ctx)

	g.Go(func() error {
		accs, err := r.accounts.List(gCtx, userID)
		if err != nil {
			return err
		}
		accounts = accs
		return nil
	})

	g.Go(func() error {
		const totalsQuery = `
			SELECT
				COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 0)::double precision AS all_income,
				COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0)::double precision AS all_expense,
				COALESCE(SUM(CASE WHEN type = 'income' AND date >= $2::date AND date < $3::date THEN amount ELSE 0 END), 0)::double precision AS month_income,
				COALESCE(SUM(CASE WHEN type = 'expense' AND date >= $2::date AND date < $3::date THEN amount ELSE 0 END), 0)::double precision AS month_expense
			FROM public.transactions
			WHERE user_id = $1::uuid
		`
		qCtx, cancel := withQueryTimeout(gCtx)
		defer cancel()

		var aInc, aExp, mInc, mExp float64
		if err := r.pool.QueryRow(qCtx, totalsQuery, userID, monthStart, nextMonthStart).Scan(
			&aInc,
			&aExp,
			&mInc,
			&mExp,
		); err != nil {
			return fmt.Errorf("query dashboard totals: %w", err)
		}
		allIncome = aInc
		allExpense = aExp
		monthIncome = mInc
		monthExpense = mExp
		return nil
	})

	g.Go(func() error {
		const seriesQuery = `
			SELECT
				date::text,
				COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 0)::double precision AS income,
				COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0)::double precision AS expense
			FROM public.transactions
			WHERE user_id = $1::uuid
			  AND date >= $2::date
			  AND date <= $3::date
			GROUP BY date
			ORDER BY date ASC
		`
		qCtx, cancel := withQueryTimeout(gCtx)
		defer cancel()

		rows, err := r.pool.Query(qCtx, seriesQuery, userID, seriesStartISO, todayISO)
		if err != nil {
			return fmt.Errorf("query cashflow series: %w", err)
		}
		defer rows.Close()

		points := make(map[string]model.DashboardSeriesPoint, days)
		for rows.Next() {
			var d string
			var inc, exp float64
			if err := rows.Scan(&d, &inc, &exp); err != nil {
				return fmt.Errorf("scan cashflow series: %w", err)
			}
			points[d] = model.DashboardSeriesPoint{
				Date:    d,
				Income:  inc,
				Expense: exp,
				Net:     inc - exp,
			}
		}
		if err := rows.Err(); err != nil {
			return fmt.Errorf("iterate cashflow series: %w", err)
		}
		byDate = points
		return nil
	})

	g.Go(func() error {
		items, _, err := r.txs.List(gCtx, userID, model.TransactionFilter{Limit: 5}, "", "")
		if err != nil {
			return err
		}
		recent = items
		return nil
	})

	g.Go(func() error {
		items, err := r.budgets.ListWithSpend(gCtx, userID, monthStart, nextMonthStart)
		if err != nil {
			return err
		}
		budgets = items
		return nil
	})

	if err := g.Wait(); err != nil {
		return model.DashboardData{}, err
	}

	var totalBalance float64
	for _, a := range accounts {
		totalBalance += a.Balance
	}

	series := make([]model.DashboardSeriesPoint, 0, days)
	for i := 0; i < days; i++ {
		iso := seriesStart.AddDate(0, 0, i).Format("2006-01-02")
		if pt, ok := byDate[iso]; ok {
			series = append(series, pt)
		} else {
			series = append(series, model.DashboardSeriesPoint{
				Date:    iso,
				Income:  0,
				Expense: 0,
				Net:     0,
			})
		}
	}

	return model.DashboardData{
		Accounts:           accounts,
		TotalBalance:       totalBalance,
		MonthIncome:        monthIncome,
		MonthExpense:       monthExpense,
		AllIncome:          allIncome,
		AllExpense:         allExpense,
		Series:             series,
		RecentTransactions: recent,
		Budgets:            budgets,
	}, nil
}
