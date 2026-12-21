/**
 * AES MARKET — Client API Axios
 * Gestion automatique des tokens JWT + refresh
 */
import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios'

const API_URL = import.meta.env.VITE_API_URL || '/api/v1'

// ─────────────────────────────────────────────
// Instance Axios principale
// ─────────────────────────────────────────────
export const apiClient = axios.create({
  baseURL: API_URL,
  headers: { 'Content-Type': 'application/json' },
  timeout: 15000,
})

// Stockage local des tokens
const TOKEN_KEY = 'aes_access_token'
const REFRESH_KEY = 'aes_refresh_token'

export const tokenStorage = {
  getAccess: () => localStorage.getItem(TOKEN_KEY),
  getRefresh: () => localStorage.getItem(REFRESH_KEY),
  setTokens: (access: string, refresh: string) => {
    localStorage.setItem(TOKEN_KEY, access)
    localStorage.setItem(REFRESH_KEY, refresh)
  },
  clear: () => {
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(REFRESH_KEY)
  },
}

// ─────────────────────────────────────────────
// Intercepteur requêtes — Injecter le token JWT
// ─────────────────────────────────────────────
apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = tokenStorage.getAccess()
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error)
)

// ─────────────────────────────────────────────
// Intercepteur réponses — Refresh automatique du token
// ─────────────────────────────────────────────
let isRefreshing = false
let pendingRequests: Array<(token: string) => void> = []

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean }

    if (error.response?.status === 401 && !originalRequest._retry) {
      if (isRefreshing) {
        // Mettre en file d'attente les requêtes pendant le refresh
        return new Promise((resolve) => {
          pendingRequests.push((token: string) => {
            originalRequest.headers.Authorization = `Bearer ${token}`
            resolve(apiClient(originalRequest))
          })
        })
      }

      originalRequest._retry = true
      isRefreshing = true

      try {
        const refreshToken = tokenStorage.getRefresh()
        if (!refreshToken) throw new Error('No refresh token')

        const { data } = await axios.post(`${API_URL}/auth/token/refresh/`, {
          refresh: refreshToken,
        })

        tokenStorage.setTokens(data.access, data.refresh || refreshToken)

        // Relancer toutes les requêtes en attente
        pendingRequests.forEach((cb) => cb(data.access))
        pendingRequests = []

        originalRequest.headers.Authorization = `Bearer ${data.access}`
        return apiClient(originalRequest)
      } catch (refreshError) {
        // Refresh échoué → déconnecter
        tokenStorage.clear()
        pendingRequests = []
        window.location.href = '/login?expired=1'
        return Promise.reject(refreshError)
      } finally {
        isRefreshing = false
      }
    }

    return Promise.reject(error)
  }
)

// ─────────────────────────────────────────────
// Services API typés
// ─────────────────────────────────────────────

// Auth
export const authAPI = {
  login: (email: string, password: string) =>
    apiClient.post('/auth/login/', { email, password }),

  register: (data: RegisterData) =>
    apiClient.post('/auth/register/', data),

  logout: (refresh: string) =>
    apiClient.post('/auth/logout/', { refresh }),

  refreshToken: (refresh: string) =>
    apiClient.post('/auth/token/refresh/', { refresh }),

  verifyEmail: (token: string, code: string) =>
    apiClient.post('/auth/verify-email/', { token, code }),

  resendVerification: () =>
    apiClient.post('/auth/resend-verification/'),

  requestPasswordReset: (email: string) =>
    apiClient.post('/auth/password-reset/request/', { email }),

  resetPassword: (data: ResetPasswordData) =>
    apiClient.post('/auth/password-reset/confirm/', data),

  changePassword: (data: ChangePasswordData) =>
    apiClient.post('/auth/change-password/', data),

  // Vérification téléphone (OTP SMS) — Étape 2
  sendPhoneOTP: (phone: string) =>
    apiClient.post('/auth/send-phone-otp/', { phone }),

  verifyPhoneOTP: (token: string, code: string) =>
    apiClient.post('/auth/verify-phone-otp/', { token, code }),
}

// Utilisateurs
export const usersAPI = {
  getMe: () => apiClient.get('/users/me/'),
  updateMe: (data: Partial<UserData>) => apiClient.patch('/users/me/', data),
  uploadAvatar: (file: File) => {
    const form = new FormData()
    form.append('avatar', file)
    return apiClient.patch('/users/me/', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
  },
  getPublicProfile: (id: string) => apiClient.get(`/users/${id}/`),
  getUserListings: (id: string, params?: object) =>
    apiClient.get(`/users/${id}/listings/`, { params }),
}

// Annonces
export const listingsAPI = {
  list: (params?: ListingParams) =>
    apiClient.get('/listings/', { params }),

  get: (slug: string) =>
    apiClient.get(`/listings/${slug}/`),

  create: (data: CreateListingData) =>
    apiClient.post('/listings/', data),

  update: (slug: string, data: Partial<CreateListingData>) =>
    apiClient.patch(`/listings/${slug}/`, data),

  delete: (slug: string) =>
    apiClient.delete(`/listings/${slug}/`),

  uploadImage: (slug: string, file: File, isCover?: boolean) => {
    const form = new FormData()
    form.append('image', file)
    if (isCover) form.append('is_cover', 'true')
    return apiClient.post(`/listings/${slug}/upload_image/`, form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
  },

  toggleFavorite: (slug: string) =>
    apiClient.post(`/listings/${slug}/toggle_favorite/`),

  getMyListings: (params?: object) =>
    apiClient.get('/listings/my-listings/', { params }),

  getFavorites: (params?: object) =>
    apiClient.get('/listings/favorites/', { params }),

  getSimilar: (slug: string) =>
    apiClient.get(`/listings/${slug}/similar/`),

  report: (slug: string, reason: string, description?: string) =>
    apiClient.post(`/listings/${slug}/report/`, { reason, description }),
}

// Catégories
export const categoriesAPI = {
  list: () => apiClient.get('/categories/'),
  get: (slug: string) => apiClient.get(`/categories/${slug}/`),
}

// ─────────────────────────────────────────────
// Types TypeScript
// ─────────────────────────────────────────────
export interface RegisterData {
  email: string
  first_name: string
  last_name: string
  phone?: string
  password: string
  password_confirm: string
  account_type?: 'personal' | 'professional'
}

export interface ResetPasswordData {
  token: string
  code: string
  new_password: string
  new_password_confirm: string
}

export interface ChangePasswordData {
  old_password: string
  new_password: string
  new_password_confirm: string
}

export interface UserData {
  first_name: string
  last_name: string
  phone: string
  bio: string
  city: string
  country: string
  address: string
}

export interface ListingParams {
  page?: number
  page_size?: number
  q?: string
  category?: string
  city?: string
  country?: string
  min_price?: number
  max_price?: number
  condition?: string
  transaction_type?: string
  is_featured?: boolean
  ordering?: string
}

export interface CreateListingData {
  title: string
  description: string
  category: string
  price?: number
  currency?: string
  price_negotiable?: boolean
  transaction_type?: string
  condition?: string
  city: string
  country?: string
  address?: string
  contact_phone?: string
}
