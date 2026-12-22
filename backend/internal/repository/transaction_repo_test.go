package repository_test

import (
	"errors"
	"reflect"
	"testing"
	"time"

	"ra-finance-backend/internal/model"
	"ra-finance-backend/internal/repository"
)

func TestBalanceGuardPreventNegativeWallet(t *testing.T) {
	cashID := "11111111-1111-1111-1111-111111111111"
	bcaID := "22222222-2222-2222-2222-222222222222"
	creditID := "99999999-9999-9999-9999-999999999999"
	names := map[string]string{
		cashID:   "Cash",
		bcaID:    "BCA",
		creditID: "Kartu Kredit BCA",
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

	t.Run("allows credit card account to go negative while blocking non-credit wallets", func(t *testing.T) {
		balances := map[string]int64{creditID: 0, cashID: 0}
		types := map[string]model.AccountType{
			creditID: model.AccountTypeCredit,
			cashID:   model.AccountTypeCash,
		}
		creditDeltas := repository.ComputeBalanceDeltasCents(nil, &repository.TxBalanceEffect{
			Type:      model.TransactionTypeExpense,
			AccountID: creditID,
			Amount:    150000,
		})
		if err := repository.ValidateAccountBalancesCents(balances, names, types, creditDeltas); err != nil {
			t.Fatalf("expected credit card expense to succeed, got: %v", err)
		}

		cashDeltas := repository.ComputeBalanceDeltasCents(nil, &repository.TxBalanceEffect{
			Type:      model.TransactionTypeExpense,
			AccountID: cashID,
			Amount:    150000,
		})
		assertValidationErr(t, repository.ValidateAccountBalancesCents(balances, names, types, cashDeltas))
	})
}

func TestDeterministicLockOrderingPreventsTransferDeadlocks(t *testing.T) {
	accA := "11111111-1111-1111-1111-111111111111"
	accB := "99999999-9999-9999-9999-999999999999"

	// Transfer A -> B (A has negative delta, B has positive delta)
	deltasAB := repository.ComputeBalanceDeltasCents(nil, &repository.TxBalanceEffect{
		Type:        model.TransactionTypeTransfer,
		AccountID:   accA,
		ToAccountID: &accB,
		Amount:      50000,
	})
	// Opposing Transfer B -> A (B has negative delta, A has positive delta)
	deltasBA := repository.ComputeBalanceDeltasCents(nil, &repository.TxBalanceEffect{
		Type:        model.TransactionTypeTransfer,
		AccountID:   accB,
		ToAccountID: &accA,
		Amount:      25000,
	})

	idsAB := repository.SortedDeltaAccountIDs(deltasAB)
	idsBA := repository.SortedDeltaAccountIDs(deltasBA)

	want := []string{accA, accB}
	if !reflect.DeepEqual(idsAB, want) {
		t.Fatalf("expected lock order %v for A->B, got %v", want, idsAB)
	}
	if !reflect.DeepEqual(idsBA, want) {
		t.Fatalf("expected identical lock order %v for B->A, got %v", want, idsBA)
	}
}

func TestTransactionCursorEncodeAndParse(t *testing.T) {
	ts := time.Date(2026, 12, 22, 12, 11, 46, 123456789, time.UTC)
	id := "66666666-6666-6666-6666-666666666666"
	encoded := repository.EncodeTransactionCursor("2026-12-22", ts, id)

	gotDate, gotTS, gotID, err := repository.ParseTransactionCursor(encoded)
	if err != nil {
		t.Fatalf("unexpected parse error: %v", err)
	}
	if gotDate != "2026-12-22" || !gotTS.Equal(ts) || gotID != id {
		t.Fatalf("round-trip mismatch: got (%s, %v, %s)", gotDate, gotTS, gotID)
	}

	for _, bad := range []string{
		"invalid",
		"2026-99-99|2026-12-22T12:11:46Z|" + id,
		"2026-12-22|not-a-timestamp|" + id,
		"2026-12-22|2026-12-22T12:11:46Z|not-a-uuid",
	} {
		if _, _, _, err := repository.ParseTransactionCursor(bad); err == nil {
			t.Fatalf("expected error for malformed cursor %q", bad)
		}
	}
}
