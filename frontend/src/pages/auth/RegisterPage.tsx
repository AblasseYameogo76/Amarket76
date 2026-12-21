/**
 * AES MARKET — Page Inscription
 */
import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Eye, EyeOff, Mail, Lock, User, Phone, AlertCircle, CheckCircle } from 'lucide-react'
import { useAuthStore } from '@store/index'
import { Spinner } from '@components/ui/index'

export default function RegisterPage() {
  const [form, setForm] = useState({
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    password: '',
    password_confirm: '',
    account_type: 'personal' as 'personal' | 'professional',
  })
  const [showPass, setShowPass] = useState(false)
  const [accepted, setAccepted] = useState(false)
  const navigate = useNavigate()
  const { register, isLoading, error, clearError } = useAuthStore()

  const set = (field: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    clearError()
    setForm((f) => ({ ...f, [field]: e.target.value }))
  }

  // Indicateur de force du mot de passe
  const passwordStrength = (() => {
    const p = form.password
    if (!p) return { label: '', color: '', width: '0%' }
    let score = 0
    if (p.length >= 8) score++
    if (/[A-Z]/.test(p)) score++
    if (/[0-9]/.test(p)) score++
    if (/[^A-Za-z0-9]/.test(p)) score++
    const map = [
      { label: 'Très faible', color: 'bg-red-500',    width: '25%' },
      { label: 'Faible',      color: 'bg-orange-500', width: '50%' },
      { label: 'Moyen',       color: 'bg-yellow-500', width: '75%' },
      { label: 'Fort',        color: 'bg-green-500',  width: '100%' },
    ]
    return map[score - 1] ?? map[0]
  })()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!accepted) return
    try {
      await register(form)
      navigate('/', { replace: true })
    } catch {
      // Erreur gérée dans le store
    }
  }

  return (
    <div className='bg-white rounded-3xl shadow-card p-8'>
      <div className='text-center mb-6'>
        <h1 className='text-3xl font-display font-bold text-gray-900 mb-1'>
          Créer un compte 🚀
        </h1>
        <p className='text-gray-500 text-sm'>
          Rejoignez des millions d'utilisateurs sur AES Market
        </p>
      </div>

      {error && (
        <div className='flex items-start gap-2 bg-red-50 border border-red-200 text-red-600 rounded-xl p-3 mb-4 text-sm'>
          <AlertCircle size={16} className='mt-0.5 shrink-0' />
          {error}
        </div>
      )}

      {/* Type de compte */}
      <div className='grid grid-cols-2 gap-2 mb-5 p-1 bg-gray-100 rounded-xl'>
        {(['personal', 'professional'] as const).map((type) => (
          <button key={type} type='button'
            onClick={() => setForm((f) => ({ ...f, account_type: type }))}
            className={`py-2 rounded-lg text-sm font-medium transition-all ${
              form.account_type === type
                ? 'bg-white text-primary-600 shadow-sm'
                : 'text-gray-500 hover:text-gray-700'
            }`}>
            {type === 'personal' ? '👤 Particulier' : '🏢 Professionnel'}
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit} className='space-y-4'>
        {/* Nom & Prénom */}
        <div className='grid grid-cols-2 gap-3'>
          <div>
            <label className='block text-sm font-medium text-gray-700 mb-1.5'>Prénom</label>
            <div className='relative'>
              <User size={16} className='absolute left-3 top-1/2 -translate-y-1/2 text-gray-400' />
              <input type='text' value={form.first_name} onChange={set('first_name')}
                placeholder='Kouassi' required className='form-input pl-9 text-sm' />
            </div>
          </div>
          <div>
            <label className='block text-sm font-medium text-gray-700 mb-1.5'>Nom</label>
            <input type='text' value={form.last_name} onChange={set('last_name')}
              placeholder='Ake' required className='form-input text-sm' />
          </div>
        </div>

        {/* Email */}
        <div>
          <label className='block text-sm font-medium text-gray-700 mb-1.5'>Email</label>
          <div className='relative'>
            <Mail size={16} className='absolute left-3 top-1/2 -translate-y-1/2 text-gray-400' />
            <input type='email' value={form.email} onChange={set('email')}
              placeholder='vous@email.com' required autoComplete='email'
              className='form-input pl-9 text-sm' />
          </div>
        </div>

        {/* Téléphone */}
        <div>
          <label className='block text-sm font-medium text-gray-700 mb-1.5'>
            Téléphone <span className='text-gray-400 font-normal'>(optionnel)</span>
          </label>
          <div className='relative'>
            <Phone size={16} className='absolute left-3 top-1/2 -translate-y-1/2 text-gray-400' />
            <input type='tel' value={form.phone} onChange={set('phone')}
              placeholder='+225 07 00 00 00 00' className='form-input pl-9 text-sm' />
          </div>
        </div>

        {/* Mot de passe */}
        <div>
          <label className='block text-sm font-medium text-gray-700 mb-1.5'>Mot de passe</label>
          <div className='relative'>
            <Lock size={16} className='absolute left-3 top-1/2 -translate-y-1/2 text-gray-400' />
            <input type={showPass ? 'text' : 'password'} value={form.password}
              onChange={set('password')} placeholder='Min. 8 caractères'
              required minLength={8} autoComplete='new-password'
              className='form-input pl-9 pr-10 text-sm' />
            <button type='button' onClick={() => setShowPass(!showPass)}
              className='absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600'>
              {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
          {/* Jauge de force */}
          {form.password && (
            <div className='mt-1.5'>
              <div className='h-1 bg-gray-200 rounded-full overflow-hidden'>
                <div className={`h-full rounded-full transition-all ${passwordStrength.color}`}
                  style={{ width: passwordStrength.width }} />
              </div>
              <p className='text-xs text-gray-400 mt-1'>{passwordStrength.label}</p>
            </div>
          )}
        </div>

        {/* Confirmation mot de passe */}
        <div>
          <label className='block text-sm font-medium text-gray-700 mb-1.5'>Confirmer le mot de passe</label>
          <div className='relative'>
            <Lock size={16} className='absolute left-3 top-1/2 -translate-y-1/2 text-gray-400' />
            <input type={showPass ? 'text' : 'password'} value={form.password_confirm}
              onChange={set('password_confirm')} placeholder='Répétez le mot de passe'
              required autoComplete='new-password' className='form-input pl-9 pr-10 text-sm' />
            {form.password_confirm && (
              <span className='absolute right-3 top-1/2 -translate-y-1/2'>
                {form.password === form.password_confirm
                  ? <CheckCircle size={16} className='text-green-500' />
                  : <AlertCircle size={16} className='text-red-400' />}
              </span>
            )}
          </div>
        </div>

        {/* CGU */}
        <label className='flex items-start gap-2.5 cursor-pointer'>
          <input type='checkbox' checked={accepted} onChange={(e) => setAccepted(e.target.checked)}
            className='mt-0.5 w-4 h-4 rounded accent-primary-500' />
          <span className='text-xs text-gray-500 leading-relaxed'>
            J'accepte les{' '}
            <Link to='/cgu' target='_blank' className='text-primary-500 underline'>Conditions d'utilisation</Link>
            {' '}et la{' '}
            <Link to='/confidentialite' target='_blank' className='text-primary-500 underline'>Politique de confidentialité</Link>
            {' '}d'AES Market.
          </span>
        </label>

        <button type='submit' disabled={isLoading || !accepted}
          className='btn-primary w-full justify-center py-3'>
          {isLoading ? <><Spinner size='sm' /> Création du compte...</> : 'Créer mon compte gratuit'}
        </button>
      </form>

      <p className='text-center text-sm text-gray-500 mt-5'>
        Déjà un compte ?{' '}
        <Link to='/login' className='text-primary-500 hover:text-primary-600 font-semibold'>
          Se connecter
        </Link>
      </p>
    </div>
  )
}
