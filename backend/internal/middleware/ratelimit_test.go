package middleware

import (
	"bytes"
	"encoding/json"
	"io"
	"net/http"
	"net/http/httptest"
	"testing"
)

func TestRateLimitBlocksExcessBurst(t *testing.T) {
	okHandler := http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.WriteHeader(http.StatusOK)
	})

	wrapped := RateLimit(1, 3)(okHandler)

	for i := 0; i < 3; i++ {
		req := httptest.NewRequest(http.MethodGet, "/api/v1/health", nil)
		req.RemoteAddr = "198.51.100.10:12345"
		rec := httptest.NewRecorder()
		wrapped.ServeHTTP(rec, req)
		if rec.Code != http.StatusOK {
			t.Fatalf("request %d: expected 200, got %d", i+1, rec.Code)
		}
	}

	req := httptest.NewRequest(http.MethodGet, "/api/v1/health", nil)
	req.RemoteAddr = "198.51.100.10:12345"
	rec := httptest.NewRecorder()
	wrapped.ServeHTTP(rec, req)
	if rec.Code != http.StatusTooManyRequests {
		t.Fatalf("4th request: expected 429, got %d", rec.Code)
	}
	if rec.Header().Get("Retry-After") == "" {
		t.Fatalf("expected Retry-After header on 429 response")
	}

	var body map[string]string
	if err := json.Unmarshal(rec.Body.Bytes(), &body); err != nil || body["error"] == "" {
		t.Fatalf("expected JSON error payload, got %q", rec.Body.String())
	}

	// Separate client IP must not be affected.
	otherReq := httptest.NewRequest(http.MethodGet, "/api/v1/health", nil)
	otherReq.RemoteAddr = "198.51.100.11:55555"
	otherRec := httptest.NewRecorder()
	wrapped.ServeHTTP(otherRec, otherReq)
	if otherRec.Code != http.StatusOK {
		t.Fatalf("other IP request: expected 200, got %d", otherRec.Code)
	}
}

func TestMethodRateLimitOnlyThrottlesWrites(t *testing.T) {
	okHandler := http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.WriteHeader(http.StatusOK)
	})
	wrapped := MethodRateLimit([]string{http.MethodPost, http.MethodPut, http.MethodPatch, http.MethodDelete}, 1, 2)(okHandler)

	for i := 0; i < 2; i++ {
		req := httptest.NewRequest(http.MethodPatch, "/api/v1/accounts/22222222-2222-2222-2222-222222222222/archive", nil)
		req.RemoteAddr = "203.0.113.7:9999"
		rec := httptest.NewRecorder()
		wrapped.ServeHTTP(rec, req)
		if rec.Code != http.StatusOK {
			t.Fatalf("PATCH %d: expected 200, got %d", i+1, rec.Code)
		}
	}

	blocked := httptest.NewRequest(http.MethodPost, "/api/v1/transactions", nil)
	blocked.RemoteAddr = "203.0.113.7:9999"
	blockedRec := httptest.NewRecorder()
	wrapped.ServeHTTP(blockedRec, blocked)
	if blockedRec.Code != http.StatusTooManyRequests {
		t.Fatalf("3rd write: expected 429, got %d", blockedRec.Code)
	}

	// GET requests are untouched by write-only limiter.
	getReq := httptest.NewRequest(http.MethodGet, "/api/v1/transactions", nil)
	getReq.RemoteAddr = "203.0.113.7:9999"
	getRec := httptest.NewRecorder()
	wrapped.ServeHTTP(getRec, getReq)
	if getRec.Code != http.StatusOK {
		t.Fatalf("GET: expected 200, got %d", getRec.Code)
	}
}

func TestRateLimitIsolatesAuthenticatedUsersSharingIP(t *testing.T) {
	okHandler := http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.WriteHeader(http.StatusOK)
	})
	wrapped := RateLimit(1, 1)(okHandler)

	req1 := httptest.NewRequest(http.MethodGet, "/api/v1/dashboard", nil)
	req1.RemoteAddr = "198.51.100.42:1000"
	req1 = req1.WithContext(ContextWithAuthUser(req1.Context(), AuthUser{UserID: "11111111-1111-1111-1111-111111111111"}))
	rec1 := httptest.NewRecorder()
	wrapped.ServeHTTP(rec1, req1)
	if rec1.Code != http.StatusOK {
		t.Fatalf("user 1 first request: expected 200, got %d", rec1.Code)
	}

	// Second call from user 1 is throttled
	req1Blocked := httptest.NewRequest(http.MethodGet, "/api/v1/dashboard", nil)
	req1Blocked.RemoteAddr = "198.51.100.42:1000"
	req1Blocked = req1Blocked.WithContext(ContextWithAuthUser(req1Blocked.Context(), AuthUser{UserID: "11111111-1111-1111-1111-111111111111"}))
	rec1Blocked := httptest.NewRecorder()
	wrapped.ServeHTTP(rec1Blocked, req1Blocked)
	if rec1Blocked.Code != http.StatusTooManyRequests {
		t.Fatalf("user 1 second request: expected 429, got %d", rec1Blocked.Code)
	}

	// User 2 behind the exact same NAT IP still succeeds
	req2 := httptest.NewRequest(http.MethodGet, "/api/v1/dashboard", nil)
	req2.RemoteAddr = "198.51.100.42:1000"
	req2 = req2.WithContext(ContextWithAuthUser(req2.Context(), AuthUser{UserID: "22222222-2222-2222-2222-222222222222"}))
	rec2 := httptest.NewRecorder()
	wrapped.ServeHTTP(rec2, req2)
	if rec2.Code != http.StatusOK {
		t.Fatalf("user 2 behind same NAT IP: expected 200, got %d", rec2.Code)
	}
}

func TestMaxBodyBytesRejectsOversizedPayload(t *testing.T) {
	handler := MaxBodyBytes(16)(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if _, err := io.ReadAll(r.Body); err != nil {
			http.Error(w, "too large", http.StatusRequestEntityTooLarge)
			return
		}
		w.WriteHeader(http.StatusOK)
	}))

	req := httptest.NewRequest(http.MethodPost, "/api/v1/transactions", bytes.NewReader(make([]byte, 64)))
	rec := httptest.NewRecorder()
	handler.ServeHTTP(rec, req)
	if rec.Code != http.StatusRequestEntityTooLarge {
		t.Fatalf("expected 413, got %d", rec.Code)
	}
}
