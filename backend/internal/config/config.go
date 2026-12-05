package config

import (
	"fmt"
	"os"
	"strings"
	"time"

	"github.com/joho/godotenv"
)

// Config holds validated runtime configuration for the API server.
type Config struct {
	Port              string
	DatabaseURL       string
	SupabaseURL       string
	SupabaseJWTSecret string
	SupabaseJWKSURL   string
	AllowedOrigins    []string
	RequestTimeout    time.Duration
}

// Load reads environment variables (optionally from .env in local dev) and validates required settings.
func Load() (*Config, error) {
	// Load .env if present; ignore missing file in production environments.
	_ = godotenv.Load()

	port := strings.TrimSpace(os.Getenv("PORT"))
	if port == "" {
		port = "8080"
	}

	dbURL := strings.TrimSpace(os.Getenv("DATABASE_URL"))
	if dbURL == "" {
		return nil, fmt.Errorf("DATABASE_URL environment variable is required")
	}

	supabaseURL := strings.TrimRight(strings.TrimSpace(os.Getenv("SUPABASE_URL")), "/")
	jwtSecret := strings.TrimSpace(os.Getenv("SUPABASE_JWT_SECRET"))
	jwksURL := strings.TrimSpace(os.Getenv("SUPABASE_JWKS_URL"))
	if jwksURL == "" && supabaseURL != "" {
		jwksURL = supabaseURL + "/auth/v1/.well-known/jwks.json"
	}

	if jwtSecret == "" && jwksURL == "" {
		return nil, fmt.Errorf("at least one of SUPABASE_JWT_SECRET or SUPABASE_URL/SUPABASE_JWKS_URL is required")
	}

	originsRaw := strings.TrimSpace(os.Getenv("ALLOWED_ORIGINS"))
	if originsRaw == "" {
		originsRaw = "http://localhost:5173"
	}
	var allowedOrigins []string
	for _, o := range strings.Split(originsRaw, ",") {
		trimmed := strings.TrimRight(strings.TrimSpace(o), "/")
		if trimmed != "" {
			allowedOrigins = append(allowedOrigins, trimmed)
		}
	}

	timeout := 15 * time.Second
	if rawTimeout := strings.TrimSpace(os.Getenv("REQUEST_TIMEOUT")); rawTimeout != "" {
		parsed, err := time.ParseDuration(rawTimeout)
		if err != nil || parsed <= 0 {
			return nil, fmt.Errorf("invalid REQUEST_TIMEOUT %q: %w", rawTimeout, err)
		}
		timeout = parsed
	}

	return &Config{
		Port:              port,
		DatabaseURL:       dbURL,
		SupabaseURL:       supabaseURL,
		SupabaseJWTSecret: jwtSecret,
		SupabaseJWKSURL:   jwksURL,
		AllowedOrigins:    allowedOrigins,
		RequestTimeout:    timeout,
	}, nil
}
