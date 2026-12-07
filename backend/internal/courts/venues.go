package courts

import (
	"database/sql"
	"net/http"

	"github.com/qqwozz/Areniq/backend/internal/httpapi"
)

type venue struct {
	ID          string     `json:"id"`
	Name        string     `json:"name"`
	Address     string     `json:"address"`
	District    string     `json:"district"`
	Sport       string     `json:"sport"`
	Coordinates [2]float64 `json:"coordinates"`
}

func listVenues(db *sql.DB) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		city := r.URL.Query().Get("city")
		if !ValidID(city) {
			httpapi.Error(w, http.StatusBadRequest, "invalid_city")
			return
		}

		ctx, cancel := httpapi.DBContext(r)
		defer cancel()
		rows, err := db.QueryContext(ctx, `
			SELECT courts.id, courts.name, courts.address, locations.district, locations.sport,
				locations.latitude, locations.longitude
			FROM court_locations AS locations
			JOIN courts ON courts.id = locations.court_id
			WHERE locations.city = $1
			ORDER BY courts.name, courts.id
		`, city)
		if err != nil {
			httpapi.DatabaseError(w, err)
			return
		}
		defer rows.Close()

		venues := make([]venue, 0)
		for rows.Next() {
			var item venue
			err := rows.Scan(&item.ID, &item.Name, &item.Address, &item.District, &item.Sport,
				&item.Coordinates[0], &item.Coordinates[1])
			if err != nil {
				httpapi.DatabaseError(w, err)
				return
			}
			venues = append(venues, item)
		}
		if err := rows.Err(); err != nil {
			httpapi.DatabaseError(w, err)
			return
		}
		httpapi.JSON(w, http.StatusOK, venues)
	}
}
