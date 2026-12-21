/**
 * AES MARKET — Page 404
 */
import { Link, useNavigate } from 'react-router-dom'

export default function NotFoundPage() {
  const navigate = useNavigate()
  return (
    <div className='min-h-[80vh] flex flex-col items-center justify-center px-4 text-center'>
      <div className='text-8xl mb-6 select-none'>🗺️</div>
      <h1 className='text-5xl font-display font-bold text-gray-900 mb-3'>404</h1>
      <h2 className='text-2xl font-bold text-gray-700 mb-3'>Page introuvable</h2>
      <p className='text-gray-500 max-w-sm mb-8 text-sm'>
        La page que vous cherchez n'existe pas ou a été déplacée.
      </p>
      <div className='flex gap-3'>
        <button onClick={() => navigate(-1)} className='btn-secondary px-5 py-2.5'>
          ← Retour
        </button>
        <Link to='/' className='btn-primary px-5 py-2.5'>
          🏠 Accueil
        </Link>
      </div>
    </div>
  )
}
