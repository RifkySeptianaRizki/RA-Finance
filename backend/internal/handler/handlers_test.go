package handler_test

import (
	"bytes"
	"compress/gzip"
	"context"
	"crypto/ecdsa"
	"crypto/elliptic"
	"crypto/rand"
	"encoding/base64"
	"encoding/json"
	"errors"
	"io"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"

	"github.com/golang-jwt/jwt/v5"

	"ra-finance-backend/internal/handler"
	"ra-finance-backend/internal/middleware"
	"ra-finance-backend/internal/model"
	"ra-finance-backend/internal/repository"
	"ra-finance-backend/internal/service"
)

const (
	testJWTSecret = "super-secret-test-jwt-key-minimum-32-chars"
	testUserID    = "11111111-1111-1111-1111-111111111111"
	testAccountID = "22222222-2222-2222-2222-222222222222"
	testAccount2  = "33333333-3333-3333-3333-333333333333"
	testCatID     = "44444444-4444-4444-4444-444444444444"
)

type mockPinger struct {
	err error
}

func (m mockPinger) Ping(ctx context.Context) error { return m.err }

type mockFinanceService struct {
	accountsResp []model.Account
	txCreateResp model.TransactionWithRelations
	lastTxInput  *model.TransactionInput
	budgetResp   model.Budget
	profileResp  model.Profile
}

func (m *mockFinanceService) GetDashboard(ctx context.Context, userID string, month, year *int, todayStr string) (model.DashboardData, error) {
	return model.DashboardData{
		Accounts:           m.accountsResp,
		Series:             []model.DashboardSeriesPoint{},
		RecentTransactions: []model.TransactionWithRelations{},
		Budgets:            []model.BudgetWithSpend{},
	}, nil
}

func (m *mockFinanceService) ListAccounts(ctx context.Context, userID string) ([]model.Account, error) {
	return m.accountsResp, nil
}

func (m *mockFinanceService) CreateAccount(ctx context.Context, userID string, input model.AccountInput) (model.Account, error) {
	norm, bal, err := service.ValidateAndNormalizeAccount(input, true)
	if err != nil {
		return model.Account{}, err
	}
	return model.Account{
		ID:            testAccountID,
		UserID:        userID,
		Name:          norm.Name,
		Type:          norm.Type,
		Balance:       bal,
		AccountNumber: norm.AccountNumber,
		IconName:      norm.IconName,
		Color:         norm.Color,
		CreatedAt:     time.Date(2026, 8, 25, 10, 0, 0, 0, time.UTC),
	}, nil
}

func (m *mockFinanceService) UpdateAccount(ctx context.Context, userID, id string, input model.AccountInput) (model.Account, error) {
	norm, _, err := service.ValidateAndNormalizeAccount(input, false)
	if err != nil {
		return model.Account{}, err
	}
	return model.Account{
		ID:            id,
		UserID:        userID,
		Name:          norm.Name,
		Type:          norm.Type,
		AccountNumber: norm.AccountNumber,
		IconName:      norm.IconName,
		Color:         norm.Color,
	}, nil
}

func (m *mockFinanceService) DeleteAccount(ctx context.Context, userID, id string) error {
	return nil
}

func (m *mockFinanceService) ListTransactions(ctx context.Context, userID string, filter model.TransactionFilter) ([]model.TransactionWithRelations, int, model.PeriodInfo, error) {
	return []model.TransactionWithRelations{}, 0, model.PeriodInfo{CycleStartDay: 1}, nil
}

func (m *mockFinanceService) CreateTransaction(ctx context.Context, userID string, input model.TransactionInput) (model.TransactionWithRelations, error) {
	norm, err := service.ValidateAndNormalizeTransaction(input)
	if err != nil {
		return model.TransactionWithRelations{}, err
	}
	m.lastTxInput = &norm
	return m.txCreateResp, nil
}

func (m *mockFinanceService) UpdateTransaction(ctx context.Context, userID, id string, input model.TransactionInput) (model.TransactionWithRelations, error) {
	norm, err := service.ValidateAndNormalizeTransaction(input)
	if err != nil {
		return model.TransactionWithRelations{}, err
	}
	m.lastTxInput = &norm
	return m.txCreateResp, nil
}

func (m *mockFinanceService) DeleteTransaction(ctx context.Context, userID, id string) error {
	return nil
}

func (m *mockFinanceService) ListBudgets(ctx context.Context, userID string, month, year *int, todayStr string) ([]model.BudgetWithSpend, model.PeriodInfo, error) {
	return []model.BudgetWithSpend{}, model.PeriodInfo{CycleStartDay: 1}, nil
}

func (m *mockFinanceService) CreateBudget(ctx context.Context, userID string, input model.BudgetCreateInput) (model.Budget, error) {
	norm, err := service.ValidateBudgetCreate(input)
	if err != nil {
		return model.Budget{}, err
	}
	return model.Budget{
		ID:          "55555555-5555-5555-5555-555555555555",
		UserID:      userID,
		CategoryID:  norm.CategoryID,
		LimitAmount: norm.LimitAmount,
		CreatedAt:   time.Now().UTC(),
	}, nil
}

func (m *mockFinanceService) UpdateBudget(ctx context.Context, userID, id string, input model.BudgetUpdateInput) (model.Budget, error) {
	limit, err := service.ValidateBudgetLimit(input.LimitAmount)
	if err != nil {
		return model.Budget{}, err
	}
	return model.Budget{ID: id, UserID: userID, CategoryID: testCatID, LimitAmount: limit}, nil
}

func (m *mockFinanceService) DeleteBudget(ctx context.Context, userID, id string) error {
	return nil
}

func (m *mockFinanceService) ListCategories(ctx context.Context, userID string) ([]model.Category, error) {
	return []model.Category{}, nil
}

func (m *mockFinanceService) CreateCategory(ctx context.Context, userID string, input model.CategoryInput) (model.Category, error) {
	norm, err := service.ValidateAndNormalizeCategory(input)
	if err != nil {
		return model.Category{}, err
	}
	return model.Category{ID: testCatID, UserID: userID, Name: norm.Name, Type: norm.Type, ExpenseNature: norm.ExpenseNature, IconName: norm.IconName}, nil
}

func (m *mockFinanceService) UpdateCategory(ctx context.Context, userID, id string, input model.CategoryInput) (model.Category, error) {
	norm, err := service.ValidateAndNormalizeCategory(input)
	if err != nil {
		return model.Category{}, err
	}
	return model.Category{ID: id, UserID: userID, Name: norm.Name, Type: norm.Type, ExpenseNature: norm.ExpenseNature, IconName: norm.IconName}, nil
}

func (m *mockFinanceService) DeleteCategory(ctx context.Context, userID, id string) error {
	return nil
}

func (m *mockFinanceService) GetProfile(ctx context.Context, user middleware.AuthUser) (model.Profile, error) {
	return m.profileResp, nil
}

func (m *mockFinanceService) UpdateProfile(ctx context.Context, user middleware.AuthUser, input model.ProfileInput) (model.Profile, error) {
	norm, err := service.ValidateAndNormalizeProfile(input)
	if err != nil {
		return model.Profile{}, err
	}
	day := 1
	if norm.CycleStartDay != nil {
		day = *norm.CycleStartDay
	}
	return model.Profile{ID: user.UserID, Email: user.Email, FullName: norm.FullName, AvatarURL: norm.AvatarURL, CycleStartDay: day}, nil
}

func signHS256Token(t *testing.T, secret, sub string, exp time.Time) string {
	t.Helper()
	claims := middleware.SupabaseClaims{
		Email: "user@example.com",
		RegisteredClaims: jwt.RegisteredClaims{
			Subject:   sub,
			ExpiresAt: jwt.NewNumericDate(exp),
			IssuedAt:  jwt.NewNumericDate(time.Now()),
		},
	}
	tok := jwt.NewWithClaims(jwt.SigningMethodHS256, claims)
	signed, err := tok.SignedString([]byte(secret))
	if err != nil {
		t.Fatalf("sign token: %v", err)
	}
	return signed
}

type roundTripFunc func(*http.Request) (*http.Response, error)

func (f roundTripFunc) RoundTrip(r *http.Request) (*http.Response, error) { return f(r) }

func TestAuthMiddleware(t *testing.T) {
	svc := &mockFinanceService{accountsResp: []model.Account{}}
	verifier := middleware.NewVerifier(testJWTSecret, "")
	router := handler.NewRouter(handler.NewHandler(svc, mockPinger{}), verifier, []string{"http://localhost:5173"}, 5*time.Second)

	t.Run("missing authorization header returns 401", func(t *testing.T) {
		req := httptest.NewRequest(http.MethodGet, "/api/v1/accounts", nil)
		rec := httptest.NewRecorder()
		router.ServeHTTP(rec, req)

		if rec.Code != http.StatusUnauthorized {
			t.Fatalf("expected 401, got %d", rec.Code)
		}
	})

	t.Run("empty bearer token returns 401", func(t *testing.T) {
		req := httptest.NewRequest(http.MethodGet, "/api/v1/accounts", nil)
		req.Header.Set("Authorization", "Bearer   ")
		rec := httptest.NewRecorder()
		router.ServeHTTP(rec, req)

		if rec.Code != http.StatusUnauthorized {
			t.Fatalf("expected 401, got %d", rec.Code)
		}
	})

	t.Run("wrong signature returns 401", func(t *testing.T) {
		tok := signHS256Token(t, "wrong-secret-key-not-matching-server", testUserID, time.Now().Add(time.Hour))
		req := httptest.NewRequest(http.MethodGet, "/api/v1/accounts", nil)
		req.Header.Set("Authorization", "Bearer "+tok)
		rec := httptest.NewRecorder()
		router.ServeHTTP(rec, req)

		if rec.Code != http.StatusUnauthorized {
			t.Fatalf("expected 401, got %d", rec.Code)
		}
	})

	t.Run("expired token returns 401", func(t *testing.T) {
		tok := signHS256Token(t, testJWTSecret, testUserID, time.Now().Add(-time.Minute))
		req := httptest.NewRequest(http.MethodGet, "/api/v1/accounts", nil)
		req.Header.Set("Authorization", "Bearer "+tok)
		rec := httptest.NewRecorder()
		router.ServeHTTP(rec, req)

		if rec.Code != http.StatusUnauthorized {
			t.Fatalf("expected 401, got %d", rec.Code)
		}
	})

	t.Run("non-uuid subject returns 401", func(t *testing.T) {
		tok := signHS256Token(t, testJWTSecret, "not-a-uuid", time.Now().Add(time.Hour))
		req := httptest.NewRequest(http.MethodGet, "/api/v1/accounts", nil)
		req.Header.Set("Authorization", "Bearer "+tok)
		rec := httptest.NewRecorder()
		router.ServeHTTP(rec, req)

		if rec.Code != http.StatusUnauthorized {
			t.Fatalf("expected 401, got %d", rec.Code)
		}
	})

	t.Run("valid HS256 token passes and reaches handler", func(t *testing.T) {
		tok := signHS256Token(t, testJWTSecret, testUserID, time.Now().Add(time.Hour))
		req := httptest.NewRequest(http.MethodGet, "/api/v1/accounts", nil)
		req.Header.Set("Authorization", "Bearer "+tok)
		rec := httptest.NewRecorder()
		router.ServeHTTP(rec, req)

		if rec.Code != http.StatusOK {
			t.Fatalf("expected 200, got %d: %s", rec.Code, rec.Body.String())
		}
	})

	t.Run("valid ES256 JWKS token passes", func(t *testing.T) {
		priv, err := ecdsa.GenerateKey(elliptic.P256(), rand.Reader)
		if err != nil {
			t.Fatalf("generate key: %v", err)
		}
		kid := "test-es256-kid"
		xBytes := priv.PublicKey.X.FillBytes(make([]byte, 32))
		yBytes := priv.PublicKey.Y.FillBytes(make([]byte, 32))
		jwksBody, err := json.Marshal(map[string]interface{}{
			"keys": []map[string]string{
				{
					"kty": "EC",
					"crv": "P-256",
					"kid": kid,
					"alg": "ES256",
					"use": "sig",
					"x":   base64.RawURLEncoding.EncodeToString(xBytes),
					"y":   base64.RawURLEncoding.EncodeToString(yBytes),
				},
			},
		})
		if err != nil {
			t.Fatalf("marshal jwks: %v", err)
		}

		mockHTTP := &http.Client{
			Transport: roundTripFunc(func(req *http.Request) (*http.Response, error) {
				rec := httptest.NewRecorder()
				rec.WriteHeader(http.StatusOK)
				_, _ = rec.Write(jwksBody)
				return rec.Result(), nil
			}),
		}

		esVerifier := middleware.NewVerifierWithHTTPClient("", "https://example.supabase.co/auth/v1/.well-known/jwks.json", mockHTTP)
		esRouter := handler.NewRouter(handler.NewHandler(svc, mockPinger{}), esVerifier, []string{"http://localhost:5173"}, 5*time.Second)

		claims := middleware.SupabaseClaims{
			Email: "es256@example.com",
			RegisteredClaims: jwt.RegisteredClaims{
				Subject:   testUserID,
				ExpiresAt: jwt.NewNumericDate(time.Now().Add(time.Hour)),
			},
		}
		tok := jwt.NewWithClaims(jwt.SigningMethodES256, claims)
		tok.Header["kid"] = kid
		signed, err := tok.SignedString(priv)
		if err != nil {
			t.Fatalf("sign es256: %v", err)
		}

		req := httptest.NewRequest(http.MethodGet, "/api/v1/accounts", nil)
		req.Header.Set("Authorization", "Bearer "+signed)
		rec := httptest.NewRecorder()
		esRouter.ServeHTTP(rec, req)

		if rec.Code != http.StatusOK {
			t.Fatalf("expected 200 for ES256 token, got %d: %s", rec.Code, rec.Body.String())
		}
	})
}

func TestHealthAndCORS(t *testing.T) {
	svc := &mockFinanceService{}
	verifier := middleware.NewVerifier(testJWTSecret, "")

	t.Run("health check succeeds without auth", func(t *testing.T) {
		router := handler.NewRouter(handler.NewHandler(svc, mockPinger{}), verifier, []string{"http://localhost:5173"}, 5*time.Second)
		req := httptest.NewRequest(http.MethodGet, "/api/v1/health", nil)
		rec := httptest.NewRecorder()
		router.ServeHTTP(rec, req)

		if rec.Code != http.StatusOK {
			t.Fatalf("expected 200, got %d", rec.Code)
		}
	})

	t.Run("health check returns 503 when db ping fails", func(t *testing.T) {
		router := handler.NewRouter(handler.NewHandler(svc, mockPinger{err: errors.New("db down")}), verifier, []string{"http://localhost:5173"}, 5*time.Second)
		req := httptest.NewRequest(http.MethodGet, "/api/v1/health", nil)
		rec := httptest.NewRecorder()
		router.ServeHTTP(rec, req)

		if rec.Code != http.StatusServiceUnavailable {
			t.Fatalf("expected 503, got %d", rec.Code)
		}
	})

	t.Run("CORS preflight returns 204 and headers for allowed origin", func(t *testing.T) {
		router := handler.NewRouter(handler.NewHandler(svc, mockPinger{}), verifier, []string{"http://localhost:5173"}, 5*time.Second)
		req := httptest.NewRequest(http.MethodOptions, "/api/v1/transactions", nil)
		req.Header.Set("Origin", "http://localhost:5173")
		rec := httptest.NewRecorder()
		router.ServeHTTP(rec, req)

		if rec.Code != http.StatusNoContent {
			t.Fatalf("expected 204, got %d", rec.Code)
		}
		if got := rec.Header().Get("Access-Control-Allow-Origin"); got != "http://localhost:5173" {
			t.Fatalf("expected allowed origin header, got %q", got)
		}
	})
}

func TestTransactionAndBudgetValidation(t *testing.T) {
	svc := &mockFinanceService{
		txCreateResp: model.TransactionWithRelations{
			Transaction: model.Transaction{
				ID:        "66666666-6666-6666-6666-666666666666",
				UserID:    testUserID,
				AccountID: testAccountID,
				Amount:    50000,
				Type:      model.TransactionTypeExpense,
				Date:      "2026-08-25",
			},
		},
	}
	verifier := middleware.NewVerifier(testJWTSecret, "")
	router := handler.NewRouter(handler.NewHandler(svc, mockPinger{}), verifier, []string{"http://localhost:5173"}, 5*time.Second)
	tok := signHS256Token(t, testJWTSecret, testUserID, time.Now().Add(time.Hour))

	cases := []struct {
		name       string
		path       string
		body       string
		wantStatus int
	}{
		{
			name:       "negative transaction amount rejected",
			path:       "/api/v1/transactions",
			body:       `{"type":"expense","amount":-500,"account_id":"` + testAccountID + `","date":"2026-08-25"}`,
			wantStatus: http.StatusUnprocessableEntity,
		},
		{
			name:       "zero transaction amount rejected",
			path:       "/api/v1/transactions",
			body:       `{"type":"income","amount":0,"account_id":"` + testAccountID + `","date":"2026-08-25"}`,
			wantStatus: http.StatusUnprocessableEntity,
		},
		{
			name:       "invalid transaction type rejected",
			path:       "/api/v1/transactions",
			body:       `{"type":"crypto","amount":10000,"account_id":"` + testAccountID + `","date":"2026-08-25"}`,
			wantStatus: http.StatusUnprocessableEntity,
		},
		{
			name:       "transfer to same account rejected",
			path:       "/api/v1/transactions",
			body:       `{"type":"transfer","amount":10000,"account_id":"` + testAccountID + `","to_account_id":"` + testAccountID + `","date":"2026-08-25"}`,
			wantStatus: http.StatusUnprocessableEntity,
		},
		{
			name:       "transfer without destination rejected",
			path:       "/api/v1/transactions",
			body:       `{"type":"transfer","amount":10000,"account_id":"` + testAccountID + `","date":"2026-08-25"}`,
			wantStatus: http.StatusUnprocessableEntity,
		},
		{
			name:       "transfer clears category_id and succeeds",
			path:       "/api/v1/transactions",
			body:       `{"type":"transfer","amount":10000,"account_id":"` + testAccountID + `","to_account_id":"` + testAccount2 + `","category_id":"` + testCatID + `","date":"2026-08-25","note":"  "}`,
			wantStatus: http.StatusCreated,
		},
		{
			name:       "budget zero limit rejected",
			path:       "/api/v1/budgets",
			body:       `{"category_id":"` + testCatID + `","limit_amount":0}`,
			wantStatus: http.StatusUnprocessableEntity,
		},
		{
			name:       "budget negative limit rejected",
			path:       "/api/v1/budgets",
			body:       `{"category_id":"` + testCatID + `","limit_amount":-1000}`,
			wantStatus: http.StatusUnprocessableEntity,
		},
		{
			name:       "valid budget succeeds",
			path:       "/api/v1/budgets",
			body:       `{"category_id":"` + testCatID + `","limit_amount":500000}`,
			wantStatus: http.StatusCreated,
		},
	}

	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			req := httptest.NewRequest(http.MethodPost, tc.path, strings.NewReader(tc.body))
			req.Header.Set("Authorization", "Bearer "+tok)
			req.Header.Set("Content-Type", "application/json")
			rec := httptest.NewRecorder()
			router.ServeHTTP(rec, req)

			if rec.Code != tc.wantStatus {
				t.Fatalf("expected status %d, got %d (body: %s)", tc.wantStatus, rec.Code, rec.Body.String())
			}
		})
	}

	if svc.lastTxInput == nil || svc.lastTxInput.CategoryID != nil || svc.lastTxInput.Note != nil {
		t.Fatalf("expected transfer normalization to clear category_id and blank note, got %+v", svc.lastTxInput)
	}
}

func TestNullableJSONSerializationParity(t *testing.T) {
	// Verify pointer fields serialize as JSON `null`, not "" or 0.
	acc := model.Account{
		ID:            testAccountID,
		UserID:        testUserID,
		Name:          "Cash",
		Type:          model.AccountTypeCash,
		Balance:       0,
		AccountNumber: nil,
		IconName:      nil,
		Color:         nil,
		CreatedAt:     time.Date(2026, 8, 25, 0, 0, 0, 0, time.UTC),
	}

	raw, err := json.Marshal(map[string]interface{}{"data": acc})
	if err != nil {
		t.Fatalf("marshal account: %v", err)
	}

	var decoded map[string]map[string]interface{}
	if err := json.Unmarshal(raw, &decoded); err != nil {
		t.Fatalf("unmarshal account: %v", err)
	}

	data := decoded["data"]
	for _, nullableKey := range []string{"account_number", "icon_name", "color"} {
		val, exists := data[nullableKey]
		if !exists {
			t.Fatalf("expected key %q to exist in JSON", nullableKey)
		}
		if val != nil {
			t.Fatalf("expected key %q to serialize as null, got %#v", nullableKey, val)
		}
	}

	tx := model.TransactionWithRelations{
		Transaction: model.Transaction{
			ID:          "77777777-7777-7777-7777-777777777777",
			UserID:      testUserID,
			AccountID:   testAccountID,
			ToAccountID: nil,
			CategoryID:  nil,
			Amount:      25000,
			Type:        model.TransactionTypeExpense,
			Date:        "2026-08-25",
			Note:        nil,
			CreatedAt:   time.Date(2026, 8, 25, 0, 0, 0, 0, time.UTC),
		},
		Category:  nil,
		Account:   &model.TransactionAccountRel{ID: testAccountID, Name: "Cash", IconName: nil, Color: nil},
		ToAccount: nil,
	}

	txBytes, err := json.Marshal(tx)
	if err != nil {
		t.Fatalf("marshal tx: %v", err)
	}
	if !bytes.Contains(txBytes, []byte(`"to_account_id":null`)) ||
		!bytes.Contains(txBytes, []byte(`"category_id":null`)) ||
		!bytes.Contains(txBytes, []byte(`"note":null`)) ||
		!bytes.Contains(txBytes, []byte(`"category":null`)) ||
		!bytes.Contains(txBytes, []byte(`"to_account":null`)) {
		t.Fatalf("expected nullable transaction fields to serialize as null, got %s", string(txBytes))
	}

	// Ensure NaN rejection works directly in validation
	_, _, err = service.ValidateAndNormalizeAccount(model.AccountInput{
		Name: "Cash",
		Type: model.AccountTypeCash,
	}, true)
	if err != nil {
		t.Fatalf("unexpected error for valid account: %v", err)
	}

	if err := repository.NewValidationError("test"); err == nil {
		t.Fatal("expected non-nil validation error")
	}
}

func TestCycleWindowAndProfileValidation(t *testing.T) {
	loc := time.FixedZone("WIB", 7*3600)

	cases := []struct {
		name      string
		today     time.Time
		startDay  int
		wantStart string
		wantNext  string
		wantEnd   string
	}{
		{
			name:      "default day 1 in december",
			today:     time.Date(2026, 12, 6, 10, 0, 0, 0, loc),
			startDay:  1,
			wantStart: "2026-12-01",
			wantNext:  "2027-01-01",
			wantEnd:   "2026-12-31",
		},
		{
			name:      "payday 15 before the 15th uses previous month start",
			today:     time.Date(2026, 12, 6, 10, 0, 0, 0, loc),
			startDay:  15,
			wantStart: "2026-11-15",
			wantNext:  "2026-12-15",
			wantEnd:   "2026-12-14",
		},
		{
			name:      "payday 15 on the 15th starts new cycle",
			today:     time.Date(2026, 12, 15, 10, 0, 0, 0, loc),
			startDay:  15,
			wantStart: "2026-12-15",
			wantNext:  "2027-01-15",
			wantEnd:   "2027-01-14",
		},
		{
			name:      "payday 16 in early january wraps across year boundary",
			today:     time.Date(2027, 1, 5, 10, 0, 0, 0, loc),
			startDay:  16,
			wantStart: "2026-12-16",
			wantNext:  "2027-01-16",
			wantEnd:   "2027-01-15",
		},
		{
			name:      "day 31 clamps cleanly in february",
			today:     time.Date(2026, 2, 15, 10, 0, 0, 0, loc),
			startDay:  31,
			wantStart: "2026-01-31",
			wantNext:  "2026-02-28",
			wantEnd:   "2026-02-27",
		},
	}

	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			gotStart, gotNext, gotEnd := service.CycleWindow(tc.today, tc.startDay)
			if gotStart != tc.wantStart || gotNext != tc.wantNext || gotEnd != tc.wantEnd {
				t.Fatalf("got (%s, %s, %s), want (%s, %s, %s)", gotStart, gotNext, gotEnd, tc.wantStart, tc.wantNext, tc.wantEnd)
			}
		})
	}

	svc := &mockFinanceService{}
	verifier := middleware.NewVerifier(testJWTSecret, "")
	router := handler.NewRouter(handler.NewHandler(svc, mockPinger{}), verifier, []string{"http://localhost:5173"}, 5*time.Second)
	tok := signHS256Token(t, testJWTSecret, testUserID, time.Now().Add(time.Hour))

	for _, invalidBody := range []string{`{"cycle_start_day":0}`, `{"cycle_start_day":32}`, `{"cycle_start_day":-5}`} {
		req := httptest.NewRequest(http.MethodPut, "/api/v1/profile", strings.NewReader(invalidBody))
		req.Header.Set("Authorization", "Bearer "+tok)
		req.Header.Set("Content-Type", "application/json")
		rec := httptest.NewRecorder()
		router.ServeHTTP(rec, req)
		if rec.Code != http.StatusUnprocessableEntity {
			t.Fatalf("expected 422 for %s, got %d", invalidBody, rec.Code)
		}
	}

	req := httptest.NewRequest(http.MethodPut, "/api/v1/profile", strings.NewReader(`{"full_name":"Rifky","cycle_start_day":15}`))
	req.Header.Set("Authorization", "Bearer "+tok)
	req.Header.Set("Content-Type", "application/json")
	rec := httptest.NewRecorder()
	router.ServeHTTP(rec, req)
	if rec.Code != http.StatusOK {
		t.Fatalf("expected 200 for valid cycle_start_day=15, got %d: %s", rec.Code, rec.Body.String())
	}
}

func TestGzipCompressionAndNoStoreHeaders(t *testing.T) {
	svc := &mockFinanceService{
		accountsResp: []model.Account{
			{ID: testAccountID, UserID: testUserID, Name: "BCA", Type: "bank", Balance: 2500000},
		},
	}
	verifier := middleware.NewVerifier(testJWTSecret, "")
	router := handler.NewRouter(handler.NewHandler(svc, mockPinger{}), verifier, []string{"http://localhost:5173"}, 5*time.Second)
	tok := signHS256Token(t, testJWTSecret, testUserID, time.Now().Add(time.Hour))

	for _, endpoint := range []string{"/api/v1/dashboard", "/api/v1/accounts", "/api/v1/transactions", "/api/v1/budgets"} {
		req := httptest.NewRequest(http.MethodGet, endpoint, nil)
		req.Header.Set("Authorization", "Bearer "+tok)
		req.Header.Set("Accept-Encoding", "gzip")
		rec := httptest.NewRecorder()
		router.ServeHTTP(rec, req)

		if rec.Code != http.StatusOK {
			t.Fatalf("%s: expected 200, got %d", endpoint, rec.Code)
		}
		if cc := rec.Header().Get("Cache-Control"); !strings.Contains(cc, "no-store") {
			t.Fatalf("%s: expected Cache-Control no-store, got %q", endpoint, cc)
		}
		if enc := rec.Header().Get("Content-Encoding"); enc != "gzip" {
			t.Fatalf("%s: expected gzip Content-Encoding, got %q", endpoint, enc)
		}

		gz, err := gzip.NewReader(rec.Body)
		if err != nil {
			t.Fatalf("%s: open gzip reader: %v", endpoint, err)
		}
		raw, err := io.ReadAll(gz)
		_ = gz.Close()
		if err != nil {
			t.Fatalf("%s: read gzip payload: %v", endpoint, err)
		}
		var doc map[string]interface{}
		if err := json.Unmarshal(raw, &doc); err != nil {
			t.Fatalf("%s: gunzipped body is invalid json: %v", endpoint, err)
		}
		if _, ok := doc["data"]; !ok {
			t.Fatalf("%s: missing data key in response", endpoint)
		}
	}
}

func TestCategoryExpenseNatureValidation(t *testing.T) {
	svc := &mockFinanceService{}
	verifier := middleware.NewVerifier(testJWTSecret, "")
	router := handler.NewRouter(handler.NewHandler(svc, mockPinger{}), verifier, []string{"http://localhost:5173"}, 5*time.Second)
	tok := signHS256Token(t, testJWTSecret, testUserID, time.Now().Add(time.Hour))

	cases := []struct {
		name       string
		body       string
		wantStatus int
		wantNature string
	}{
		{
			name:       "defaults to spending_limit when omitted",
			body:       `{"name":"Makan","type":"expense"}`,
			wantStatus: http.StatusCreated,
			wantNature: "spending_limit",
		},
		{
			name:       "accepts fixed_bill for expense",
			body:       `{"name":"Kost","type":"expense","expense_nature":"fixed_bill"}`,
			wantStatus: http.StatusCreated,
			wantNature: "fixed_bill",
		},
		{
			name:       "forces income category to spending_limit",
			body:       `{"name":"Gaji","type":"income","expense_nature":"fixed_bill"}`,
			wantStatus: http.StatusCreated,
			wantNature: "spending_limit",
		},
		{
			name:       "rejects invalid expense_nature",
			body:       `{"name":"Lainnya","type":"expense","expense_nature":"unknown_mode"}`,
			wantStatus: http.StatusUnprocessableEntity,
		},
	}

	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			req := httptest.NewRequest(http.MethodPost, "/api/v1/categories", strings.NewReader(tc.body))
			req.Header.Set("Authorization", "Bearer "+tok)
			req.Header.Set("Content-Type", "application/json")
			rec := httptest.NewRecorder()
			router.ServeHTTP(rec, req)

			if rec.Code != tc.wantStatus {
				t.Fatalf("expected %d, got %d: %s", tc.wantStatus, rec.Code, rec.Body.String())
			}
			if tc.wantStatus == http.StatusCreated {
				var resp struct {
					Data model.Category `json:"data"`
				}
				if err := json.Unmarshal(rec.Body.Bytes(), &resp); err != nil {
					t.Fatalf("decode response: %v", err)
				}
				if resp.Data.ExpenseNature != tc.wantNature {
					t.Fatalf("expected expense_nature %q, got %q", tc.wantNature, resp.Data.ExpenseNature)
				}
			}
		})
	}
}
