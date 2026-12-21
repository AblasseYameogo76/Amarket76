/**
 * AES MARKET — Application principale React
 * Étape 2 : ajout routes vérification email, téléphone, reset password
 */
import React, { Suspense, lazy, useEffect } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ReactQueryDevtools } from '@tanstack/react-query-devtools'
import { Toaster } from 'react-hot-toast'
import { useAuthStore } from '@store/index'
import PWAInstallPrompt from '@components/ui/PWAInstallPrompt'

// Layouts
import MainLayout from '@components/layout/MainLayout'
import AuthLayout from '@components/layout/AuthLayout'

// Pages (lazy loading)
const HomePage           = lazy(() => import('@pages/HomePage'))
const ListingsPage       = lazy(() => import('@pages/ListingsPage'))
const ListingDetailPage  = lazy(() => import('@pages/ListingDetailPage'))
const CreateListingPage  = lazy(() => import('@pages/CreateListingPage'))
const EditListingPage    = lazy(() => import('@pages/EditListingPage'))
const MessagesPage       = lazy(() => import('@pages/MessagesPage'))
const NotFoundPage       = lazy(() => import('@pages/NotFoundPage'))
const MapPage            = lazy(() => import('@pages/MapPage'))
const PaymentPage        = lazy(() => import('@pages/PaymentPage'))
const AdminDashboard     = lazy(() => import('@pages/admin/AdminDashboard'))
const AdminListings      = lazy(() => import('@pages/admin/AdminListings'))
const AdminReports       = lazy(() => import('@pages/admin/AdminReports'))
const NotificationsPage  = lazy(() => import('@pages/NotificationsPage'))

// Auth
const LoginPage          = lazy(() => import('@pages/auth/LoginPage'))
const RegisterPage       = lazy(() => import('@pages/auth/RegisterPage'))
const ForgotPasswordPage = lazy(() => import('@pages/auth/ForgotPasswordPage'))
const VerifyEmailPage    = lazy(() => import('@pages/auth/VerifyEmailPage'))
const VerifyPhonePage    = lazy(() => import('@pages/auth/VerifyPhonePage'))
const ResetPasswordPage  = lazy(() => import('@pages/auth/ResetPasswordPage'))

// Profil
const ProfilePage    = lazy(() => import('@pages/profile/ProfilePage'))
const MyListingsPage = lazy(() => import('@pages/profile/MyListingsPage'))
const FavoritesPage  = lazy(() => import('@pages/profile/FavoritesPage'))

// ─── Query Client ─────────────────────────────────────────────────────────
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000,
      gcTime: 10 * 60 * 1000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
    mutations: { retry: 0 },
  },
})

// ─── Route protégée ───────────────────────────────────────────────────────
function PrivateRoute({ children }: { children: React.ReactNode }) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  if (!isAuthenticated) return <Navigate to='/login' replace />
  return <>{children}</>
}

// ─── Loader ───────────────────────────────────────────────────────────────
function PageLoader() {
  return (
    <div className='flex items-center justify-center min-h-[60vh]'>
      <div className='flex flex-col items-center gap-3'>
        <div className='w-10 h-10 border-4 border-primary-200 border-t-primary-500 rounded-full animate-spin' />
        <p className='text-sm text-gray-400'>Chargement...</p>
      </div>
    </div>
  )
}

// ─── App ──────────────────────────────────────────────────────────────────
export default function App() {
  const { fetchMe, isAuthenticated } = useAuthStore()

  useEffect(() => {
    if (isAuthenticated) fetchMe()
  }, [])

  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Suspense fallback={<PageLoader />}>
          <Routes>

            {/* ── Layout principal ─────────────── */}
            <Route element={<MainLayout />}>
              <Route path='/'                element={<HomePage />} />
              <Route path='/annonces'        element={<ListingsPage />} />
              <Route path='/annonces/:slug'  element={<ListingDetailPage />} />
              <Route path='/categorie/:slug' element={<ListingsPage />} />

              {/* Routes protégées */}
              <Route path='/annonces/publier' element={
                <PrivateRoute><CreateListingPage /></PrivateRoute>
              } />
              <Route path='/annonces/:slug/modifier' element={
                <PrivateRoute><EditListingPage /></PrivateRoute>
              } />
              <Route path='/messages' element={
                <PrivateRoute><MessagesPage /></PrivateRoute>
              } />
              <Route path='/messages/:conversationId' element={
                <PrivateRoute><MessagesPage /></PrivateRoute>
              } />
              <Route path='/profil' element={
                <PrivateRoute><ProfilePage /></PrivateRoute>
              } />
              <Route path='/mes-annonces' element={
                <PrivateRoute><MyListingsPage /></PrivateRoute>
              } />
              <Route path='/favoris' element={
                <PrivateRoute><FavoritesPage /></PrivateRoute>
              } />

              <Route path='/vendeur/:id' element={<ProfilePage />} />
              <Route path='/carte' element={<MapPage />} />
              <Route path='/paiement' element={
                <PrivateRoute><PaymentPage /></PrivateRoute>
              } />
              {/* Routes Admin (staff uniquement) */}
              <Route path='/admin' element={
                <PrivateRoute><AdminDashboard /></PrivateRoute>
              } />
              <Route path='/admin/annonces' element={
                <PrivateRoute><AdminListings /></PrivateRoute>
              } />
              <Route path='/admin/signalements' element={
                <PrivateRoute><AdminReports /></PrivateRoute>
              } />
              <Route path='/notifications' element={
                <PrivateRoute><NotificationsPage /></PrivateRoute>
              } />

              {/* Vérification téléphone (dans layout principal) */}
              <Route path='/verifier-telephone' element={
                <PrivateRoute><VerifyPhonePage /></PrivateRoute>
              } />
            </Route>

            {/* ── Layout Auth ──────────────────── */}
            <Route element={<AuthLayout />}>
              <Route path='/login'                 element={<LoginPage />} />
              <Route path='/register'              element={<RegisterPage />} />
              <Route path='/mot-de-passe-oublie'   element={<ForgotPasswordPage />} />
              <Route path='/reinitialiser-mdp'     element={<ResetPasswordPage />} />
              <Route path='/verifier-email'        element={<VerifyEmailPage />} />
            </Route>

            {/* 404 */}
            <Route path='*' element={<NotFoundPage />} />
          </Routes>
        </Suspense>
      </BrowserRouter>

      <Toaster
        position='top-right'
        toastOptions={{
          duration: 4000,
          style: {
            background: '#1E293B',
            color: '#fff',
            borderRadius: '12px',
            fontSize: '14px',
          },
          success: { iconTheme: { primary: '#22C55E', secondary: '#fff' } },
          error:   { iconTheme: { primary: '#EF4444', secondary: '#fff' } },
        }}
      />

      {import.meta.env.DEV && <ReactQueryDevtools initialIsOpen={false} />}
      <PWAInstallPrompt />
    </QueryClientProvider>
  )
}
