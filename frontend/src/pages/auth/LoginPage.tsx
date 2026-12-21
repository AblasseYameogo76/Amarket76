/**
 * AES MARKET — Page Connexion
 */
import React, { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Eye, EyeOff, Mail, Lock, AlertCircle } from 'lucide-react'
import { useAuthStore } from '@store/index'
import { Spinner } from '@components/ui/index'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()

  const { login, isLoading, error, clearError } = useAuthStore()

  // Message si session expirée
  const isExpired = searchParams.get('expired') === '1'

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    clearError()
    try {
      await login(email.trim().toLowerCase(), password)
      navigate('/', { replace: true })
    } catch {
      // Erreur gérée dans le store
    }
  }

  return (
    <div className='bg-white rounded-3xl shadow-card p-8'>

      {/* En-tête */}
      <div className='text-center mb-8'>
        <h1 className='text-3xl font-display font-bold text-gray-900 mb-1'>
          Bon retour ! 👋
        </h1>
        <p className='text-gray-500 text-sm'>
          Connectez-vous à votre compte AES Market
        </p>
      </div>

      {/* Alerte session expirée */}
      {isExpired && (
        <div className='flex items-center gap-2 bg-yellow-50 border border-yellow-200 text-yellow-700 rounded-xl p-3 mb-5 text-sm'>
          <AlertCircle size={16} />
          Votre session a expiré. Veuillez vous reconnecter.
        </div>
      )}

      {/* Erreur de connexion */}
      {error && (
        <div className='flex items-center gap-2 bg-red-50 border border-red-200 text-red-600 rounded-xl p-3 mb-5 text-sm'>
          <AlertCircle size={16} />
          {error}
        </div>
      )}

      {/* Formulaire */}
      <form onSubmit={handleSubmit} className='space-y-4'>
        {/* Email */}
        <div>
          <label className='block text-sm font-medium text-gray-700 mb-1.5'>
            Adresse email
          </label>
          <div className='relative'>
            <Mail size={18} className='absolute left-3 top-1/2 -translate-y-1/2 text-gray-400' />
            <input
              type='email'
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder='vous@email.com'
              required
              autoComplete='email'
              className='form-input pl-10'
            />
          </div>
        </div>

        {/* Mot de passe */}
        <div>
          <div className='flex items-center justify-between mb-1.5'>
            <label className='block text-sm font-medium text-gray-700'>
              Mot de passe
            </label>
            <Link to='/mot-de-passe-oublie'
              className='text-xs text-primary-500 hover:text-primary-600 font-medium'>
              Mot de passe oublié ?
            </Link>
          </div>
          <div className='relative'>
            <Lock size={18} className='absolute left-3 top-1/2 -translate-y-1/2 text-gray-400' />
            <input
              type={showPass ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder='••••••••'
              required
              autoComplete='current-password'
              className='form-input pl-10 pr-10'
            />
            <button
              type='button'
              onClick={() => setShowPass(!showPass)}
              className='absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600'>
              {showPass ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
        </div>

        {/* Bouton connexion */}
        <button
          type='submit'
          disabled={isLoading}
          className='btn-primary w-full justify-center py-3 mt-2'>
          {isLoading ? <><Spinner size='sm' /> Connexion...</> : 'Se connecter'}
        </button>
      </form>

      {/* Inscription */}
      <p className='text-center text-sm text-gray-500 mt-6'>
        Pas encore de compte ?{' '}
        <Link to='/register' className='text-primary-500 hover:text-primary-600 font-semibold'>
          Créer un compte gratuit
        </Link>
      </p>
    </div>
  )
}
