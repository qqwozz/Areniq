package users

import (
	"database/sql"
	"net/http"
	"strings"
	"unicode/utf8"

	"github.com/qqwozz/Areniq/backend/internal/httpapi"
)

type profile struct {
	Name         string `json:"name"`
	Nick         string `json:"nick"`
	PrimarySport string `json:"primarySport,omitempty"`
}

func Register(mux *http.ServeMux, db *sql.DB) {
	mux.HandleFunc("POST /api/users", func(w http.ResponseWriter, r *http.Request) {
		var input profile
		if !httpapi.Decode(w, r, &input) {
			return
		}
		input.Name = strings.TrimSpace(input.Name)
		input.Nick = strings.TrimSpace(input.Nick)
		input.PrimarySport = strings.TrimSpace(input.PrimarySport)
		if input.Name == "" || input.Nick == "" ||
			utf8.RuneCountInString(input.Name) > 120 || utf8.RuneCountInString(input.Nick) > 40 ||
			utf8.RuneCountInString(input.PrimarySport) > 64 ||
			strings.ContainsRune(input.Name+input.Nick+input.PrimarySport, 0) {
			httpapi.Error(w, http.StatusBadRequest, "invalid_profile")
			return
		}

		ctx, cancel := httpapi.DBContext(r)
		defer cancel()
		result := struct {
			ID   int64  `json:"id"`
			Role string `json:"role"`
			profile
		}{profile: input}
		err := db.QueryRowContext(ctx, `
			INSERT INTO users (name, nick, primary_sport)
			VALUES ($1, $2, NULLIF($3, ''))
			RETURNING id, role
		`, input.Name, input.Nick, input.PrimarySport).Scan(&result.ID, &result.Role)
		if httpapi.IsConstraint(err, "23505", "users_nick_unique") {
			httpapi.Error(w, http.StatusConflict, "nick_taken")
			return
		}
		if err != nil {
			httpapi.DatabaseError(w, err)
			return
		}
		httpapi.JSON(w, http.StatusCreated, result)
	})
}
