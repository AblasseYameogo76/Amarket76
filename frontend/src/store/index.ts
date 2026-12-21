/**
 * AES MARKET — Store global Zustand
 * Auth + User state
 */
import { create } from 'zustand'
import { immer } from 'zustand/middleware/immer'
import { persist, createJSONStorage } from 'zustand/middleware'
import { authAPI, usersAPI, tokenStorage } from '@api/client'

interface User {
  id: string
  email: string
  full_name: string
  first_name: string
  last_name: string
  avatar?: string
  phone?: string
  city?: string
  country: string
  account_type: 'personal' | 'professional'
  email_verified: boolean
  phone_verified: boolean
  is_premium: boolean
  rating: number
  total_listings: number
}

interface AuthState {
  user: User | null
  accessToken: string | null
  refreshToken: string | null
  isAuthenticated: boolean
  isLoading: boolean
  error: string | null
}

interface AuthActions {
  login: (email: string, password: string) => Promise<void>
  register: (data: RegisterPayload) => Promise<void>
  logout: () => Promise<void>
  fetchMe: () => Promise<void>
  updateUser: (data: Partial<User>) => void
  clearError: () => void
  setTokens: (access: string, refresh: string) => void
}

interface RegisterPayload {
  email: string
  first_name: string
  last_name: string
  password: string
  password_confirm: string
  phone?: string
  account_type?: 'personal' | 'professional'
}

export const useAuthStore = create<AuthState & AuthActions>()(
  persist(
    immer((set, get) => ({
      // State initial
      user: null,
      accessToken: null,
      refreshToken: null,
      isAuthenticated: false,
      isLoading: false,
      error: null,

      // Actions
      login: async (email, password) => {
        set((state) => { state.isLoading = true; state.error = null })
        try {
          const { data } = await authAPI.login(email, password)
          tokenStorage.setTokens(data.access, data.refresh)
          set((state) => {
            state.accessToken = data.access
            state.refreshToken = data.refresh
            state.user = data.user
            state.isAuthenticated = true
            state.isLoading = false
          })
        } catch (error: any) {
          const message = error.response?.data?.detail || 'Email ou mot de passe incorrect.'
          set((state) => { state.error = message; state.isLoading = false })
          throw error
        }
      },

      register: async (payload) => {
        set((state) => { state.isLoading = true; state.error = null })
        try {
          const { data } = await authAPI.register(payload)
          tokenStorage.setTokens(data.access, data.refresh)
          set((state) => {
            state.accessToken = data.access
            state.refreshToken = data.refresh
            state.user = data.user
            state.isAuthenticated = true
            state.isLoading = false
          })
        } catch (error: any) {
          const errors = error.response?.data?.errors || {}
          const message = Object.values(errors).flat().join(' ') || 'Erreur lors de l\'inscription.'
          set((state) => { state.error = message; state.isLoading = false })
          throw error
        }
      },

      logout: async () => {
        const { refreshToken } = get()
        try {
          if (refreshToken) await authAPI.logout(refreshToken)
        } catch (_) {}
        tokenStorage.clear()
        set((state) => {
          state.user = null
          state.accessToken = null
          state.refreshToken = null
          state.isAuthenticated = false
        })
      },

      fetchMe: async () => {
        set((state) => { state.isLoading = true })
        try {
          const { data } = await usersAPI.getMe()
          set((state) => { state.user = data; state.isLoading = false })
        } catch (_) {
          set((state) => { state.isLoading = false })
        }
      },

      updateUser: (data) => {
        set((state) => {
          if (state.user) Object.assign(state.user, data)
        })
      },

      setTokens: (access, refresh) => {
        tokenStorage.setTokens(access, refresh)
        set((state) => {
          state.accessToken = access
          state.refreshToken = refresh
          state.isAuthenticated = true
        })
      },

      clearError: () => set((state) => { state.error = null }),
    })),
    {
      name: 'aes-auth',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        user: state.user,
        accessToken: state.accessToken,
        refreshToken: state.refreshToken,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
)

// Store UI global
interface UIState {
  searchQuery: string
  selectedCategory: string | null
  selectedCity: string | null
  isMobileMenuOpen: boolean
  isSearchOpen: boolean
  theme: 'light' | 'dark'
}

interface UIActions {
  setSearchQuery: (q: string) => void
  setSelectedCategory: (cat: string | null) => void
  setSelectedCity: (city: string | null) => void
  toggleMobileMenu: () => void
  toggleSearch: () => void
  setTheme: (t: 'light' | 'dark') => void
  resetFilters: () => void
}

export const useUIStore = create<UIState & UIActions>()(
  immer((set) => ({
    searchQuery: '',
    selectedCategory: null,
    selectedCity: null,
    isMobileMenuOpen: false,
    isSearchOpen: false,
    theme: 'light',

    setSearchQuery: (q) => set((s) => { s.searchQuery = q }),
    setSelectedCategory: (cat) => set((s) => { s.selectedCategory = cat }),
    setSelectedCity: (city) => set((s) => { s.selectedCity = city }),
    toggleMobileMenu: () => set((s) => { s.isMobileMenuOpen = !s.isMobileMenuOpen }),
    toggleSearch: () => set((s) => { s.isSearchOpen = !s.isSearchOpen }),
    setTheme: (t) => set((s) => { s.theme = t }),
    resetFilters: () => set((s) => {
      s.searchQuery = ''
      s.selectedCategory = null
      s.selectedCity = null
    }),
  }))
)
