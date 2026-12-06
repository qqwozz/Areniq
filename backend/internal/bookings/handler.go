package bookings

import (
	"database/sql"
	"encoding/json"
	"errors"
	"net/http"
	"time"

	"github.com/qqwozz/Areniq/backend/internal/courts"
	"github.com/qqwozz/Areniq/backend/internal/httpapi"
)

type slot struct {
	CourtID  string    `json:"courtId"`
	StartsAt time.Time `json:"startsAt"`
	EndsAt   time.Time `json:"endsAt"`
}

type busySlot struct {
	ID int64 `json:"id"`
	slot
}

type createRequest struct {
	UserID int64 `json:"userId"`
	slot
}

type booking struct {
	ID int64 `json:"id"`
	createRequest
	PriceKopecks int       `json:"priceKopecks"`
	Status       string    `json:"status"`
	CreatedAt    time.Time `json:"createdAt"`
}

type api struct {
	db *sql.DB
}

func Register(mux *http.ServeMux, db *sql.DB) {
	bookings := api{db: db}
	mux.HandleFunc("POST /api/bookings", bookings.create)
	mux.HandleFunc("GET /api/bookings", bookings.list)
}

func (api api) create(w http.ResponseWriter, r *http.Request) {
	var input createRequest
	if !httpapi.Decode(w, r, &input) {
		return
	}
	input.StartsAt = input.StartsAt.UTC()
	input.EndsAt = input.EndsAt.UTC()
	if !courts.ValidID(input.CourtID) || input.UserID <= 0 {
		httpapi.Error(w, http.StatusBadRequest, "invalid_booking_reference")
		return
	}
	if !input.StartsAt.After(time.Now()) || !validInterval(input.StartsAt, input.EndsAt) {
		httpapi.Error(w, http.StatusBadRequest, "invalid_booking_interval")
		return
	}

	ctx, cancel := httpapi.DBContext(r)
	defer cancel()
	tx, err := api.db.BeginTx(ctx, nil)
	if err != nil {
		httpapi.DatabaseError(w, err)
		return
	}
	defer tx.Rollback()

	result := booking{createRequest: input}
	var zone string
	var duration int
	var rawHours []byte
	err = tx.QueryRowContext(ctx, `
		SELECT timezone, opening_hours, slot_duration_minutes, price_per_slot_kopecks
		FROM courts
		WHERE id = $1
		FOR SHARE
	`, input.CourtID).Scan(&zone, &rawHours, &duration, &result.PriceKopecks)
	if errors.Is(err, sql.ErrNoRows) {
		httpapi.Error(w, http.StatusNotFound, "court_not_found")
		return
	}
	if err != nil {
		httpapi.DatabaseError(w, err)
		return
	}
	var hours courts.OpeningHours
	if err := json.Unmarshal(rawHours, &hours); err != nil {
		httpapi.DatabaseError(w, err)
		return
	}
	valid, err := hours.ContainsSlot(zone, duration, input.StartsAt, input.EndsAt)
	if err != nil {
		httpapi.DatabaseError(w, err)
		return
	}
	if !valid {
		httpapi.Error(w, http.StatusBadRequest, "outside_court_slots")
		return
	}

	err = tx.QueryRowContext(ctx, `
		INSERT INTO bookings (user_id, court_id, starts_at, ends_at, price_kopecks)
		VALUES ($1, $2, $3, $4, $5)
		ON CONFLICT ON CONSTRAINT bookings_no_overlap DO NOTHING
		RETURNING id, status, created_at
	`, input.UserID, input.CourtID, input.StartsAt, input.EndsAt, result.PriceKopecks).
		Scan(&result.ID, &result.Status, &result.CreatedAt)
	switch {
	case errors.Is(err, sql.ErrNoRows):
		httpapi.Error(w, http.StatusConflict, "slot_taken")
		return
	case httpapi.IsConstraint(err, "23503", "bookings_user_fk"):
		httpapi.Error(w, http.StatusNotFound, "user_not_found")
		return
	case err != nil:
		httpapi.DatabaseError(w, err)
		return
	}
	if err := tx.Commit(); err != nil {
		httpapi.DatabaseError(w, err)
		return
	}
	result.CreatedAt = result.CreatedAt.UTC()
	httpapi.JSON(w, http.StatusCreated, result)
}

func (api api) list(w http.ResponseWriter, r *http.Request) {
	query := r.URL.Query()
	courtID := query.Get("courtId")
	if !courts.ValidID(courtID) {
		httpapi.Error(w, http.StatusBadRequest, "invalid_court_id")
		return
	}
	from, fromErr := time.Parse(time.RFC3339, query.Get("from"))
	to, toErr := time.Parse(time.RFC3339, query.Get("to"))
	from = from.UTC().Truncate(time.Microsecond)
	to = to.UTC().Truncate(time.Microsecond)
	if fromErr != nil || toErr != nil || !validInterval(from, to) {
		httpapi.Error(w, http.StatusBadRequest, "invalid_search_interval")
		return
	}

	ctx, cancel := httpapi.DBContext(r)
	defer cancel()
	rows, err := api.db.QueryContext(ctx, `
		SELECT id, starts_at, ends_at
		FROM bookings
		WHERE court_id = $1 AND status = 'confirmed'
			AND tstzrange(starts_at, ends_at, '[)') && tstzrange($2, $3, '[)')
		ORDER BY starts_at
	`, courtID, from, to)
	if err != nil {
		httpapi.DatabaseError(w, err)
		return
	}
	defer rows.Close()

	result := []busySlot{}
	for rows.Next() {
		item := busySlot{slot: slot{CourtID: courtID}}
		if err := rows.Scan(&item.ID, &item.StartsAt, &item.EndsAt); err != nil {
			httpapi.DatabaseError(w, err)
			return
		}
		item.StartsAt = item.StartsAt.UTC()
		item.EndsAt = item.EndsAt.UTC()
		result = append(result, item)
	}
	if err := rows.Err(); err != nil {
		httpapi.DatabaseError(w, err)
		return
	}
	httpapi.JSON(w, http.StatusOK, result)
}

func validInterval(start, end time.Time) bool {
	return start.Year() >= 1 && end.Year() <= 9999 && start.Before(end)
}
