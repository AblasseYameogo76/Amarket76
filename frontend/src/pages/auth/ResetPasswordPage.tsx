/**
 * AES MARKET — Page Réinitialisation Mot de Passe
 * Accessible via le lien reçu par email (token + code)
 */
import React, { useState } from 'react'
import { useSearchParams, useNavigate, Link } from 'react-router-dom'
import { Eye, EyeOff, Lock, CheckCircle, AlertCircle } from 'lucide-react'
import { authAPI } from '@api/client'
import { Spinner } from '@components/ui/index'

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const token = searchParams.get('token') || ''

  const [form, setForm] = useState({ code: '', new_password: '', new_password_confirm: '' })
  const [showPass, setShowPass] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  const set = (field: string) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm((f) => ({ ...f, [field]: e.target.value }))
    setError('')
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (form.new_password !== form.new_password_confirm) {
      setError('Les mots de passe ne correspondent pas.')
      return
    }
    if (form.new_password.length < 8) {
      setError('Le mot de passe doit contenir au moins 8 caractères.')
      return
    }

    setLoading(true)
    try {
      await authAPI.resetPassword({ token, ...form })
      setSuccess(true)
      setTimeout(() => navigate('/login'), 2500)
    } catch (err: any) {
      setError(err.response?.data?.error || 'Lien invalide ou expiré. Faites une nouvelle demande.')
    } finally {
      setLoading(false)
    }
  }

  if (!token) {
    return (
      <div className='bg-white rounded-3xl shadow-card p-8 text-center'>
        <AlertCircle size={40} className='text-red-400 mx-auto mb-3' />
        <h2 className='text-xl font-bold text-gray-800 mb-2'>Lien invalide</h2>
        <p className='text-gray-500 text-sm mb-4'>Ce lien est invalide ou a expiré.</p>
        <Link to='/mot-de-passe-oublie' className='btn-primary px-5 py-2.5'>
          Faire une nouvelle demande
        </Link>
      </div>
    )
  }

  if (success) {
    return (
      <div className='bg-white rounded-3xl shadow-card p-10 text-center'>
        <div className='w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4'>
          <CheckCircle size={32} className='text-green-500' />
        </div>
        <h2 className='text-2xl font-display font-bold text-gray-900 mb-2'>Mot de passe modifié !</h2>
        <p className='text-gray-500 text-sm'>Redirection vers la connexion...</p>
      </div>
    )
  }

  return (
    <div className='bg-white rounded-3xl shadow-card p-8'>
      <div className='text-center mb-6'>
        <div className='w-14 h-14 bg-primary-100 rounded-2xl flex items-center justify-center mx-auto mb-3'>
          <Lock size={28} className='text-primary-500' />
        </div>
        <h1 className='text-2xl font-display font-bold text-gray-900 mb-1'>
          Nouveau mot de passe
        </h1>
        <p className='text-gray-400 text-sm'>Entrez le code reçu par email et votre nouveau mot de passe.</p>
      </div>

      {error && (
        <div className='flex items-center gap-2 bg-red-50 border border-red-200 text-red-600 rounded-xl p-3 mb-4 text-sm'>
          <AlertCircle size={15} /> {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className='space-y-4'>
        {/* Code OTP */}
        <div>
          <label className='block text-sm font-medium text-gray-700 mb-1.5'>
            Code reçu par email
          </label>
          <input
            type='text'
            inputMode='numeric'
            value={form.code}
            onChange={set('code')}
            placeholder='123456'
            maxLength={6}
            required
            className='form-input text-center text-xl tracking-widest font-bold'
          />
        </div>

        {/* Nouveau mot de passe */}
        <div>
          <label className='block text-sm font-medium text-gray-700 mb-1.5'>Nouveau mot de passe</label>
          <div className='relative'>
            <Lock size={16} className='absolute left-3 top-1/2 -translate-y-1/2 text-gray-400' />
            <input
              type={showPass ? 'text' : 'password'}
              value={form.new_password}
              onChange={set('new_password')}
              placeholder='Min. 8 caractères'
              required minLength={8}
              className='form-input pl-9 pr-10'
            />
            <button type='button' onClick={() => setShowPass(!showPass)}
              className='absolute right-3 top-1/2 -translate-y-1/2 text-gray-400'>
              {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </div>

        {/* Confirmer */}
        <div>
          <label className='block text-sm font-medium text-gray-700 mb-1.5'>Confirmer le mot de passe</label>
          <div className='relative'>
            <Lock size={16} className='absolute left-3 top-1/2 -translate-y-1/2 text-gray-400' />
            <input
              type={showPass ? 'text' : 'password'}
              value={form.new_password_confirm}
              onChange={set('new_password_confirm')}
              placeholder='Répétez le mot de passe'
              required
              className='form-input pl-9 pr-10'
            />
            {form.new_password_confirm && (
              <span className='absolute right-3 top-1/2 -translate-y-1/2'>
                {form.new_password === form.new_password_confirm
                  ? <CheckCircle size={16} className='text-green-500' />
                  : <AlertCircle size={16} className='text-red-400' />}
              </span>
            )}
          </div>
        </div>

        <button type='submit' disabled={loading}
          className='btn-primary w-full justify-center py-3 mt-2'>
          {loading ? <><Spinner size='sm' /> Enregistrement...</> : 'Enregistrer le nouveau mot de passe'}
        </button>
      </form>

      <p className='text-center text-sm mt-4'>
        <Link to='/login' className='text-gray-400 hover:text-gray-600'>← Retour à la connexion</Link>
      </p>
    </div>
  )
}
