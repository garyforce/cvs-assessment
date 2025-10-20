package main

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"
)

// Test server setup
func setupTestServer() *httptest.Server {
	// Create a test router
	r := mux.NewRouter()
	api := r.PathPrefix("/api").Subrouter()
	
	// Add routes
	api.HandleFunc("/prescriptions", createPrescription).Methods("POST")
	api.HandleFunc("/analytics/top-drugs", getTopDrugs).Methods("GET")
	
	// Add CORS middleware
	handler := corsMiddleware(api)
	
	return httptest.NewServer(handler)
}

// Test role-based access for analytics endpoint
func TestAnalyticsRoleBasedAccess(t *testing.T) {
	server := setupTestServer()
	defer server.Close()

	tests := []struct {
		name           string
		role           string
		patientID      string
		physicianID    string
		expectedStatus int
		shouldHaveData bool
	}{
		{
			name:           "Admin role should work without patient/physician ID",
			role:           "admin",
			expectedStatus: 200,
			shouldHaveData: true,
		},
		{
			name:           "Physician role should require physician_id",
			role:           "physician",
			expectedStatus: 400, // Missing physician_id
			shouldHaveData: false,
		},
		{
			name:           "Physician role should work with physician_id",
			role:           "physician",
			physicianID:    "1",
			expectedStatus: 200,
			shouldHaveData: true,
		},
		{
			name:           "Patient role should require patient_id",
			role:           "patient",
			expectedStatus: 400, // Missing patient_id
			shouldHaveData: false,
		},
		{
			name:           "Patient role should work with patient_id",
			role:           "patient",
			patientID:      "1",
			expectedStatus: 200,
			shouldHaveData: true,
		},
		{
			name:           "Invalid role should be rejected",
			role:           "invalid",
			expectedStatus: 400,
			shouldHaveData: false,
		},
		{
			name:           "Missing role should be rejected",
			role:           "",
			expectedStatus: 400,
			shouldHaveData: false,
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			// Build URL with query parameters
			url := server.URL + "/api/analytics/top-drugs"
			if tt.patientID != "" {
				url += "?patient_id=" + tt.patientID
			}
			if tt.physicianID != "" {
				if tt.patientID != "" {
					url += "&physician_id=" + tt.physicianID
				} else {
					url += "?physician_id=" + tt.physicianID
				}
			}

			// Create request
			req, err := http.NewRequest("GET", url, nil)
			if err != nil {
				t.Fatalf("Failed to create request: %v", err)
			}

			// Add role header
			if tt.role != "" {
				req.Header.Set("X-Role", tt.role)
			}

			// Make request
			client := &http.Client{}
			resp, err := client.Do(req)
			if err != nil {
				t.Fatalf("Failed to make request: %v", err)
			}
			defer resp.Body.Close()

			// Check status code
			if resp.StatusCode != tt.expectedStatus {
				t.Errorf("Expected status %d, got %d", tt.expectedStatus, resp.StatusCode)
			}

			// If we expect data, check response structure
			if tt.shouldHaveData && resp.StatusCode == 200 {
				var response map[string]interface{}
				if err := json.NewDecoder(resp.Body).Decode(&response); err != nil {
					t.Errorf("Failed to decode response: %v", err)
				}

				// Check response structure
				if _, ok := response["message"]; !ok {
					t.Error("Response missing 'message' field")
				}
				if _, ok := response["data"]; !ok {
					t.Error("Response missing 'data' field")
				}
			}
		})
	}
}

// Test role-based access for prescription creation
func TestPrescriptionRoleBasedAccess(t *testing.T) {
	server := setupTestServer()
	defer server.Close()

	tests := []struct {
		name           string
		role           string
		expectedStatus int
	}{
		{
			name:           "Admin should be able to create prescriptions",
			role:           "admin",
			expectedStatus: 201,
		},
		{
			name:           "Physician should be able to create prescriptions",
			role:           "physician",
			expectedStatus: 201,
		},
		{
			name:           "Patient should NOT be able to create prescriptions",
			role:           "patient",
			expectedStatus: 403, // Forbidden
		},
		{
			name:           "Invalid role should be rejected",
			role:           "invalid",
			expectedStatus: 400,
		},
		{
			name:           "Missing role should be rejected",
			role:           "",
			expectedStatus: 400,
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			// Create prescription data
			prescriptionData := map[string]interface{}{
				"patient_id":   1,
				"physician_id": 1,
				"drug_id":      1,
				"quantity":     1,
				"sig":          "Test prescription",
			}

			jsonData, err := json.Marshal(prescriptionData)
			if err != nil {
				t.Fatalf("Failed to marshal prescription data: %v", err)
			}

			// Create request
			req, err := http.NewRequest("POST", server.URL+"/api/prescriptions", bytes.NewBuffer(jsonData))
			if err != nil {
				t.Fatalf("Failed to create request: %v", err)
			}

			req.Header.Set("Content-Type", "application/json")
			if tt.role != "" {
				req.Header.Set("X-Role", tt.role)
			}

			// Make request
			client := &http.Client{}
			resp, err := client.Do(req)
			if err != nil {
				t.Fatalf("Failed to make request: %v", err)
			}
			defer resp.Body.Close()

			// Check status code
			if resp.StatusCode != tt.expectedStatus {
				t.Errorf("Expected status %d, got %d", tt.expectedStatus, resp.StatusCode)
			}
		})
	}
}

// Test CORS middleware
func TestCORSMiddleware(t *testing.T) {
	server := setupTestServer()
	defer server.Close()

	// Test OPTIONS request
	req, err := http.NewRequest("OPTIONS", server.URL+"/api/analytics/top-drugs", nil)
	if err != nil {
		t.Fatalf("Failed to create request: %v", err)
	}

	client := &http.Client{}
	resp, err := client.Do(req)
	if err != nil {
		t.Fatalf("Failed to make request: %v", err)
	}
	defer resp.Body.Close()

	// Check CORS headers
	expectedHeaders := map[string]string{
		"Access-Control-Allow-Origin":  "*",
		"Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
		"Access-Control-Allow-Headers": "Content-Type, X-Role",
	}

	for header, expectedValue := range expectedHeaders {
		actualValue := resp.Header.Get(header)
		if actualValue != expectedValue {
			t.Errorf("Expected header %s: %s, got: %s", header, expectedValue, actualValue)
		}
	}

	// OPTIONS request should return 200
	if resp.StatusCode != 200 {
		t.Errorf("Expected status 200 for OPTIONS request, got %d", resp.StatusCode)
	}
}

// Test authentication header requirements
func TestAuthenticationHeaders(t *testing.T) {
	server := setupTestServer()
	defer server.Close()

	tests := []struct {
		name           string
		headers        map[string]string
		expectedStatus int
	}{
		{
			name:           "Missing X-Role header should be rejected",
			headers:        map[string]string{},
			expectedStatus: 400,
		},
		{
			name: "Valid X-Role header should be accepted",
			headers: map[string]string{
				"X-Role": "admin",
			},
			expectedStatus: 200,
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			req, err := http.NewRequest("GET", server.URL+"/api/analytics/top-drugs", nil)
			if err != nil {
				t.Fatalf("Failed to create request: %v", err)
			}

			// Add headers
			for key, value := range tt.headers {
				req.Header.Set(key, value)
			}

			client := &http.Client{}
			resp, err := client.Do(req)
			if err != nil {
				t.Fatalf("Failed to make request: %v", err)
			}
			defer resp.Body.Close()

			if resp.StatusCode != tt.expectedStatus {
				t.Errorf("Expected status %d, got %d", tt.expectedStatus, resp.StatusCode)
			}
		})
	}
}