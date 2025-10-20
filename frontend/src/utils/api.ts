import axios, { AxiosInstance } from 'axios'
import { User } from '../types'

// Create axios instance with base configuration
const api: AxiosInstance = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json'
  }
})

// Function to set authentication headers
export const setAuthHeaders = (user: User | null): void => {
  if (user) {
    api.defaults.headers.common['X-Role'] = user.role
    console.log('Setting X-Role header to:', user.role)
  } else {
    delete api.defaults.headers.common['X-Role']
    console.log('Removing X-Role header')
  }
}

// Function to make authenticated GET requests
export const authenticatedGet = async <T>(
  url: string,
  user: User | null
): Promise<T> => {
  setAuthHeaders(user)
  const response = await api.get<T>(url)
  return response.data
}

// Function to make authenticated POST requests
export const authenticatedPost = async <T>(
  url: string,
  data: any,
  user: User | null
): Promise<T> => {
  setAuthHeaders(user)
  const response = await api.post<T>(url, data)
  return response.data
}

export default api
