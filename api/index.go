package handler

import (
	"context"
	"log"
	"net/http"
	"sync"
	"time"

	"ra-finance-backend/pkg/server"
)

var (
	initMu     sync.Mutex
	appHandler http.Handler
)

func getOrInitHandler() (http.Handler, error) {
	initMu.Lock()
	defer initMu.Unlock()

	if appHandler != nil {
		return appHandler, nil
	}

	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()

	h, _, _, err := server.New(ctx, server.Options{
		MaxConns: 6,
		MinConns: 0,
	})
	if err != nil {
		log.Printf("vercel serverless init error: %v", err)
		return nil, err
	}

	appHandler = h
	return appHandler, nil
}

// Handler is the Vercel Go Serverless Function entrypoint for /api/* requests.
func Handler(w http.ResponseWriter, r *http.Request) {
	h, err := getOrInitHandler()
	if err != nil {
		w.Header().Set("Content-Type", "application/json")
		w.WriteHeader(http.StatusInternalServerError)
		_, _ = w.Write([]byte(`{"error":"Layanan sedang menyiapkan koneksi. Silakan coba sesaat lagi."}`))
		return
	}
	h.ServeHTTP(w, r)
}
