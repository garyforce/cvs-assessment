package main

import (
	"database/sql"
	"encoding/json"
	"fmt"
	"log"
	"net/http"
	"os"
	"strconv"

	"github.com/gorilla/mux"
	_ "github.com/lib/pq"
)

type Patient struct {
	ID        int    `json:"id"`
	Name      string `json:"name"`
	Email     string `json:"email"`
	CreatedAt string `json:"created_at"`
}

type Physician struct {
	ID        int    `json:"id"`
	Name      string `json:"name"`
	Email     string `json:"email"`
	Location  string `json:"location"`
	CreatedAt string `json:"created_at"`
}

type Drug struct {
	ID          int    `json:"id"`
	Name        string `json:"name"`
	Description string `json:"description"`
	CreatedAt   string `json:"created_at"`
}

type Prescription struct {
	ID          int    `json:"id"`
	PatientID   int    `json:"patient_id"`
	PhysicianID int    `json:"physician_id"`
	DrugID      int    `json:"drug_id"`
	Quantity    int    `json:"quantity"`
	Sig         string `json:"sig"`
	CreatedAt   string `json:"created_at"`
}

type PrescriptionRequest struct {
	PatientID   int    `json:"patient_id"`
	PhysicianID int    `json:"physician_id"`
	DrugID      int    `json:"drug_id"`
	Quantity    int    `json:"quantity"`
	Sig         string `json:"sig"`
}

type TopDrug struct {
	DrugID   int    `json:"drug_id"`
	DrugName string `json:"drug_name"`
	Count    int    `json:"count"`
}

type ErrorResponse struct {
	Error string `json:"error"`
}

type SuccessResponse struct {
	Message string `json:"message"`
	Data    interface{} `json:"data,omitempty"`
}

var db *sql.DB

func main() {
	// Database connection
	var err error
	dbHost := getEnv("DB_HOST", "localhost")
	dbPort := getEnv("DB_PORT", "5432")
	dbUser := getEnv("DB_USER", "postgres")
	dbPassword := getEnv("DB_PASSWORD", "password")
	dbName := getEnv("DB_NAME", "healthcare")

	connStr := fmt.Sprintf("host=%s port=%s user=%s password=%s dbname=%s sslmode=disable",
		dbHost, dbPort, dbUser, dbPassword, dbName)

	db, err = sql.Open("postgres", connStr)
	if err != nil {
		log.Fatal("Failed to connect to database:", err)
	}
	defer db.Close()

	if err = db.Ping(); err != nil {
		log.Fatal("Failed to ping database:", err)
	}

	// Create tables
	createTables()

	// Seed data
	seedData()

	// Setup routes
	r := mux.NewRouter()

	// CORS middleware
	r.Use(corsMiddleware)

	// API routes
	api := r.PathPrefix("/api").Subrouter()
	api.HandleFunc("/prescriptions", createPrescription).Methods("POST")
	api.HandleFunc("/analytics/top-drugs", getTopDrugs).Methods("GET")

	// Health check
	r.HandleFunc("/health", healthCheck).Methods("GET")

	port := getEnv("PORT", "8080")
	log.Printf("Server starting on port %s", port)
	log.Fatal(http.ListenAndServe(":"+port, r))
}

func getEnv(key, defaultValue string) string {
	if value := os.Getenv(key); value != "" {
		return value
	}
	return defaultValue
}

func corsMiddleware(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Access-Control-Allow-Origin", "*")
		w.Header().Set("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS")
		w.Header().Set("Access-Control-Allow-Headers", "Content-Type, X-Role")

		if r.Method == "OPTIONS" {
			w.WriteHeader(http.StatusOK)
			return
		}

		next.ServeHTTP(w, r)
	})
}

func createTables() {
	queries := []string{
		`CREATE TABLE IF NOT EXISTS patients (
			id SERIAL PRIMARY KEY,
			name VARCHAR(255) NOT NULL,
			email VARCHAR(255) UNIQUE NOT NULL,
			created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
		)`,
		`CREATE TABLE IF NOT EXISTS physicians (
			id SERIAL PRIMARY KEY,
			name VARCHAR(255) NOT NULL,
			email VARCHAR(255) UNIQUE NOT NULL,
			location VARCHAR(255) NOT NULL,
			created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
		)`,
		`CREATE TABLE IF NOT EXISTS drugs (
			id SERIAL PRIMARY KEY,
			name VARCHAR(255) NOT NULL,
			description TEXT,
			created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
		)`,
		`CREATE TABLE IF NOT EXISTS prescriptions (
			id SERIAL PRIMARY KEY,
			patient_id INTEGER REFERENCES patients(id),
			physician_id INTEGER REFERENCES physicians(id),
			drug_id INTEGER REFERENCES drugs(id),
			quantity INTEGER NOT NULL,
			sig TEXT NOT NULL,
			created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
		)`,
		`CREATE INDEX IF NOT EXISTS idx_prescriptions_patient_id ON prescriptions(patient_id)`,
		`CREATE INDEX IF NOT EXISTS idx_prescriptions_physician_id ON prescriptions(physician_id)`,
		`CREATE INDEX IF NOT EXISTS idx_prescriptions_drug_id ON prescriptions(drug_id)`,
		`CREATE INDEX IF NOT EXISTS idx_prescriptions_created_at ON prescriptions(created_at)`,
	}

	for _, query := range queries {
		if _, err := db.Exec(query); err != nil {
			log.Fatal("Failed to create table:", err)
		}
	}
}

func seedData() {
	// Check if data already exists
	var count int
	db.QueryRow("SELECT COUNT(*) FROM patients").Scan(&count)
	if count > 0 {
		return
	}

	// Insert sample data
	patients := []string{
		"('John Doe', 'john.doe@email.com')",
		"('Jane Smith', 'jane.smith@email.com')",
		"('Bob Johnson', 'bob.johnson@email.com')",
		"('Alice Brown', 'alice.brown@email.com')",
	}

	physicians := []string{
		"('Dr. Sarah Wilson', 'sarah.wilson@hospital.com', 'Main Hospital')",
		"('Dr. Michael Chen', 'michael.chen@clinic.com', 'Downtown Clinic')",
		"('Dr. Emily Davis', 'emily.davis@hospital.com', 'Main Hospital')",
	}

	drugs := []string{
		"('Aspirin', 'Pain reliever and anti-inflammatory')",
		"('Ibuprofen', 'NSAID for pain and inflammation')",
		"('Acetaminophen', 'Pain reliever and fever reducer')",
		"('Amoxicillin', 'Antibiotic for bacterial infections')",
		"('Lisinopril', 'ACE inhibitor for blood pressure')",
		"('Metformin', 'Diabetes medication')",
	}

	// Insert patients
	for _, patient := range patients {
		query := fmt.Sprintf("INSERT INTO patients (name, email) VALUES %s", patient)
		db.Exec(query)
	}

	// Insert physicians
	for _, physician := range physicians {
		query := fmt.Sprintf("INSERT INTO physicians (name, email, location) VALUES %s", physician)
		db.Exec(query)
	}

	// Insert drugs
	for _, drug := range drugs {
		query := fmt.Sprintf("INSERT INTO drugs (name, description) VALUES %s", drug)
		db.Exec(query)
	}

	// Insert sample prescriptions
	prescriptions := []string{
		"(1, 1, 1, 30, 'Take 1 tablet twice daily with food')",
		"(2, 1, 2, 20, 'Take 1 tablet every 6 hours as needed for pain')",
		"(3, 2, 3, 15, 'Take 2 tablets every 4 hours for fever')",
		"(1, 2, 4, 10, 'Take 1 capsule twice daily for 7 days')",
		"(4, 3, 5, 30, 'Take 1 tablet daily in the morning')",
		"(2, 3, 6, 60, 'Take 1 tablet twice daily with meals')",
		"(3, 1, 1, 20, 'Take 1 tablet daily for heart health')",
		"(4, 2, 2, 25, 'Take 1 tablet every 8 hours for inflammation')",
	}

	for _, prescription := range prescriptions {
		query := fmt.Sprintf("INSERT INTO prescriptions (patient_id, physician_id, drug_id, quantity, sig) VALUES %s", prescription)
		db.Exec(query)
	}
}

func healthCheck(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(SuccessResponse{Message: "Health check passed"})
}

func createPrescription(w http.ResponseWriter, r *http.Request) {
	role := r.Header.Get("X-Role")
	if role == "" {
		http.Error(w, "Missing X-Role header", http.StatusBadRequest)
		return
	}

	if role == "patient" {
		http.Error(w, "Patients cannot create prescriptions", http.StatusForbidden)
		return
	}

	var req PrescriptionRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, "Invalid JSON", http.StatusBadRequest)
		return
	}

	// Validate required fields
	if req.PatientID == 0 || req.PhysicianID == 0 || req.DrugID == 0 || req.Quantity == 0 || req.Sig == "" {
		http.Error(w, "Missing required fields", http.StatusBadRequest)
		return
	}

	// Check if patient exists
	var patientExists bool
	err := db.QueryRow("SELECT EXISTS(SELECT 1 FROM patients WHERE id = $1)", req.PatientID).Scan(&patientExists)
	if err != nil || !patientExists {
		http.Error(w, "Patient not found", http.StatusBadRequest)
		return
	}

	// Check if physician exists
	var physicianExists bool
	err = db.QueryRow("SELECT EXISTS(SELECT 1 FROM physicians WHERE id = $1)", req.PhysicianID).Scan(&physicianExists)
	if err != nil || !physicianExists {
		http.Error(w, "Physician not found", http.StatusBadRequest)
		return
	}

	// Check if drug exists
	var drugExists bool
	err = db.QueryRow("SELECT EXISTS(SELECT 1 FROM drugs WHERE id = $1)", req.DrugID).Scan(&drugExists)
	if err != nil || !drugExists {
		http.Error(w, "Drug not found", http.StatusBadRequest)
		return
	}

	// For physicians, check if they can prescribe to this patient
	if role == "physician" {
		// In a real system, you'd check if the physician is assigned to this patient
		// For this demo, we'll allow any physician to prescribe to any patient
	}

	// Insert prescription
	var prescriptionID int
	err = db.QueryRow(`
		INSERT INTO prescriptions (patient_id, physician_id, drug_id, quantity, sig)
		VALUES ($1, $2, $3, $4, $5)
		RETURNING id
	`, req.PatientID, req.PhysicianID, req.DrugID, req.Quantity, req.Sig).Scan(&prescriptionID)

	if err != nil {
		http.Error(w, "Failed to create prescription", http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusCreated)
	json.NewEncoder(w).Encode(SuccessResponse{
		Message: "Prescription created successfully",
		Data:    map[string]int{"prescription_id": prescriptionID},
	})
}

func getTopDrugs(w http.ResponseWriter, r *http.Request) {
	role := r.Header.Get("X-Role")
	if role == "" {
		http.Error(w, "Missing X-Role header", http.StatusBadRequest)
		return
	}

	// Parse query parameters
	from := r.URL.Query().Get("from")
	to := r.URL.Query().Get("to")
	limitStr := r.URL.Query().Get("limit")

	limit := 10
	if limitStr != "" {
		var err error
		limit, err = strconv.Atoi(limitStr)
		if err != nil || limit <= 0 {
			http.Error(w, "Invalid limit parameter", http.StatusBadRequest)
			return
		}
	}

	// Build query based on role
	var query string
	var args []interface{}

	if role == "patient" {
		// Patients can only see their own prescriptions
		patientID := r.URL.Query().Get("patient_id")
		if patientID == "" {
			http.Error(w, "Patient ID required for patient role", http.StatusBadRequest)
			return
		}

		query = `
			SELECT p.drug_id, d.name, COUNT(*) as count
			FROM prescriptions p
			JOIN drugs d ON p.drug_id = d.id
			WHERE p.patient_id = $1
		`
		args = append(args, patientID)

		if from != "" {
			query += " AND p.created_at >= $" + strconv.Itoa(len(args)+1)
			args = append(args, from)
		}
		if to != "" {
			query += " AND p.created_at <= $" + strconv.Itoa(len(args)+1)
			args = append(args, to)
		}

		query += " GROUP BY p.drug_id, d.name ORDER BY count DESC LIMIT $" + strconv.Itoa(len(args)+1)
		args = append(args, limit)

	} else if role == "physician" {
		// Physicians can only see prescriptions they authored
		physicianID := r.URL.Query().Get("physician_id")
		if physicianID == "" {
			http.Error(w, "Physician ID required for physician role", http.StatusBadRequest)
			return
		}

		query = `
			SELECT p.drug_id, d.name, COUNT(*) as count
			FROM prescriptions p
			JOIN drugs d ON p.drug_id = d.id
			WHERE p.physician_id = $1
		`
		args = append(args, physicianID)

		if from != "" {
			query += " AND p.created_at >= $" + strconv.Itoa(len(args)+1)
			args = append(args, from)
		}
		if to != "" {
			query += " AND p.created_at <= $" + strconv.Itoa(len(args)+1)
			args = append(args, to)
		}

		query += " GROUP BY p.drug_id, d.name ORDER BY count DESC LIMIT $" + strconv.Itoa(len(args)+1)
		args = append(args, limit)

	} else if role == "admin" {
		// Admin can see all prescriptions
		query = `
			SELECT p.drug_id, d.name, COUNT(*) as count
			FROM prescriptions p
			JOIN drugs d ON p.drug_id = d.id
		`

		if from != "" {
			query += " WHERE p.created_at >= $" + strconv.Itoa(len(args)+1)
			args = append(args, from)
		}
		if to != "" {
			if from != "" {
				query += " AND p.created_at <= $" + strconv.Itoa(len(args)+1)
			} else {
				query += " WHERE p.created_at <= $" + strconv.Itoa(len(args)+1)
			}
			args = append(args, to)
		}

		query += " GROUP BY p.drug_id, d.name ORDER BY count DESC LIMIT $" + strconv.Itoa(len(args)+1)
		args = append(args, limit)

	} else {
		http.Error(w, "Invalid role", http.StatusBadRequest)
		return
	}

	rows, err := db.Query(query, args...)
	if err != nil {
		http.Error(w, "Database query failed", http.StatusInternalServerError)
		return
	}
	defer rows.Close()

	var topDrugs []TopDrug
	for rows.Next() {
		var drug TopDrug
		err := rows.Scan(&drug.DrugID, &drug.DrugName, &drug.Count)
		if err != nil {
			http.Error(w, "Failed to scan results", http.StatusInternalServerError)
			return
		}
		topDrugs = append(topDrugs, drug)
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(SuccessResponse{
		Message: "Top drugs retrieved successfully",
		Data:    topDrugs,
	})
}