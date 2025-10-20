import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { BrowserRouter } from 'react-router-dom'
import TopDrugs from '../TopDrugs'

// Mock the auth context
const mockUser = {
  id: '1',
  name: 'Test User',
  email: 'test@example.com',
  role: 'admin' as const
}

vi.mock('../../contexts/AuthContext', () => ({
  useAuth: () => ({
    user: mockUser,
    login: vi.fn(),
    logout: vi.fn(),
    loading: false
  })
}))

// Mock API utilities
const mockAuthenticatedGet = vi.fn()
vi.mock('../../utils/api', () => ({
  authenticatedGet: mockAuthenticatedGet
}))

// Mock Lucide React icons
vi.mock('lucide-react', () => ({
  TrendingUp: () => <div data-testid="trending-up-icon">TrendingUp</div>,
  Filter: () => <div data-testid="filter-icon">Filter</div>,
  Calendar: () => <div data-testid="calendar-icon">Calendar</div>,
  Download: () => <div data-testid="download-icon">Download</div>,
  Loader2: () => <div data-testid="loader-icon">Loader2</div>
}))

// Mock Recharts components
vi.mock('recharts', () => ({
  BarChart: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="bar-chart">{children}</div>
  ),
  Bar: () => <div data-testid="bar">Bar</div>,
  XAxis: () => <div data-testid="x-axis">XAxis</div>,
  YAxis: () => <div data-testid="y-axis">YAxis</div>,
  CartesianGrid: () => <div data-testid="cartesian-grid">CartesianGrid</div>,
  Tooltip: () => <div data-testid="tooltip">Tooltip</div>,
  ResponsiveContainer: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="responsive-container">{children}</div>
  )
}))

const renderTopDrugs = () => {
  return render(
    <BrowserRouter>
      <TopDrugs />
    </BrowserRouter>
  )
}

describe('TopDrugs Component', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockAuthenticatedGet.mockResolvedValue({
      message: 'Top drugs retrieved successfully',
      data: [
        { drug_id: 1, drug_name: 'Aspirin', count: 5 },
        { drug_id: 2, drug_name: 'Ibuprofen', count: 2 }
      ]
    })
  })

  describe('Component Rendering', () => {
    it('should render the component with correct title for admin', () => {
      renderTopDrugs()

      expect(
        screen.getByText('System-Wide Top Prescribed Drugs')
      ).toBeInTheDocument()
      expect(
        screen.getByText(
          'Overview of the most prescribed drugs across all patients and physicians.'
        )
      ).toBeInTheDocument()
    })

    it('should render filter section', () => {
      renderTopDrugs()

      expect(screen.getByText('Filter Analytics')).toBeInTheDocument()
      expect(screen.getByLabelText('Start Date')).toBeInTheDocument()
      expect(screen.getByLabelText('End Date')).toBeInTheDocument()
      expect(screen.getByLabelText('Limit Results')).toBeInTheDocument()
    })

    it('should render chart and table sections', () => {
      renderTopDrugs()

      expect(screen.getByText('Analytics Chart')).toBeInTheDocument()
      expect(screen.getByText('Detailed Report')).toBeInTheDocument()
      expect(screen.getByText('Export CSV')).toBeInTheDocument()
    })
  })

  describe('Role-Based Content', () => {
    it('should show admin-specific content', () => {
      renderTopDrugs()

      expect(
        screen.getByText('System-Wide Top Prescribed Drugs')
      ).toBeInTheDocument()
      expect(
        screen.getByText(
          'Overview of the most prescribed drugs across all patients and physicians.'
        )
      ).toBeInTheDocument()
    })

    it('should show physician-specific content when user is physician', () => {
      const physicianUser = { ...mockUser, role: 'physician' as const, id: '2' }

      vi.mocked(require('../../contexts/AuthContext').useAuth).mockReturnValue({
        user: physicianUser,
        login: vi.fn(),
        logout: vi.fn(),
        loading: false
      })

      renderTopDrugs()

      expect(
        screen.getByText('Your Top Prescribed Drugs (Physician ID: 2)')
      ).toBeInTheDocument()
      expect(
        screen.getByText(
          'Analytics showing the drugs you have prescribed most frequently.'
        )
      ).toBeInTheDocument()
    })

    it('should show patient-specific content when user is patient', () => {
      const patientUser = { ...mockUser, role: 'patient' as const, id: '3' }

      vi.mocked(require('../../contexts/AuthContext').useAuth).mockReturnValue({
        user: patientUser,
        login: vi.fn(),
        logout: vi.fn(),
        loading: false
      })

      renderTopDrugs()

      expect(
        screen.getByText('Your Prescription History (Patient ID: 3)')
      ).toBeInTheDocument()
      expect(
        screen.getByText('A summary of the drugs you have been prescribed.')
      ).toBeInTheDocument()
    })
  })

  describe('API Integration', () => {
    it('should call API with correct parameters for admin', async () => {
      renderTopDrugs()

      await waitFor(() => {
        expect(mockAuthenticatedGet).toHaveBeenCalledWith(
          '/analytics/top-drugs?limit=10',
          mockUser
        )
      })
    })

    it('should call API with physician_id parameter for physician', async () => {
      const physicianUser = { ...mockUser, role: 'physician' as const, id: '2' }

      vi.mocked(require('../../contexts/AuthContext').useAuth).mockReturnValue({
        user: physicianUser,
        login: vi.fn(),
        logout: vi.fn(),
        loading: false
      })

      renderTopDrugs()

      await waitFor(() => {
        expect(mockAuthenticatedGet).toHaveBeenCalledWith(
          '/analytics/top-drugs?physician_id=2&limit=10',
          physicianUser
        )
      })
    })

    it('should call API with patient_id parameter for patient', async () => {
      const patientUser = { ...mockUser, role: 'patient' as const, id: '3' }

      vi.mocked(require('../../contexts/AuthContext').useAuth).mockReturnValue({
        user: patientUser,
        login: vi.fn(),
        logout: vi.fn(),
        loading: false
      })

      renderTopDrugs()

      await waitFor(() => {
        expect(mockAuthenticatedGet).toHaveBeenCalledWith(
          '/analytics/top-drugs?patient_id=3&limit=10',
          patientUser
        )
      })
    })
  })

  describe('Filter Functionality', () => {
    it('should update filters when date inputs change', async () => {
      renderTopDrugs()

      const startDateInput = screen.getByLabelText('Start Date')
      const endDateInput = screen.getByLabelText('End Date')

      fireEvent.change(startDateInput, { target: { value: '2024-01-01' } })
      fireEvent.change(endDateInput, { target: { value: '2024-12-31' } })

      await waitFor(() => {
        expect(mockAuthenticatedGet).toHaveBeenCalledWith(
          '/analytics/top-drugs?from=2024-01-01&to=2024-12-31&limit=10',
          mockUser
        )
      })
    })

    it('should update limit filter', async () => {
      renderTopDrugs()

      const limitSelect = screen.getByLabelText('Limit Results')
      fireEvent.change(limitSelect, { target: { value: '5' } })

      await waitFor(() => {
        expect(mockAuthenticatedGet).toHaveBeenCalledWith(
          '/analytics/top-drugs?limit=5',
          mockUser
        )
      })
    })
  })

  describe('Data Display', () => {
    it('should display drug data in table', async () => {
      renderTopDrugs()

      await waitFor(() => {
        expect(screen.getByText('Aspirin')).toBeInTheDocument()
        expect(screen.getByText('5')).toBeInTheDocument()
        expect(screen.getByText('Ibuprofen')).toBeInTheDocument()
        expect(screen.getByText('2')).toBeInTheDocument()
      })
    })

    it('should show loading state', () => {
      mockAuthenticatedGet.mockImplementation(() => new Promise(() => {})) // Never resolves

      renderTopDrugs()

      expect(screen.getByText('Loading analytics data...')).toBeInTheDocument()
    })

    it('should show error state', async () => {
      mockAuthenticatedGet.mockRejectedValue(new Error('API Error'))

      renderTopDrugs()

      await waitFor(() => {
        expect(
          screen.getByText('Failed to fetch analytics data')
        ).toBeInTheDocument()
      })
    })

    it('should show no data state', async () => {
      mockAuthenticatedGet.mockResolvedValue({
        message: 'Top drugs retrieved successfully',
        data: []
      })

      renderTopDrugs()

      await waitFor(() => {
        expect(screen.getByText('No Data Found')).toBeInTheDocument()
        expect(
          screen.getByText(
            'No prescription data found for the selected criteria'
          )
        ).toBeInTheDocument()
      })
    })
  })

  describe('Export Functionality', () => {
    it('should export CSV when export button is clicked', () => {
      // Mock URL.createObjectURL and document.createElement
      const mockCreateObjectURL = vi.fn(() => 'blob:mock-url')
      const mockRevokeObjectURL = vi.fn()
      const mockAppendChild = vi.fn()
      const mockRemoveChild = vi.fn()
      const mockClick = vi.fn()

      global.URL.createObjectURL = mockCreateObjectURL
      global.URL.revokeObjectURL = mockRevokeObjectURL

      Object.defineProperty(document, 'createElement', {
        value: vi.fn(() => ({
          href: '',
          download: '',
          click: mockClick
        }))
      })

      Object.defineProperty(document.body, 'appendChild', {
        value: mockAppendChild
      })
      Object.defineProperty(document.body, 'removeChild', {
        value: mockRemoveChild
      })

      renderTopDrugs()

      const exportButton = screen.getByText('Export CSV')
      fireEvent.click(exportButton)

      expect(mockCreateObjectURL).toHaveBeenCalled()
      expect(mockClick).toHaveBeenCalled()
    })
  })
})
