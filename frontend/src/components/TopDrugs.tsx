import React, { useState, useEffect } from 'react'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from 'recharts'
import { useAuth } from '../contexts/AuthContext'
import { TrendingUp, Filter, Calendar, Download } from 'lucide-react'
import { authenticatedGet } from '../utils/api'
import { Drug, FilterFormData, TopDrugsResponse, TopDrug } from '../types'

const TopDrugs: React.FC = () => {
  const { user } = useAuth()
  const [drugs, setDrugs] = useState<Drug[]>([])
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string>('')
  const [filters, setFilters] = useState<FilterFormData>({
    start_date: '',
    end_date: '',
    limit: 10
  })

  useEffect(() => {
    fetchTopDrugs()
  }, [filters])

  const fetchTopDrugs = async (): Promise<void> => {
    try {
      setLoading(true)
      setError('')

      console.log('Fetching top drugs for user:', user)

      const params = new URLSearchParams()
      if (filters.start_date) params.append('from', filters.start_date)
      if (filters.end_date) params.append('to', filters.end_date)
      if (filters.limit) params.append('limit', filters.limit.toString())

      // Add role-specific parameters
      if (user?.role === 'patient') {
        params.append('patient_id', user.id)
      } else if (user?.role === 'physician') {
        params.append('physician_id', user.id)
      }

      const url = `/analytics/top-drugs?${params}`
      console.log('Making API call to:', url)
      console.log('Filter parameters:', {
        start_date: filters.start_date,
        end_date: filters.end_date,
        limit: filters.limit
      })
      const response = await authenticatedGet<TopDrugsResponse>(url, user)
      console.log('API response:', response)

      // Transform backend response to frontend format
      const transformedDrugs: Drug[] = response.data.map((drug: TopDrug) => ({
        id: drug.drug_id,
        name: drug.drug_name,
        prescription_count: drug.count
      }))

      setDrugs(transformedDrugs)
    } catch (err: any) {
      console.error('API Error details:', err)
      setError(err.response?.data?.error || 'Failed to fetch analytics data')
      console.error('Error fetching top drugs:', err)
    } finally {
      setLoading(false)
    }
  }

  const handleFilterChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ): void => {
    const { name, value } = e.target
    setFilters(prev => ({
      ...prev,
      [name]: name === 'limit' ? parseInt(value) || 10 : value
    }))
  }

  const handleExport = (): void => {
    const csvContent = [
      ['Drug Name', 'Prescription Count'],
      ...drugs.map(drug => [drug.name, drug.prescription_count.toString()])
    ]
      .map(row => row.join(','))
      .join('\n')

    const blob = new Blob([csvContent], { type: 'text/csv' })
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'top-drugs.csv'
    a.click()
    window.URL.revokeObjectURL(url)
  }

  const getPageTitle = (): string => {
    if (!user) return 'Analytics'
    switch (user.role) {
      case 'admin':
        return 'System Analytics'
      case 'physician':
        return 'Prescription Analytics'
      case 'patient':
        return 'Your Prescription History'
      default:
        return 'Analytics'
    }
  }

  const getPageDescription = (): string => {
    if (!user) return 'View prescription analytics'
    switch (user.role) {
      case 'admin':
        return 'Monitor system-wide prescription trends and drug usage'
      case 'physician':
        return 'Analyze your prescription patterns and patient needs'
      case 'patient':
        return 'View your prescription history and medication usage'
      default:
        return 'View prescription analytics'
    }
  }

  const chartData = drugs.map(drug => ({
    name: drug.name,
    count: drug.prescription_count
  }))

  if (loading) {
    return (
      <div className="min-h-screen bg-secondary-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 bg-primary-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary-600"></div>
          </div>
          <p className="text-secondary-600">Loading analytics...</p>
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
            <div className="w-12 h-12 bg-primary-600 rounded-lg flex items-center justify-center">
              <TrendingUp className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-secondary-900">
                {getPageTitle()}
              </h1>
              <p className="text-secondary-600 mt-1">{getPageDescription()}</p>
            </div>
          </div>
        </div>

        {error && <div className="alert-error mb-6">{error}</div>}

        {drugs.length === 0 ? (
          <div className="card text-center py-12">
            <div className="w-16 h-16 bg-secondary-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Filter className="w-8 h-8 text-secondary-400" />
            </div>
            <h3 className="text-lg font-medium text-secondary-900 mb-2">
              No Data Found
            </h3>
            <p className="text-secondary-600">
              No prescription data found for the selected criteria
            </p>
          </div>
        ) : (
          <>
            {/* Chart Section */}
            <div className="card mb-6">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-semibold text-secondary-900">
                  Analytics Chart
                </h3>
                <div className="flex items-center space-x-2 text-sm text-secondary-500">
                  <div className="w-3 h-3 bg-primary-500 rounded-full"></div>
                  <span>Prescription Count</span>
                </div>
              </div>
              <div className="h-96">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis
                      dataKey="name"
                      angle={-45}
                      textAnchor="end"
                      height={100}
                    />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="count" fill="#6366f1" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Filters and Table */}
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
              {/* Filters */}
              <div className="lg:col-span-1">
                <div className="card">
                  <h3 className="text-lg font-semibold text-secondary-900 mb-4">
                    Filters
                  </h3>
                  <div className="space-y-4">
                    <div>
                      <label className="form-label">Start Date</label>
                      <input
                        type="date"
                        name="start_date"
                        value={filters.start_date}
                        onChange={handleFilterChange}
                        className="form-input"
                      />
                    </div>
                    <div>
                      <label className="form-label">End Date</label>
                      <input
                        type="date"
                        name="end_date"
                        value={filters.end_date}
                        onChange={handleFilterChange}
                        className="form-input"
                      />
                    </div>
                    <div>
                      <label className="form-label">Limit</label>
                      <select
                        name="limit"
                        value={filters.limit}
                        onChange={handleFilterChange}
                        className="form-select"
                      >
                        <option value={5}>Top 5</option>
                        <option value={10}>Top 10</option>
                        <option value={20}>Top 20</option>
                        <option value={50}>Top 50</option>
                      </select>
                    </div>
                    <button
                      onClick={handleExport}
                      className="btn-outline w-full flex items-center justify-center space-x-2"
                    >
                      <Download className="w-4 h-4" />
                      <span>Export CSV</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Table */}
              <div className="lg:col-span-3">
                <div className="card">
                  <h3 className="text-lg font-semibold text-secondary-900 mb-4">
                    Top Prescribed Drugs
                  </h3>
                  <div className="overflow-x-auto">
                    <table className="table">
                      <thead>
                        <tr>
                          <th>Rank</th>
                          <th>Drug Name</th>
                          <th>Prescriptions</th>
                          <th>Percentage</th>
                        </tr>
                      </thead>
                      <tbody>
                        {drugs.map((drug, index) => {
                          const total = drugs.reduce(
                            (sum, d) => sum + d.prescription_count,
                            0
                          )
                          const percentage =
                            total > 0
                              ? (
                                  (drug.prescription_count / total) *
                                  100
                                ).toFixed(1)
                              : 0
                          return (
                            <tr key={drug.id}>
                              <td className="font-semibold text-primary-600">
                                #{index + 1}
                              </td>
                              <td className="font-medium">{drug.name}</td>
                              <td className="text-secondary-600">
                                {drug.prescription_count}
                              </td>
                              <td>
                                <div className="flex items-center space-x-2">
                                  <div className="w-16 bg-secondary-200 rounded-full h-2">
                                    <div
                                      className="bg-primary-500 h-2 rounded-full"
                                      style={{ width: `${percentage}%` }}
                                    ></div>
                                  </div>
                                  <span className="text-sm text-secondary-600">
                                    {percentage}%
                                  </span>
                                </div>
                              </td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

export default TopDrugs
