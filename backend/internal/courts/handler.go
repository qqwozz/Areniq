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
	mux.HandleFunc("GET /api/venues", listVenues(db))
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
