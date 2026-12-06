package main

import (
	"context"
	"database/sql"
	"log"
	"net/http"
	"os"
	"time"

	"github.com/qqwozz/Areniq/backend/internal/bookings"
	"github.com/qqwozz/Areniq/backend/internal/courts"
	"github.com/qqwozz/Areniq/backend/internal/database"
	"github.com/qqwozz/Areniq/backend/internal/httpapi"
	"github.com/qqwozz/Areniq/backend/internal/owners"
	"github.com/qqwozz/Areniq/backend/internal/users"
)

type healthResponse struct {
	Status string `json:"status"`
}

func run() {
	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}

	databaseURL := os.Getenv("DATABASE_URL")
	if databaseURL == "" {
		log.Fatal("DATABASE_URL is required")
	}

	ctx, cancel := context.WithTimeout(context.Background(), 15*time.Second)
	db, err := database.Open(ctx, databaseURL)
	cancel()
	if err != nil {
		log.Fatalf("initialize database: %v", err)
	}
	defer db.Close()

	server := &http.Server{
		Addr:              ":" + port,
		Handler:           newHandler(db),
		ReadHeaderTimeout: 5 * time.Second,
		ReadTimeout:       10 * time.Second,
		WriteTimeout:      10 * time.Second,
		IdleTimeout:       60 * time.Second,
	}
	log.Printf("API listening on :%s", port)
	if err := server.ListenAndServe(); err != nil {
		log.Fatalf("start API server: %v", err)
	}
}

func newHandler(db *sql.DB) http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("GET /api/health", func(w http.ResponseWriter, _ *http.Request) {
		httpapi.JSON(w, http.StatusOK, healthResponse{Status: "ok"})
	})
	users.Register(mux, db)
	courts.Register(mux, db)
	owners.Register(mux, db)
	bookings.Register(mux, db)
	return mux
}
