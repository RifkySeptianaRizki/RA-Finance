package middleware

import (
	"encoding/json"
	"net"
	"net/http"
	"strconv"
	"strings"
	"sync"
	"time"
)

type tokenBucket struct {
	tokens     float64
	lastRefill time.Time
	lastSeen   time.Time
}

// Limiter implements a thread-safe per-key token bucket rate limiter.
type Limiter struct {
	mu          sync.Mutex
	buckets     map[string]*tokenBucket
	rps         float64
	burst       float64
	lastCleanup time.Time
}

const (
	limiterCleanupInterval = 2 * time.Minute
	limiterEntryTTL        = 5 * time.Minute
	limiterMaxBuckets      = 10000
)

// NewLimiter creates a token bucket rate limiter allowing `burst` immediate requests
// and refilling at `rps` requests per second.
func NewLimiter(rps float64, burst int) *Limiter {
	if rps <= 0 {
		rps = 1
	}
	if burst < 1 {
		burst = 1
	}
	now := time.Now()
	return &Limiter{
		buckets:     make(map[string]*tokenBucket),
		rps:         rps,
		burst:       float64(burst),
		lastCleanup: now,
	}
}

// Allow checks whether `key` has capacity for 1 request at time `now`.
// Returns allowed bool and suggested retryAfter seconds when rejected.
func (l *Limiter) Allow(key string, now time.Time) (bool, int) {
	l.mu.Lock()
	defer l.mu.Unlock()

	if now.Sub(l.lastCleanup) >= limiterCleanupInterval || len(l.buckets) > limiterMaxBuckets {
		l.cleanupLocked(now)
	}

	b, exists := l.buckets[key]
	if !exists {
		if len(l.buckets) >= limiterMaxBuckets {
			// Guard against memory exhaustion from distributed key floods.
			return false, 1
		}
		l.buckets[key] = &tokenBucket{
			tokens:     l.burst - 1,
			lastRefill: now,
			lastSeen:   now,
		}
		return true, 0
	}

	elapsed := now.Sub(b.lastRefill).Seconds()
	if elapsed > 0 {
		b.tokens += elapsed * l.rps
		if b.tokens > l.burst {
			b.tokens = l.burst
		}
		b.lastRefill = now
	}
	b.lastSeen = now

	if b.tokens >= 1 {
		b.tokens -= 1
		return true, 0
	}

	missing := 1 - b.tokens
	retrySec := int(missing/l.rps) + 1
	if retrySec < 1 {
		retrySec = 1
	}
	return false, retrySec
}

func (l *Limiter) cleanupLocked(now time.Time) {
	for k, b := range l.buckets {
		if now.Sub(b.lastSeen) > limiterEntryTTL {
			delete(l.buckets, k)
		}
	}
	l.lastCleanup = now
}

func clientIP(r *http.Request) string {
	addr := strings.TrimSpace(r.RemoteAddr)
	if addr == "" {
		return "unknown"
	}
	if host, _, err := net.SplitHostPort(addr); err == nil && host != "" {
		return host
	}
	return addr
}

func writeRateLimitError(w http.ResponseWriter, retryAfter int) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.Header().Set("Retry-After", strconv.Itoa(retryAfter))
	w.WriteHeader(http.StatusTooManyRequests)
	_ = json.NewEncoder(w).Encode(map[string]string{
		"error": "Terlalu banyak permintaan. Tunggu sebentar lalu coba lagi.",
	})
}

// RateLimit enforces a per-IP token bucket limit on all requests.
func RateLimit(rps float64, burst int) func(http.Handler) http.Handler {
	limiter := NewLimiter(rps, burst)
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			if r.Method == http.MethodOptions {
				next.ServeHTTP(w, r)
				return
			}
			key := clientIP(r)
			if userID, ok := UserIDFromContext(r.Context()); ok && userID != "" {
				key = "u:" + userID
			}
			if ok, retry := limiter.Allow(key, time.Now()); !ok {
				writeRateLimitError(w, retry)
				return
			}
			next.ServeHTTP(w, r)
		})
	}
}

// MethodRateLimit enforces a stricter per-IP/user limit only for specified HTTP methods (e.g. writes).
func MethodRateLimit(methods []string, rps float64, burst int) func(http.Handler) http.Handler {
	limiter := NewLimiter(rps, burst)
	watched := make(map[string]struct{}, len(methods))
	for _, m := range methods {
		watched[strings.ToUpper(strings.TrimSpace(m))] = struct{}{}
	}
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			if _, ok := watched[r.Method]; !ok {
				next.ServeHTTP(w, r)
				return
			}
			key := clientIP(r)
			if userID, ok := UserIDFromContext(r.Context()); ok && userID != "" {
				key = "u:" + userID
			}
			if ok, retry := limiter.Allow(key, time.Now()); !ok {
				writeRateLimitError(w, retry)
				return
			}
			next.ServeHTTP(w, r)
		})
	}
}

// MaxBodyBytes caps incoming request body size to protect memory from oversized payloads.
func MaxBodyBytes(limit int64) func(http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			if r.Body != nil && limit > 0 {
				r.Body = http.MaxBytesReader(w, r.Body, limit)
			}
			next.ServeHTTP(w, r)
		})
	}
}
