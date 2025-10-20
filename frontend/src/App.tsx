import React from 'react'
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate
} from 'react-router-dom'
import Login from './components/Login'
import Dashboard from './components/Dashboard'
import TopDrugs from './components/TopDrugs'
import Prescriptions from './components/Prescriptions'
import Header from './components/Header'
import { AuthProvider, useAuth } from './contexts/AuthContext'
import { Loader2 } from 'lucide-react'

function App(): JSX.Element {
  return (
    <AuthProvider>
      <Router>
        <div className="App">
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/" element={<ProtectedRoute />} />
            <Route path="/top-drugs" element={<ProtectedRoute />} />
            <Route path="/prescriptions" element={<ProtectedRoute />} />
          </Routes>
        </div>
      </Router>
    </AuthProvider>
  )
}

function ProtectedRoute(): JSX.Element {
  const { user, loading } = useAuth()
  const location = window.location.pathname

  if (loading) {
    return (
      <div className="min-h-screen bg-secondary-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 bg-primary-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Loader2 className="animate-spin h-6 w-6 text-primary-600" />
          </div>
          <p className="text-secondary-600">Loading...</p>
        </div>
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" replace />
  }

  const renderContent = (): JSX.Element => {
    switch (location) {
      case '/':
        return <Dashboard />
      case '/top-drugs':
        return <TopDrugs />
      case '/prescriptions':
        return <Prescriptions />
      default:
        return <Dashboard />
    }
  }

  return (
    <>
      <Header />
      {renderContent()}
    </>
  )
}

export default App
