import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { BrowserRouter } from 'react-router-dom'
import Login from '../Login'

// Mock the auth context
const mockLogin = vi.fn()
const mockNavigate = vi.fn()

vi.mock('../../contexts/AuthContext', () => ({
  useAuth: () => ({
    login: mockLogin,
    user: null,
    loading: false
  })
}))

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom')
  return {
    ...actual,
    useNavigate: () => mockNavigate
  }
})

// Mock Lucide React icons
vi.mock('lucide-react', () => ({
  Heart: () => <div data-testid="heart-icon">Heart</div>
}))

const renderLogin = () => {
  return render(
    <BrowserRouter>
      <Login />
    </BrowserRouter>
  )
}

describe('Login Component', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('Form Rendering', () => {
    it('should render login form with all required elements', () => {
      renderLogin()
      
      expect(screen.getByText('Healthcare System')).toBeInTheDocument()
      expect(screen.getByText('Sign in to access your dashboard')).toBeInTheDocument()
      expect(screen.getByLabelText('Select Role')).toBeInTheDocument()
      expect(screen.getByLabelText('User ID')).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Sign In' })).toBeInTheDocument()
    })

    it('should render valid user ID information', () => {
      renderLogin()
      
      expect(screen.getByText('Valid User IDs')).toBeInTheDocument()
      expect(screen.getByText('Admin Users')).toBeInTheDocument()
      expect(screen.getByText('Physician Users')).toBeInTheDocument()
      expect(screen.getByText('Patient Users')).toBeInTheDocument()
    })
  })

  describe('Form Interactions', () => {
    it('should allow role selection', () => {
      renderLogin()
      
      const roleSelect = screen.getByLabelText('Select Role')
      fireEvent.change(roleSelect, { target: { value: 'physician' } })
      
      expect(roleSelect).toHaveValue('physician')
    })

    it('should allow user ID input', () => {
      renderLogin()
      
      const idInput = screen.getByLabelText('User ID')
      fireEvent.change(idInput, { target: { value: '2' } })
      
      expect(idInput).toHaveValue('2')
    })
  })

  describe('User ID Validation', () => {
    it('should show alert for invalid admin ID', async () => {
      // Mock window.alert
      const mockAlert = vi.spyOn(window, 'alert').mockImplementation(() => {})
      
      renderLogin()
      
      const roleSelect = screen.getByLabelText('Select Role')
      const idInput = screen.getByLabelText('User ID')
      const submitButton = screen.getByRole('button', { name: 'Sign In' })
      
      // Set invalid admin ID
      fireEvent.change(roleSelect, { target: { value: 'admin' } })
      fireEvent.change(idInput, { target: { value: '2' } })
      fireEvent.click(submitButton)
      
      await waitFor(() => {
        expect(mockAlert).toHaveBeenCalledWith('Invalid admin ID. Please use a valid ID for your role.')
      })
      
      mockAlert.mockRestore()
    })

    it('should show alert for invalid physician ID', async () => {
      const mockAlert = vi.spyOn(window, 'alert').mockImplementation(() => {})
      
      renderLogin()
      
      const roleSelect = screen.getByLabelText('Select Role')
      const idInput = screen.getByLabelText('User ID')
      const submitButton = screen.getByRole('button', { name: 'Sign In' })
      
      // Set invalid physician ID
      fireEvent.change(roleSelect, { target: { value: 'physician' } })
      fireEvent.change(idInput, { target: { value: '5' } })
      fireEvent.click(submitButton)
      
      await waitFor(() => {
        expect(mockAlert).toHaveBeenCalledWith('Invalid physician ID. Please use a valid ID for your role.')
      })
      
      mockAlert.mockRestore()
    })

    it('should show alert for invalid patient ID', async () => {
      const mockAlert = vi.spyOn(window, 'alert').mockImplementation(() => {})
      
      renderLogin()
      
      const roleSelect = screen.getByLabelText('Select Role')
      const idInput = screen.getByLabelText('User ID')
      const submitButton = screen.getByRole('button', { name: 'Sign In' }))
      
      // Set invalid patient ID
      fireEvent.change(roleSelect, { target: { value: 'patient' } })
      fireEvent.change(idInput, { target: { value: '6' } })
      fireEvent.click(submitButton)
      
      await waitFor(() => {
        expect(mockAlert).toHaveBeenCalledWith('Invalid patient ID. Please use a valid ID for your role.')
      })
      
      mockAlert.mockRestore()
    })
  })

  describe('Successful Login', () => {
    it('should login admin with valid ID', async () => {
      renderLogin()
      
      const roleSelect = screen.getByLabelText('Select Role')
      const idInput = screen.getByLabelText('User ID')
      const submitButton = screen.getByRole('button', { name: 'Sign In' })
      
      // Set valid admin credentials
      fireEvent.change(roleSelect, { target: { value: 'admin' } })
      fireEvent.change(idInput, { target: { value: '1' } })
      fireEvent.click(submitButton)
      
      await waitFor(() => {
        expect(mockLogin).toHaveBeenCalledWith({
          id: '1',
          name: 'Admin User',
          email: 'admin@healthcare.com',
          role: 'admin'
        })
        expect(mockNavigate).toHaveBeenCalledWith('/')
      })
    })

    it('should login physician with valid ID', async () => {
      renderLogin()
      
      const roleSelect = screen.getByLabelText('Select Role')
      const idInput = screen.getByLabelText('User ID')
      const submitButton = screen.getByRole('button', { name: 'Sign In' })
      
      // Set valid physician credentials
      fireEvent.change(roleSelect, { target: { value: 'physician' } })
      fireEvent.change(idInput, { target: { value: '2' } })
      fireEvent.click(submitButton)
      
      await waitFor(() => {
        expect(mockLogin).toHaveBeenCalledWith({
          id: '2',
          name: 'Dr. Physician 2',
          email: 'dr.physician2@healthcare.com',
          role: 'physician'
        })
        expect(mockNavigate).toHaveBeenCalledWith('/')
      })
    })

    it('should login patient with valid ID', async () => {
      renderLogin()
      
      const roleSelect = screen.getByLabelText('Select Role')
      const idInput = screen.getByLabelText('User ID')
      const submitButton = screen.getByRole('button', { name: 'Sign In' })
      
      // Set valid patient credentials
      fireEvent.change(roleSelect, { target: { value: 'patient' } })
      fireEvent.change(idInput, { target: { value: '3' } })
      fireEvent.click(submitButton)
      
      await waitFor(() => {
        expect(mockLogin).toHaveBeenCalledWith({
          id: '3',
          name: 'Patient 3',
          email: 'patient3@healthcare.com',
          role: 'patient'
        })
        expect(mockNavigate).toHaveBeenCalledWith('/')
      })
    })
  })

  describe('Form Validation', () => {
    it('should require user ID input', () => {
      renderLogin()
      
      const idInput = screen.getByLabelText('User ID')
      expect(idInput).toBeRequired()
    })

    it('should have correct input types', () => {
      renderLogin()
      
      const idInput = screen.getByLabelText('User ID')
      expect(idInput).toHaveAttribute('type', 'number')
    })
  })

  describe('UI Elements', () => {
    it('should display role-specific styling', () => {
      renderLogin()
      
      // Check for role-specific elements
      expect(screen.getByText('👑')).toBeInTheDocument() // Admin icon
      expect(screen.getByText('👨‍⚕️')).toBeInTheDocument() // Physician icon
      expect(screen.getByText('👤')).toBeInTheDocument() // Patient icon
    })

    it('should display valid ID ranges', () => {
      renderLogin()
      
      expect(screen.getByText('ID: 1 only')).toBeInTheDocument() // Admin
      expect(screen.getByText('ID: 1-3')).toBeInTheDocument() // Physician
      expect(screen.getByText('ID: 1-5')).toBeInTheDocument() // Patient
    })
  })
})