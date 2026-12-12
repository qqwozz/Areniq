package courts

import (
	"database/sql"
	"encoding/json"
	"net/http"
	"net/url"
	"strings"
	"time"
	"unicode/utf8"

	"github.com/qqwozz/Areniq/backend/internal/httpapi"
)

type court struct {
	ID                  string       `json:"id"`
	Name                string       `json:"name"`
	Address             string       `json:"address"`
	Timezone            string       `json:"timezone"`
	OpeningHours        OpeningHours `json:"openingHours"`
	SlotDurationMinutes int          `json:"slotDurationMinutes"`
	Photos              []string     `json:"photos"`
	PricePerSlotKopecks *int32       `json:"pricePerSlotKopecks"`
}

func Register(mux *http.ServeMux, db *sql.DB) {
	mux.HandleFunc("POST /api/courts", func(w http.ResponseWriter, r *http.Request) {
		var input court
		if !httpapi.Decode(w, r, &input) {
			return
		}
		input.Name = strings.TrimSpace(input.Name)
		input.Address = strings.TrimSpace(input.Address)
		if !input.valid() {
			httpapi.Error(w, http.StatusBadRequest, "invalid_court")
			return
		}
		if input.Photos == nil {
			input.Photos = []string{}
		}

		hours, err := json.Marshal(input.OpeningHours)
		if err != nil {
			httpapi.DatabaseError(w, err)
			return
		}
		photos, err := json.Marshal(input.Photos)
		if err != nil {
			httpapi.DatabaseError(w, err)
			return
		}

		ctx, cancel := httpapi.DBContext(r)
		defer cancel()
		_, err = db.ExecContext(ctx, `
			INSERT INTO courts (id, name, address, timezone, opening_hours,
				slot_duration_minutes, photos, price_per_slot_kopecks)
			VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
		`, input.ID, input.Name, input.Address, input.Timezone, string(hours),
			input.SlotDurationMinutes, string(photos), *input.PricePerSlotKopecks)
		switch {
		case httpapi.IsConstraint(err, "23505", "courts_pkey"):
			httpapi.Error(w, http.StatusConflict, "court_exists")
		case err != nil:
			httpapi.DatabaseError(w, err)
		default:
			httpapi.JSON(w, http.StatusCreated, input)
		}
	})
	mux.HandleFunc("GET /api/courts/{courtId}/slots", func(w http.ResponseWriter, r *http.Request) {
		listSlots(w, r, db)
	})
}

func (input court) valid() bool {
	if !ValidID(input.ID) || input.Name == "" || input.Address == "" ||
		utf8.RuneCountInString(input.Name) > 120 || utf8.RuneCountInString(input.Address) > 300 ||
		strings.ContainsRune(input.Name+input.Address, 0) ||
		input.Timezone == "" || input.Timezone == "Local" || strings.ContainsRune(input.Timezone, 0) ||
		input.SlotDurationMinutes < 1 || input.SlotDurationMinutes > 1440 ||
		input.PricePerSlotKopecks == nil || *input.PricePerSlotKopecks < 0 ||
		!input.OpeningHours.valid() {
		return false
	}
	if _, err := time.LoadLocation(input.Timezone); err != nil {
		return false
	}
	for _, photo := range input.Photos {
		link, err := url.Parse(photo)
		if err != nil || link.Hostname() == "" || (link.Scheme != "https" && link.Scheme != "http") {
			return false
		}
	}
	return true
}

type scheduleSlotResponse struct {
	StartsAt     time.Time `json:"startsAt"`
	EndsAt       time.Time `json:"endsAt"`
	PriceKopecks int32     `json:"priceKopecks"`
	Available    bool      `json:"available"`
}

func listSlots(w http.ResponseWriter, r *http.Request, db *sql.DB) {
	courtID := r.PathValue("courtId")
	if !ValidID(courtID) {
		httpapi.Error(w, http.StatusBadRequest, "invalid_court_id")
		return
	}

	date := r.URL.Query().Get("date")
	if _, err := time.Parse(time.DateOnly, date); err != nil {
		httpapi.Error(w, http.StatusBadRequest, "invalid_schedule_date")
		return
	}

	ctx, cancel := httpapi.DBContext(r)
	defer cancel()

	var zone string
	var rawHours []byte
	var duration int
	var price int32

	err := db.QueryRowContext(ctx, `
        SELECT timezone, opening_hours, slot_duration_minutes, price_per_slot_kopecks
        FROM courts
        WHERE id = $1
    `, courtID).Scan(&zone, &rawHours, &duration, &price)

	if err == sql.ErrNoRows {
		httpapi.Error(w, http.StatusNotFound, "court_not_found")
		return
	}
	if err != nil {
		httpapi.DatabaseError(w, err)
		return
	}

	var hours OpeningHours
	if err := json.Unmarshal(rawHours, &hours); err != nil {
		httpapi.DatabaseError(w, err)
		return
	}

	slots, err := hours.SlotsForDate(date, zone, duration)
	if err != nil {
		httpapi.DatabaseError(w, err)
		return
	}

	var bookings []Slot

	if len(slots) > 0 {
		rows, err := db.QueryContext(ctx, `
			SELECT starts_at, ends_at
			FROM bookings
			WHERE court_id = $1
			AND status = 'confirmed'
			AND tstzrange(starts_at, ends_at, '[)') && tstzrange($2, $3, '[)')
		`, courtID, slots[0].Start, slots[len(slots)-1].End)
		if err != nil {
			httpapi.DatabaseError(w, err)
			return
		}
		defer rows.Close()

		for rows.Next() {
			var booking Slot
			if err := rows.Scan(&booking.Start, &booking.End); err != nil {
				httpapi.DatabaseError(w, err)
				return
			}
			bookings = append(bookings, booking)
		}
		if err := rows.Err(); err != nil {
			httpapi.DatabaseError(w, err)
			return
		}
	}

	responseSlots := make([]scheduleSlotResponse, 0, len(slots))
	now := time.Now()

	for _, slot := range slots {
		available := slot.Start.After(now)

		for _, booking := range bookings {
			if slot.Start.Before(booking.End) && booking.Start.Before(slot.End) {
				available = false
				break
			}
		}

		responseSlots = append(responseSlots, scheduleSlotResponse{
			StartsAt:     slot.Start.UTC(),
			EndsAt:       slot.End.UTC(),
			PriceKopecks: price,
			Available:    available,
		})
	}

	httpapi.JSON(w, http.StatusOK, struct {
		CourtID  string                 `json:"courtId"`
		Date     string                 `json:"date"`
		Timezone string                 `json:"timezone"`
		Slots    []scheduleSlotResponse `json:"slots"`
	}{
		CourtID: courtID, Date: date, Timezone: zone, Slots: responseSlots,
	})
}
