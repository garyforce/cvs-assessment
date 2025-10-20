import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { Heart } from 'lucide-react'
import { LoginFormData } from '../types'

const Login: React.FC = () => {
  const [formData, setFormData] = useState<LoginFormData>({
    role: 'admin',
    id: '1'
  })
  const { login } = useAuth()
  const navigate = useNavigate()

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>): void => {
    e.preventDefault()

    // Validate user ID based on role
    const userId = parseInt(formData.id)
    let isValidId = false

    switch (formData.role) {
      case 'admin':
        isValidId = userId === 1
        break
      case 'physician':
        isValidId = userId >= 1 && userId <= 3
        break
      case 'patient':
        isValidId = userId >= 1 && userId <= 5
        break
      default:
        isValidId = false
    }

    if (!isValidId) {
      alert(`Invalid ${formData.role} ID. Please use a valid ID for your role.`)
      return
    }

    // Mock user data based on role and ID
    const mockUsers = {
      admin: {
        id: formData.id,
        name: 'Admin User',
        email: 'admin@healthcare.com',
        role: 'admin' as const
      },
      physician: {
        id: formData.id,
        name: `Dr. Physician ${formData.id}`,
        email: `dr.physician${formData.id}@healthcare.com`,
        role: 'physician' as const
      },
      patient: {
        id: formData.id,
        name: `Patient ${formData.id}`,
        email: `patient${formData.id}@healthcare.com`,
        role: 'patient' as const
      }
    }

    const user = mockUsers[formData.role]
    if (user) {
      login(user)
      navigate('/')
    }
  }

  const handleChange = (
    e: React.ChangeEvent<HTMLSelectElement | HTMLInputElement>
  ): void => {
    const { name, value } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: value
    }))
  }

  const getRoleColor = (role: string): string => {
    switch (role) {
      case 'admin':
        return 'bg-red-50 border-red-200 text-red-800'
      case 'physician':
        return 'bg-blue-50 border-blue-200 text-blue-800'
      case 'patient':
        return 'bg-green-50 border-green-200 text-green-800'
      default:
        return 'bg-gray-50 border-gray-200 text-gray-800'
    }
  }

  const getRoleIcon = (role: string): string => {
    switch (role) {
      case 'admin':
        return '👑'
      case 'physician':
        return '👨‍⚕️'
      case 'patient':
        return '👤'
      default:
        return '👤'
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 to-secondary-50 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        {/* Header */}
        <div className="text-center">
          <div className="mx-auto h-12 w-12 bg-primary-600 rounded-xl flex items-center justify-center">
            <Heart className="h-8 w-8 text-white" />
          </div>
          <h2 className="mt-6 text-3xl font-bold text-secondary-900">
            Healthcare System
          </h2>
          <p className="mt-2 text-sm text-secondary-600">
            Sign in to access your dashboard
          </p>
        </div>

        {/* Login Form */}
        <div className="bg-white py-8 px-6 shadow-xl rounded-xl border border-secondary-200">
          <form className="space-y-6" onSubmit={handleSubmit}>
            <div>
              <label htmlFor="role" className="form-label">
                Select Role
              </label>
              <select
                id="role"
                name="role"
                value={formData.role}
                onChange={handleChange}
                className="form-select"
                required
              >
                <option value="admin">Admin</option>
                <option value="physician">Physician</option>
                <option value="patient">Patient</option>
              </select>
            </div>

            <div>
              <label htmlFor="id" className="form-label">
                User ID
              </label>
              <input
                id="id"
                name="id"
                type="text"
                value={formData.id}
                onChange={handleChange}
                className="form-input"
                placeholder="Enter user ID"
                required
              />
            </div>

            <button type="submit" className="btn-primary w-full">
              Sign In
            </button>
          </form>

          {/* Demo Users Info */}
          <div className="mt-8 pt-6 border-t border-secondary-200">
            <h3 className="text-sm font-medium text-secondary-900 mb-4">
              Valid User IDs
            </h3>
            <div className="space-y-3">
              <div className={`p-3 rounded-lg border ${getRoleColor('admin')}`}>
                <div className="flex items-center space-x-2">
                  <span className="text-lg">{getRoleIcon('admin')}</span>
                  <div>
                    <p className="font-medium">Admin Users</p>
                    <p className="text-xs opacity-75">ID: 1 only</p>
                  </div>
                </div>
              </div>
              <div
                className={`p-3 rounded-lg border ${getRoleColor('physician')}`}
              >
                <div className="flex items-center space-x-2">
                  <span className="text-lg">{getRoleIcon('physician')}</span>
                  <div>
                    <p className="font-medium">Physician Users</p>
                    <p className="text-xs opacity-75">ID: 1-3</p>
                  </div>
                </div>
              </div>
              <div
                className={`p-3 rounded-lg border ${getRoleColor('patient')}`}
              >
                <div className="flex items-center space-x-2">
                  <span className="text-lg">{getRoleIcon('patient')}</span>
                  <div>
                    <p className="font-medium">Patient Users</p>
                    <p className="text-xs opacity-75">ID: 1-5</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Login
