package handler

import (
	"encoding/json"
	"errors"
	"io"
	"net/http"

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

func handleServiceError(w http.ResponseWriter, err error) {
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
		writeError(w, http.StatusInternalServerError, "Terjadi kesalahan pada server.")
	}
}
