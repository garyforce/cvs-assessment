import React, { useState, useEffect } from 'react'
import { useAuth } from '../contexts/AuthContext'
import {
  FileText,
  CheckCircle,
  AlertCircle,
  Loader2,
  Calendar,
  User,
  Hash,
  Mail
} from 'lucide-react'
import { authenticatedPost } from '../utils/api'
import { PrescriptionFormData } from '../types'

const Prescriptions: React.FC = () => {
  const { user } = useAuth()
  const [formData, setFormData] = useState<PrescriptionFormData>({
    patient_id: '',
    physician_id: '',
    drug_id: '',
    dosage: '',
    instructions: ''
  })
  const [loading, setLoading] = useState<boolean>(false)
  const [message, setMessage] = useState<string>('')
  const [error, setError] = useState<string>('')

  useEffect(() => {
    if (user?.role === 'physician') {
      setFormData(prev => ({
        ...prev,
        physician_id: user.id
      }))
    }
  }, [user])

  const canCreatePrescription = (): boolean => {
    return user?.role === 'admin' || user?.role === 'physician'
  }

  const handleSubmit = async (
    e: React.FormEvent<HTMLFormElement>
  ): Promise<void> => {
    e.preventDefault()
    setLoading(true)
    setError('')
    setMessage('')

    try {
      const prescriptionData = {
        patient_id: parseInt(formData.patient_id),
        physician_id: parseInt(formData.physician_id),
        drug_id: parseInt(formData.drug_id),
        quantity: 1, // Default quantity to 1 for now
        sig: formData.instructions // Map instructions to sig field
      }

      await authenticatedPost('/prescriptions', prescriptionData, user)
      setMessage('Prescription created successfully!')
      setFormData({
        patient_id: '',
        physician_id: user?.role === 'physician' ? user.id : '',
        drug_id: '',
        dosage: '',
        instructions: ''
      })
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to create prescription')
    } finally {
      setLoading(false)
    }
  }

  const handleChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >
  ): void => {
    const { name, value } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: value
    }))
  }

  if (!canCreatePrescription()) {
    return (
      <div className="min-h-screen bg-secondary-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="card text-center py-12">
            <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <AlertCircle className="w-8 h-8 text-blue-600" />
            </div>
            <h1 className="text-2xl font-bold text-secondary-900 mb-4">
              Prescription Management
            </h1>
            <div className="alert-info max-w-md mx-auto">
              Patients cannot create prescriptions. Please contact your
              physician to create prescriptions for you.
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-secondary-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center space-x-3 mb-4">
            <div className="w-12 h-12 bg-green-600 rounded-lg flex items-center justify-center">
              <FileText className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-secondary-900">
                Create New Prescription
              </h1>
              <p className="text-secondary-600 mt-1">
                {user?.role === 'admin'
                  ? 'Create prescriptions for any patient and physician'
                  : 'Create prescriptions for your patients'}
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Form Section */}
          <div className="lg:col-span-2">
            <div className="card">
              {message && <div className="alert-success mb-6">{message}</div>}
              {error && <div className="alert-error mb-6">{error}</div>}

              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label htmlFor="patient_id" className="form-label">
                      Patient ID *
                    </label>
                    <input
                      type="number"
                      id="patient_id"
                      name="patient_id"
                      value={formData.patient_id}
                      onChange={handleChange}
                      className="form-input"
                      placeholder="Enter patient ID"
                      required
                    />
                  </div>

                  {user?.role === 'admin' && (
                    <div>
                      <label htmlFor="physician_id" className="form-label">
                        Physician ID *
                      </label>
                      <input
                        type="number"
                        id="physician_id"
                        name="physician_id"
                        value={formData.physician_id}
                        onChange={handleChange}
                        className="form-input"
                        placeholder="Enter physician ID"
                        required
                      />
                    </div>
                  )}

                  <div>
                    <label htmlFor="drug_id" className="form-label">
                      Drug ID *
                    </label>
                    <input
                      type="number"
                      id="drug_id"
                      name="drug_id"
                      value={formData.drug_id}
                      onChange={handleChange}
                      className="form-input"
                      placeholder="Enter drug ID"
                      required
                    />
                  </div>

                  <div>
                    <label htmlFor="dosage" className="form-label">
                      Dosage *
                    </label>
                    <input
                      type="text"
                      id="dosage"
                      name="dosage"
                      value={formData.dosage}
                      onChange={handleChange}
                      className="form-input"
                      placeholder="e.g., 10mg, 2 tablets"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="instructions" className="form-label">
                    Instructions *
                  </label>
                  <textarea
                    id="instructions"
                    name="instructions"
                    value={formData.instructions}
                    onChange={handleChange}
                    className="form-input"
                    rows={4}
                    placeholder="Enter detailed instructions for the patient..."
                    required
                  />
                </div>

                <button
                  type="submit"
                  className="btn-primary w-full"
                  disabled={loading}
                >
                  {loading ? (
                    <div className="flex items-center justify-center space-x-2">
                      <Loader2 className="animate-spin h-4 w-4 text-white" />
                      <span>Creating...</span>
                    </div>
                  ) : (
                    'Create Prescription'
                  )}
                </button>
              </form>
            </div>
          </div>

          {/* Guidelines Sidebar */}
          <div className="lg:col-span-1">
            <div className="card">
              <h3 className="text-lg font-semibold text-secondary-900 mb-4">
                Prescription Guidelines
              </h3>
              <div className="space-y-4">
                <div className="flex items-start space-x-3">
                  <div className="w-6 h-6 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                    <CheckCircle className="w-3 h-3 text-green-600" />
                  </div>
                  <p className="text-sm text-secondary-600">
                    Ensure all required fields are filled accurately
                  </p>
                </div>
                <div className="flex items-start space-x-3">
                  <div className="w-6 h-6 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                    <CheckCircle className="w-3 h-3 text-green-600" />
                  </div>
                  <p className="text-sm text-secondary-600">
                    Provide clear and specific instructions for the patient
                  </p>
                </div>
                <div className="flex items-start space-x-3">
                  <div className="w-6 h-6 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                    <CheckCircle className="w-3 h-3 text-green-600" />
                  </div>
                  <p className="text-sm text-secondary-600">
                    Verify patient and drug information before submission
                  </p>
                </div>
                <div className="flex items-start space-x-3">
                  <div className="w-6 h-6 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                    <CheckCircle className="w-3 h-3 text-green-600" />
                  </div>
                  <p className="text-sm text-secondary-600">
                    Include dosage frequency and duration
                  </p>
                </div>
              </div>
            </div>

            {/* Quick Stats */}
            <div className="card mt-6">
              <h3 className="text-lg font-semibold text-secondary-900 mb-4">
                System Overview
              </h3>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-secondary-600">
                    Total Patients
                  </span>
                  <span className="font-medium text-secondary-900">150+</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-secondary-600">
                    Active Physicians
                  </span>
                  <span className="font-medium text-secondary-900">25+</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-secondary-600">
                    Available Drugs
                  </span>
                  <span className="font-medium text-secondary-900">500+</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Prescriptions
