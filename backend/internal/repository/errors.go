package repository

import (
	"context"
	"errors"
	"time"
)

const defaultQueryTimeout = 5 * time.Second

func withQueryTimeout(ctx context.Context) (context.Context, context.CancelFunc) {
	return context.WithTimeout(ctx, defaultQueryTimeout)
}

var (
	ErrNotFound               = errors.New("resource not found")
	ErrMinimumAccountRequired = errors.New("minimal harus ada satu dompet")
	ErrDuplicateBudget        = errors.New("kategori ini sudah memiliki anggaran")
	ErrCategoryInUse          = errors.New("kategori tidak bisa dihapus karena sedang digunakan dalam transaksi atau anggaran")
)

type ValidationError struct {
	Message string
}

func (e *ValidationError) Error() string {
	return e.Message
}

func NewValidationError(msg string) error {
	return &ValidationError{Message: msg}
}
