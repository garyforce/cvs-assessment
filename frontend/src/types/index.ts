// User types
export interface User {
  id: string
  name: string
  email: string
  role: 'admin' | 'physician' | 'patient'
}

// Auth context types
export interface AuthContextType {
  user: User | null
  login: (user: User) => void
  logout: () => void
  loading: boolean
}

// Prescription types
export interface Prescription {
  id?: number
  patient_id: number
  physician_id: number
  drug_id: number
  dosage: string
  instructions: string
  created_at?: string
}

export interface PrescriptionFormData {
  patient_id: string
  physician_id: string
  drug_id: string
  dosage: string
  instructions: string
}

// Drug types
export interface Drug {
  id: number
  name: string
  prescription_count: number
}

// Backend response types
export interface TopDrug {
  drug_id: number
  drug_name: string
  count: number
}

// API response types
export interface ApiResponse<T> {
  data?: T
  error?: string
  message?: string
}

export interface TopDrugsResponse {
  message: string
  data: TopDrug[]
}

// Form state types
export interface LoginFormData {
  role: 'admin' | 'physician' | 'patient'
  id: string
}

export interface FilterFormData {
  start_date: string
  end_date: string
  limit: number
}
