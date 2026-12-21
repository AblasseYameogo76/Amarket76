/**
 * AES MARKET — Page Mot de passe oublié
 */
import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { Mail, CheckCircle, AlertCircle, ArrowLeft } from 'lucide-react'
import { authAPI } from '@api/client'
import { Spinner } from '@components/ui/index'

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [step, setStep] = useState<'form' | 'sent'>('form')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await authAPI.requestPasswordReset(email.trim().toLowerCase())
      setStep('sent')
    } catch {
      setError('Une erreur est survenue. Veuillez réessayer.')
    } finally {
      setLoading(false)
    }
  }

  if (step === 'sent') {
    return (
      <div className='bg-white rounded-3xl shadow-card p-8 text-center'>
        <div className='w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4'>
          <CheckCircle size={32} className='text-green-500' />
        </div>
        <h2 className='text-2xl font-display font-bold text-gray-900 mb-2'>Email envoyé !</h2>
        <p className='text-gray-500 text-sm mb-6'>
          Si l'adresse <strong>{email}</strong> est associée à un compte, vous recevrez
          un code de réinitialisation dans quelques minutes.
        </p>
        <p className='text-xs text-gray-400 mb-6'>
          Vérifiez aussi votre dossier spam ou courrier indésirable.
        </p>
        <Link to='/login' className='btn-primary w-full justify-center'>
          Retour à la connexion
        </Link>
      </div>
    )
  }

  return (
    <div className='bg-white rounded-3xl shadow-card p-8'>
      <Link to='/login' className='inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700 mb-6'>
        <ArrowLeft size={16} /> Retour
      </Link>

      <div className='mb-6'>
        <h1 className='text-3xl font-display font-bold text-gray-900 mb-1'>
          Mot de passe oublié ? 🔑
        </h1>
        <p className='text-gray-500 text-sm'>
          Entrez votre email pour recevoir un lien de réinitialisation.
        </p>
      </div>

      {error && (
        <div className='flex items-center gap-2 bg-red-50 border border-red-200 text-red-600 rounded-xl p-3 mb-4 text-sm'>
          <AlertCircle size={16} /> {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className='space-y-4'>
        <div>
          <label className='block text-sm font-medium text-gray-700 mb-1.5'>Adresse email</label>
          <div className='relative'>
            <Mail size={18} className='absolute left-3 top-1/2 -translate-y-1/2 text-gray-400' />
            <input type='email' value={email} onChange={(e) => setEmail(e.target.value)}
              placeholder='vous@email.com' required autoComplete='email'
              className='form-input pl-10' />
          </div>
        </div>
        <button type='submit' disabled={loading} className='btn-primary w-full justify-center py-3'>
          {loading ? <><Spinner size='sm' /> Envoi en cours...</> : 'Envoyer le lien'}
        </button>
      </form>
    </div>
  )
}
