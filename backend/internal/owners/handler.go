package owners

import (
	"database/sql"
	"net/http"
	"time"

	"github.com/qqwozz/Areniq/backend/internal/courts"
	"github.com/qqwozz/Areniq/backend/internal/httpapi"
)

type assignment struct {
	CourtID string `json:"courtId"`
	UserID  int64  `json:"userId"`
}

func Register(mux *http.ServeMux, db *sql.DB) {
	mux.HandleFunc("POST /api/court-owners", func(w http.ResponseWriter, r *http.Request) {
		var input assignment
		if !httpapi.Decode(w, r, &input) {
			return
		}
		if !courts.ValidID(input.CourtID) || input.UserID <= 0 {
			httpapi.Error(w, http.StatusBadRequest, "invalid_owner_assignment")
			return
		}

		ctx, cancel := httpapi.DBContext(r)
		defer cancel()
		result := struct {
			assignment
			CreatedAt time.Time `json:"createdAt"`
		}{assignment: input}
		err := db.QueryRowContext(ctx, `
			WITH assignment AS (
				INSERT INTO court_owners (court_id, user_id)
				VALUES ($1, $2)
				RETURNING user_id, created_at
			), promote_owner AS (
				UPDATE users
				SET role = 'court_owner'
				FROM assignment
				WHERE users.id = assignment.user_id AND users.role = 'user'
			)
			SELECT created_at FROM assignment
		`, input.CourtID, input.UserID).Scan(&result.CreatedAt)
		switch {
		case httpapi.IsConstraint(err, "23503", "court_owners_court_id_fkey"):
			httpapi.Error(w, http.StatusNotFound, "court_not_found")
		case httpapi.IsConstraint(err, "23503", "court_owners_user_id_fkey"):
			httpapi.Error(w, http.StatusNotFound, "user_not_found")
		case httpapi.IsConstraint(err, "23505", "court_owners_pkey"):
			httpapi.Error(w, http.StatusConflict, "court_already_has_owner")
		case err != nil:
			httpapi.DatabaseError(w, err)
		default:
			result.CreatedAt = result.CreatedAt.UTC()
			httpapi.JSON(w, http.StatusCreated, result)
		}
	})
}
