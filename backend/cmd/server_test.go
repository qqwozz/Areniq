package main

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

func TestCreateUserRejectsRoleInRequest(t *testing.T) {
	for _, role := range []string{"user", "court_owner", "app_admin"} {
		t.Run(role, func(t *testing.T) {
			response := httptest.NewRecorder()
			request := httptest.NewRequest(http.MethodPost, "/api/users",
				strings.NewReader(`{"name":"Anna","nick":"anna","role":"`+role+`"}`))
			request.Header.Set("Content-Type", "application/json")
			newHandler(nil).ServeHTTP(response, request)

			if response.Code != http.StatusBadRequest {
				t.Fatalf("status = %d, want %d", response.Code, http.StatusBadRequest)
			}
			var body map[string]string
			if err := json.NewDecoder(response.Body).Decode(&body); err != nil {
				t.Fatalf("decode response: %v", err)
			}
			if body["error"] != "invalid_body" {
				t.Errorf("error = %q, want invalid_body", body["error"])
			}
		})
	}
}

func TestHealthEndpoint(t *testing.T) {
	response := httptest.NewRecorder()
	newHandler(nil).ServeHTTP(response, httptest.NewRequest(http.MethodGet, "/api/health", nil))

	if response.Code != http.StatusOK {
		t.Fatalf("status = %d, want %d", response.Code, http.StatusOK)
	}
	if got := response.Header().Get("Content-Type"); got != "application/json" {
		t.Fatalf("Content-Type = %q, want application/json", got)
	}

	var body healthResponse
	if err := json.NewDecoder(response.Body).Decode(&body); err != nil {
		t.Fatalf("decode response: %v", err)
	}
	if body.Status != "ok" {
		t.Fatalf("status body = %q, want ok", body.Status)
	}
}
