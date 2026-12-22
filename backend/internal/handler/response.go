package handler

import (
	"encoding/json"
	"errors"
	"io"
	"log/slog"
	"net/http"

	chiMiddleware "github.com/go-chi/chi/v5/middleware"

	"ra-finance-backend/internal/repository"
)

type apiSuccess struct {
	Data interface{} `json:"data"`
	Meta interface{} `json:"meta,omitempty"`
}

type apiError struct {
	Error string `json:"error"`
}

func writeJSON(w http.ResponseWriter, status int, data interface{}) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(apiSuccess{Data: data})
}

func writeJSONWithMeta(w http.ResponseWriter, status int, data interface{}, meta interface{}) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(apiSuccess{Data: data, Meta: meta})
}

func writeError(w http.ResponseWriter, status int, message string) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(apiError{Error: message})
}

func decodeJSON(w http.ResponseWriter, r *http.Request, dst interface{}) error {
	r.Body = http.MaxBytesReader(w, r.Body, 1<<20) // 1 MB max body
	defer r.Body.Close()

	dec := json.NewDecoder(r.Body)
	if err := dec.Decode(dst); err != nil {
		if errors.Is(err, io.EOF) {
			return repository.NewValidationError("Request body tidak boleh kosong.")
		}
		return repository.NewValidationError("Format JSON tidak valid.")
	}
	return nil
}

func handleServiceError(w http.ResponseWriter, r *http.Request, err error) {
	var valErr *repository.ValidationError
	switch {
	case errors.As(err, &valErr):
		writeError(w, http.StatusUnprocessableEntity, valErr.Message)
	case errors.Is(err, repository.ErrNotFound):
		writeError(w, http.StatusNotFound, "Data tidak ditemukan.")
	case errors.Is(err, repository.ErrMinimumAccountRequired):
		writeError(w, http.StatusUnprocessableEntity, err.Error())
	case errors.Is(err, repository.ErrDuplicateBudget):
		writeError(w, http.StatusConflict, err.Error())
	case errors.Is(err, repository.ErrCategoryInUse):
		writeError(w, http.StatusConflict, err.Error())
	default:
		reqID := ""
		method := ""
		path := ""
		if r != nil {
			reqID = chiMiddleware.GetReqID(r.Context())
			method = r.Method
			if r.URL != nil {
				path = r.URL.Path
			}
			slog.ErrorContext(
				r.Context(),
				"internal server error",
				"request_id", reqID,
				"method", method,
				"path", path,
				"error", err,
			)
		} else {
			slog.Error("internal server error", "error", err)
		}
		writeError(w, http.StatusInternalServerError, "Terjadi kesalahan pada server.")
	}
}
