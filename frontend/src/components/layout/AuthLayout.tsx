/**
 * AES MARKET — Layout Auth (pages connexion / inscription)
 */
import { Outlet, Link, Navigate } from 'react-router-dom'
import { useAuthStore } from '@store/index'

export default function AuthLayout() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)

  // Rediriger si déjà connecté
  if (isAuthenticated) return <Navigate to='/' replace />

  return (
    <div className='min-h-screen bg-gradient-to-br from-gray-50 to-primary-50 flex flex-col'>

      {/* ── Header minimal ───────────────── */}
      <header className='px-6 py-4'>
        <Link to='/' className='inline-flex items-center gap-2'>
          <div className='w-8 h-8 bg-primary-500 rounded-lg flex items-center justify-center text-white font-bold text-sm'>
            A
          </div>
          <span className='font-display font-bold text-gray-900 text-lg'>
            AES<span className='text-primary-500'>Market</span>
          </span>
        </Link>
      </header>

      {/* ── Contenu centré ───────────────── */}
      <div className='flex-1 flex items-center justify-center px-4 py-8'>
        <div className='w-full max-w-md'>
          <Outlet />
        </div>
      </div>

      {/* ── Bas de page minimal ──────────── */}
      <footer className='text-center text-xs text-gray-400 py-4 px-4'>
        © {new Date().getFullYear()} AES Market —{' '}
        <Link to='/confidentialite' className='hover:text-gray-600 underline'>Confidentialité</Link>
        {' · '}
        <Link to='/cgu' className='hover:text-gray-600 underline'>CGU</Link>
      </footer>
    </div>
  )
}
