package middleware

import (
	"context"
	"crypto/ecdsa"
	"crypto/elliptic"
	"crypto/rsa"
	"encoding/base64"
	"encoding/json"
	"errors"
	"fmt"
	"math/big"
	"net/http"
	"strings"
	"sync"
	"time"

	"github.com/golang-jwt/jwt/v5"
	"github.com/google/uuid"
	"golang.org/x/sync/singleflight"
)

type contextKey string

const authUserContextKey contextKey = "ra_finance_auth_user"

// AuthUser represents the verified Supabase user attached to the request context.
type AuthUser struct {
	UserID   string
	Email    string
	FullName string
}

// SupabaseClaims extends standard JWT registered claims with Supabase auth fields.
type SupabaseClaims struct {
	Email        string                 `json:"email"`
	Role         string                 `json:"role"`
	UserMetadata map[string]interface{} `json:"user_metadata"`
	jwt.RegisteredClaims
}

// UserIDFromContext extracts the verified user UUID from the request context.
func UserIDFromContext(ctx context.Context) (string, bool) {
	u, ok := AuthUserFromContext(ctx)
	if !ok || u.UserID == "" {
		return "", false
	}
	return u.UserID, true
}

// AuthUserFromContext extracts the full verified AuthUser from the request context.
func AuthUserFromContext(ctx context.Context) (AuthUser, bool) {
	u, ok := ctx.Value(authUserContextKey).(AuthUser)
	return u, ok
}

// ContextWithAuthUser attaches an AuthUser to a context (useful in tests and middleware).
func ContextWithAuthUser(ctx context.Context, user AuthUser) context.Context {
	return context.WithValue(ctx, authUserContextKey, user)
}

// Verifier validates Supabase JWT access tokens via HS256 secret and/or JWKS (ES256/RS256).
type Verifier struct {
	jwtSecret      []byte
	jwks           *jwksCache
	expectedIssuer string
}

// NewVerifier builds a JWT verifier supporting HS256 (jwtSecret) and asymmetric JWKS (jwksURL).
func NewVerifier(jwtSecret, jwksURL string) *Verifier {
	return NewVerifierWithHTTPClient(jwtSecret, jwksURL, &http.Client{Timeout: 5 * time.Second})
}

// NewVerifierWithHTTPClient builds a JWT verifier using a custom HTTP client for JWKS fetches.
func NewVerifierWithHTTPClient(jwtSecret, jwksURL string, client *http.Client) *Verifier {
	var cache *jwksCache
	if strings.TrimSpace(jwksURL) != "" {
		if client == nil {
			client = &http.Client{Timeout: 5 * time.Second}
		}
		cache = newJWKSCache(jwksURL, 5*time.Minute, client)
	}
	return &Verifier{
		jwtSecret: []byte(jwtSecret),
		jwks:      cache,
	}
}

// WithSupabaseURL configures strict JWT `iss` claim validation when SUPABASE_URL is set.
func (v *Verifier) WithSupabaseURL(supabaseURL string) *Verifier {
	clean := strings.TrimRight(strings.TrimSpace(supabaseURL), "/")
	if clean != "" {
		v.expectedIssuer = clean + "/auth/v1"
	}
	return v
}

// WithExpectedIssuer configures an explicit expected JWT `iss` claim.
func (v *Verifier) WithExpectedIssuer(issuer string) *Verifier {
	v.expectedIssuer = strings.TrimRight(strings.TrimSpace(issuer), "/")
	return v
}

// VerifyToken parses and validates a JWT string, returning the verified AuthUser.
func (v *Verifier) VerifyToken(ctx context.Context, tokenString string) (AuthUser, error) {
	claims := &SupabaseClaims{}

	allowedMethods := make([]string, 0, 3)
	if len(v.jwtSecret) > 0 {
		allowedMethods = append(allowedMethods, jwt.SigningMethodHS256.Alg())
	}
	if v.jwks != nil {
		allowedMethods = append(allowedMethods, jwt.SigningMethodES256.Alg(), jwt.SigningMethodRS256.Alg())
	}
	if len(allowedMethods) == 0 {
		return AuthUser{}, errors.New("no JWT verification keys configured")
	}

	parser := jwt.NewParser(
		jwt.WithValidMethods(allowedMethods),
		jwt.WithExpirationRequired(),
	)

	token, err := parser.ParseWithClaims(tokenString, claims, func(t *jwt.Token) (interface{}, error) {
		alg := t.Method.Alg()
		switch alg {
		case jwt.SigningMethodHS256.Alg():
			if len(v.jwtSecret) == 0 {
				return nil, errors.New("HS256 secret not configured")
			}
			return v.jwtSecret, nil
		case jwt.SigningMethodES256.Alg(), jwt.SigningMethodRS256.Alg():
			if v.jwks == nil {
				return nil, errors.New("JWKS endpoint not configured")
			}
			kid, _ := t.Header["kid"].(string)
			return v.jwks.getKey(ctx, kid)
		default:
			return nil, fmt.Errorf("unsupported signing method: %s", alg)
		}
	})
	if err != nil {
		return AuthUser{}, fmt.Errorf("invalid token: %w", err)
	}
	if !token.Valid {
		return AuthUser{}, errors.New("token is not valid")
	}

	if !hasAuthenticatedAudience(claims.Audience) {
		return AuthUser{}, errors.New("invalid token audience")
	}

	if v.expectedIssuer != "" {
		gotIss := strings.TrimRight(strings.TrimSpace(claims.Issuer), "/")
		if gotIss != v.expectedIssuer {
			return AuthUser{}, errors.New("invalid token issuer")
		}
	}

	sub := strings.TrimSpace(claims.Subject)
	if sub == "" {
		return AuthUser{}, errors.New("missing subject claim")
	}
	if _, err := uuid.Parse(sub); err != nil {
		return AuthUser{}, errors.New("invalid subject uuid")
	}

	fullName := ""
	if claims.UserMetadata != nil {
		if raw, ok := claims.UserMetadata["full_name"].(string); ok {
			fullName = strings.TrimSpace(raw)
		}
	}

	return AuthUser{
		UserID:   sub,
		Email:    strings.TrimSpace(claims.Email),
		FullName: fullName,
	}, nil
}

func hasAuthenticatedAudience(aud jwt.ClaimStrings) bool {
	for _, a := range aud {
		if strings.TrimSpace(a) == "authenticated" {
			return true
		}
	}
	return false
}

// RequireAuth enforces a valid Supabase Bearer JWT and injects the verified user into context.
func RequireAuth(verifier *Verifier) func(http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			authHeader := strings.TrimSpace(r.Header.Get("Authorization"))
			if authHeader == "" {
				writeJSONError(w, http.StatusUnauthorized, "Token autentikasi wajib disertakan.")
				return
			}

			parts := strings.SplitN(authHeader, " ", 2)
			if len(parts) != 2 || !strings.EqualFold(parts[0], "Bearer") || strings.TrimSpace(parts[1]) == "" {
				writeJSONError(w, http.StatusUnauthorized, "Format Authorization header tidak valid.")
				return
			}

			user, err := verifier.VerifyToken(r.Context(), strings.TrimSpace(parts[1]))
			if err != nil {
				writeJSONError(w, http.StatusUnauthorized, "Sesi tidak valid atau telah berakhir.")
				return
			}

			ctx := ContextWithAuthUser(r.Context(), user)
			next.ServeHTTP(w, r.WithContext(ctx))
		})
	}
}

func writeJSONError(w http.ResponseWriter, status int, msg string) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(map[string]string{"error": msg})
}

// --- JWKS Cache for ES256 / RS256 Supabase tokens ---

type jwkDoc struct {
	Keys []jwkKey `json:"keys"`
}

type jwkKey struct {
	Kty string `json:"kty"`
	Kid string `json:"kid"`
	Use string `json:"use"`
	Alg string `json:"alg"`
	Crv string `json:"crv"`
	X   string `json:"x"`
	Y   string `json:"y"`
	N   string `json:"n"`
	E   string `json:"e"`
}

type jwksCache struct {
	url         string
	ttl         time.Duration
	client      *http.Client
	mu          sync.RWMutex
	sf          singleflight.Group
	keys        map[string]interface{}
	defaultKey  interface{}
	fetchedAt   time.Time
	lastRefresh time.Time
}

func newJWKSCache(url string, ttl time.Duration, client *http.Client) *jwksCache {
	return &jwksCache{
		url:    url,
		ttl:    ttl,
		client: client,
		keys:   make(map[string]interface{}),
	}
}

func (c *jwksCache) getKey(ctx context.Context, kid string) (interface{}, error) {
	c.mu.RLock()
	expired := time.Since(c.fetchedAt) > c.ttl || (len(c.keys) == 0 && c.defaultKey == nil)
	var found interface{}
	if kid != "" {
		found = c.keys[kid]
	} else {
		found = c.defaultKey
	}
	canRefreshMissing := time.Since(c.lastRefresh) > 30*time.Second
	c.mu.RUnlock()

	if !expired && found != nil {
		return found, nil
	}

	if expired || (found == nil && canRefreshMissing) {
		if err := c.refresh(ctx); err != nil && found == nil {
			return nil, err
		}
	}

	c.mu.RLock()
	defer c.mu.RUnlock()
	if kid != "" {
		if k, ok := c.keys[kid]; ok {
			return k, nil
		}
		return nil, fmt.Errorf("jwks key %q not found", kid)
	}
	if c.defaultKey != nil {
		return c.defaultKey, nil
	}
	return nil, errors.New("no usable keys in jwks")
}

// refresh deduplicates concurrent JWKS fetches using singleflight.Group to prevent thundering herds.
func (c *jwksCache) refresh(ctx context.Context) error {
	_, err, _ := c.sf.Do("jwks_refresh", func() (interface{}, error) {
		// Re-check inside singleflight in case an earlier flight just populated the cache.
		c.mu.RLock()
		fresh := !c.fetchedAt.IsZero() && time.Since(c.lastRefresh) < 2*time.Second && (len(c.keys) > 0 || c.defaultKey != nil)
		c.mu.RUnlock()
		if fresh {
			return nil, nil
		}

		fetchCtx, cancel := context.WithTimeout(context.WithoutCancel(ctx), 5*time.Second)
		defer cancel()

		req, err := http.NewRequestWithContext(fetchCtx, http.MethodGet, c.url, nil)
		if err != nil {
			return nil, err
		}
		resp, err := c.client.Do(req)
		if err != nil {
			return nil, err
		}
		defer resp.Body.Close()

		if resp.StatusCode != http.StatusOK {
			return nil, fmt.Errorf("jwks endpoint returned status %d", resp.StatusCode)
		}

		var doc jwkDoc
		if err := json.NewDecoder(resp.Body).Decode(&doc); err != nil {
			return nil, err
		}

		parsed := make(map[string]interface{}, len(doc.Keys))
		var first interface{}
		for _, k := range doc.Keys {
			pub, err := parseJWKPublicKey(k)
			if err != nil {
				continue
			}
			if first == nil {
				first = pub
			}
			if k.Kid != "" {
				parsed[k.Kid] = pub
			}
		}

		now := time.Now()
		c.mu.Lock()
		c.keys = parsed
		c.defaultKey = first
		c.fetchedAt = now
		c.lastRefresh = now
		c.mu.Unlock()
		return nil, nil
	})
	return err
}

func parseJWKPublicKey(k jwkKey) (interface{}, error) {
	switch k.Kty {
	case "EC":
		if k.Crv != "P-256" {
			return nil, fmt.Errorf("unsupported EC curve: %s", k.Crv)
		}
		xb, err := base64.RawURLEncoding.DecodeString(k.X)
		if err != nil {
			return nil, err
		}
		yb, err := base64.RawURLEncoding.DecodeString(k.Y)
		if err != nil {
			return nil, err
		}
		return &ecdsa.PublicKey{
			Curve: elliptic.P256(),
			X:     new(big.Int).SetBytes(xb),
			Y:     new(big.Int).SetBytes(yb),
		}, nil
	case "RSA":
		nb, err := base64.RawURLEncoding.DecodeString(k.N)
		if err != nil {
			return nil, err
		}
		eb, err := base64.RawURLEncoding.DecodeString(k.E)
		if err != nil {
			return nil, err
		}
		eInt := new(big.Int).SetBytes(eb).Int64()
		return &rsa.PublicKey{
			N: new(big.Int).SetBytes(nb),
			E: int(eInt),
		}, nil
	default:
		return nil, fmt.Errorf("unsupported JWK key type: %s", k.Kty)
	}
}
