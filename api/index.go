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
	once       sync.Once
	appHandler http.Handler
	initErr    error
)

func initHandler() {
	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()

	h, _, _, err := server.New(ctx, server.Options{
		MaxConns: 3,
		MinConns: 0,
	})
	if err != nil {
		initErr = err
		log.Printf("vercel serverless init error: %v", err)
		return
	}
	appHandler = h
}

// Handler is the Vercel Go Serverless Function entrypoint for /api/* requests.
func Handler(w http.ResponseWriter, r *http.Request) {
	once.Do(initHandler)
	if initErr != nil {
		http.Error(w, "service initialization failed", http.StatusInternalServerError)
		return
	}
	appHandler.ServeHTTP(w, r)
}
