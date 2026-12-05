package repository_test

import (
	"errors"
	"testing"

	"ra-finance-backend/internal/model"
	"ra-finance-backend/internal/repository"
)

func TestBalanceGuardPreventNegativeWallet(t *testing.T) {
	cashID := "11111111-1111-1111-1111-111111111111"
	bcaID := "22222222-2222-2222-2222-222222222222"
	names := map[string]string{
		cashID: "Cash",
		bcaID:  "BCA",
	}

	assertValidationErr := func(t *testing.T, err error) {
		t.Helper()
		if err == nil {
			t.Fatal("expected ValidationError, got nil")
		}
		var valErr *repository.ValidationError
		if !errors.As(err, &valErr) {
			t.Fatalf("expected *repository.ValidationError, got %T: %v", err, err)
		}
	}

	t.Run("rejects expense on empty Rp0 wallet", func(t *testing.T) {
		balances := map[string]int64{cashID: 0}
		deltas := repository.ComputeBalanceDeltasCents(nil, &repository.TxBalanceEffect{
			Type:      model.TransactionTypeExpense,
			AccountID: cashID,
			Amount:    50000,
		})
		assertValidationErr(t, repository.ValidateBalanceDeltasCents(balances, names, deltas))
	})

	t.Run("rejects expense exceeding partial wallet balance", func(t *testing.T) {
		balances := map[string]int64{cashID: 2500000} // Rp25.000
		deltas := repository.ComputeBalanceDeltasCents(nil, &repository.TxBalanceEffect{
			Type:      model.TransactionTypeExpense,
			AccountID: cashID,
			Amount:    30000,
		})
		assertValidationErr(t, repository.ValidateBalanceDeltasCents(balances, names, deltas))
	})

	t.Run("allows expense exactly draining wallet to Rp0", func(t *testing.T) {
		balances := map[string]int64{cashID: 2500000}
		deltas := repository.ComputeBalanceDeltasCents(nil, &repository.TxBalanceEffect{
			Type:      model.TransactionTypeExpense,
			AccountID: cashID,
			Amount:    25000,
		})
		if err := repository.ValidateBalanceDeltasCents(balances, names, deltas); err != nil {
			t.Fatalf("unexpected error: %v", err)
		}
	})

	t.Run("rejects transfer exceeding source balance", func(t *testing.T) {
		balances := map[string]int64{cashID: 1000000, bcaID: 0} // Cash Rp10.000
		deltas := repository.ComputeBalanceDeltasCents(nil, &repository.TxBalanceEffect{
			Type:        model.TransactionTypeTransfer,
			AccountID:   cashID,
			ToAccountID: &bcaID,
			Amount:      15000,
		})
		assertValidationErr(t, repository.ValidateBalanceDeltasCents(balances, names, deltas))
	})

	t.Run("allows editing expense upward within combined available balance", func(t *testing.T) {
		// Current Cash is Rp20.000, existing expense is Rp30.000 -> updating to Rp45.000 leaves Rp5.000
		balances := map[string]int64{cashID: 2000000}
		prev := &repository.TxBalanceEffect{
			Type:      model.TransactionTypeExpense,
			AccountID: cashID,
			Amount:    30000,
		}
		next := &repository.TxBalanceEffect{
			Type:      model.TransactionTypeExpense,
			AccountID: cashID,
			Amount:    45000,
		}
		deltas := repository.ComputeBalanceDeltasCents(prev, next)
		if err := repository.ValidateBalanceDeltasCents(balances, names, deltas); err != nil {
			t.Fatalf("unexpected error: %v", err)
		}
	})

	t.Run("rejects deleting income after funds were spent", func(t *testing.T) {
		// Wallet currently has Rp20.000, trying to delete Rp50.000 income would result in -Rp30.000
		balances := map[string]int64{cashID: 2000000}
		prev := &repository.TxBalanceEffect{
			Type:      model.TransactionTypeIncome,
			AccountID: cashID,
			Amount:    50000,
		}
		deltas := repository.ComputeBalanceDeltasCents(prev, nil)
		assertValidationErr(t, repository.ValidateBalanceDeltasCents(balances, names, deltas))
	})

	t.Run("allows income on empty or previously negative wallet", func(t *testing.T) {
		balances := map[string]int64{cashID: -5000000}
		deltas := repository.ComputeBalanceDeltasCents(nil, &repository.TxBalanceEffect{
			Type:      model.TransactionTypeIncome,
			AccountID: cashID,
			Amount:    20000,
		})
		if err := repository.ValidateBalanceDeltasCents(balances, names, deltas); err != nil {
			t.Fatalf("unexpected error: %v", err)
		}
	})
}
