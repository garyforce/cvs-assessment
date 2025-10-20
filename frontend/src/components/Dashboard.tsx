import React from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { User, Hash, Mail } from 'lucide-react'

const Dashboard: React.FC = () => {
  const { user } = useAuth()

  const getDashboardContent = (): JSX.Element => {
    if (!user) return <div>Loading...</div>

    const features = [
      {
        title: 'Analytics Dashboard',
        description: 'View prescription analytics and top drugs',
        link: '/top-drugs',
        icon: '📊',
        color: 'bg-blue-50 border-blue-200 text-blue-800'
      },
      {
        title: 'Prescription Management',
        description: 'Create and manage prescriptions',
        link: '/prescriptions',
        icon: '💊',
        color: 'bg-green-50 border-green-200 text-green-800'
      }
    ]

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

    return (
      <div className="min-h-screen bg-secondary-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Welcome Section */}
          <div className="mb-8">
            <div className="flex items-center space-x-3 mb-4">
              <div className="w-12 h-12 bg-primary-600 rounded-lg flex items-center justify-center">
                <span className="text-2xl text-white">
                  {getRoleIcon(user.role)}
                </span>
              </div>
              <div>
                <h1 className="text-3xl font-bold text-secondary-900">
                  Welcome back, {user.name}!
                </h1>
                <p className="text-secondary-600 mt-1">
                  {user.role === 'admin' && 'Manage the healthcare system'}
                  {user.role === 'physician' &&
                    'Manage your patients and prescriptions'}
                  {user.role === 'patient' &&
                    'View your prescriptions and health information'}
                </p>
              </div>
            </div>
          </div>

          {/* Features Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
            {features.map((feature, index) => (
              <Link
                key={index}
                to={feature.link}
                className="card hover:shadow-md transition-shadow duration-200 group"
              >
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 bg-primary-100 rounded-lg flex items-center justify-center group-hover:bg-primary-200 transition-colors duration-200">
                    <span className="text-2xl">{feature.icon}</span>
                  </div>
                  <div className="flex-1">
                    <h3 className="text-lg font-semibold text-secondary-900 group-hover:text-primary-700 transition-colors duration-200">
                      {feature.title}
                    </h3>
                    <p className="text-secondary-600 text-sm mt-1">
                      {feature.description}
                    </p>
                  </div>
                </div>
              </Link>
            ))}
          </div>

          {/* User Info Card */}
          <div className="card">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl font-semibold text-secondary-900 mb-4">
                  Account Information
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-primary-100 rounded-lg flex items-center justify-center">
                      <User className="w-5 h-5 text-primary-600" />
                    </div>
                    <div>
                      <p className="text-sm text-secondary-500">Role</p>
                      <p className="font-medium text-secondary-900 capitalize">
                        {user.role}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                      <Hash className="w-5 h-5 text-green-600" />
                    </div>
                    <div>
                      <p className="text-sm text-secondary-500">User ID</p>
                      <p className="font-medium text-secondary-900">
                        {user.id}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                      <Mail className="w-5 h-5 text-blue-600" />
                    </div>
                    <div>
                      <p className="text-sm text-secondary-500">Email</p>
                      <p className="font-medium text-secondary-900 text-sm">
                        {user.email}
                      </p>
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

  return getDashboardContent()
}

export default Dashboard
