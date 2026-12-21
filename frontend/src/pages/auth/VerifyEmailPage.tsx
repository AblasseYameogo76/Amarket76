/**
 * AES MARKET — Page Vérification Email
 * L'utilisateur saisit le code OTP reçu par email après l'inscription.
 */
import React, { useState, useRef, useEffect } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { CheckCircle, Mail, RefreshCw, AlertCircle } from 'lucide-react'
import toast from 'react-hot-toast'
import { authAPI } from '@api/client'
import { useAuthStore } from '@store/index'
import { Spinner } from '@components/ui/index'

export default function VerifyEmailPage() {
  const [code, setCode] = useState(['', '', '', '', '', ''])
  const [token, setToken] = useState('')
  const [loading, setLoading] = useState(false)
  const [resending, setResending] = useState(false)
  const [verified, setVerified] = useState(false)
  const [error, setError] = useState('')
  const inputs = useRef<(HTMLInputElement | null)[]>([])
  const navigate = useNavigate()
  const { user, fetchMe } = useAuthStore()

  // Récupérer le token depuis l'URL ou le localStorage
  useEffect(() => {
    const storedToken = localStorage.getItem('verify_email_token') || ''
    setToken(storedToken)
  }, [])

  // Navigation automatique entre les cases
  const handleInput = (index: number, value: string) => {
    if (!/^\d*$/.test(value)) return
    const newCode = [...code]
    newCode[index] = value.slice(-1)
    setCode(newCode)
    setError('')

    if (value && index < 5) {
      inputs.current[index + 1]?.focus()
    }

    // Soumettre automatiquement quand les 6 chiffres sont saisis
    if (newCode.every((c) => c !== '') && newCode.join('').length === 6) {
      handleVerify(newCode.join(''))
    }
  }

  const handleKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace' && !code[index] && index > 0) {
      inputs.current[index - 1]?.focus()
    }
  }

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault()
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6)
    if (pasted.length === 6) {
      const newCode = pasted.split('')
      setCode(newCode)
      inputs.current[5]?.focus()
      handleVerify(pasted)
    }
  }

  const handleVerify = async (fullCode: string) => {
    if (!token) {
      setError('Token manquant. Renvoyez un email de vérification.')
      return
    }
    setLoading(true)
    setError('')
    try {
      await authAPI.verifyEmail(token, fullCode)
      setVerified(true)
      localStorage.removeItem('verify_email_token')
      await fetchMe()
      toast.success('Email vérifié avec succès ! 🎉')
      setTimeout(() => navigate('/'), 2000)
    } catch (err: any) {
      const msg = err.response?.data?.error || 'Code incorrect ou expiré.'
      setError(msg)
      setCode(['', '', '', '', '', ''])
      inputs.current[0]?.focus()
    } finally {
      setLoading(false)
    }
  }

  const handleResend = async () => {
    setResending(true)
    try {
      await authAPI.resendVerification()
      toast.success('Un nouveau code a été envoyé à ' + user?.email)
      setCode(['', '', '', '', '', ''])
      setError('')
      inputs.current[0]?.focus()
    } catch {
      toast.error('Erreur lors de l\'envoi. Réessayez.')
    } finally {
      setResending(false)
    }
  }

  if (verified) {
    return (
      <div className='bg-white rounded-3xl shadow-card p-10 text-center'>
        <div className='w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-5'>
          <CheckCircle size={40} className='text-green-500' />
        </div>
        <h2 className='text-2xl font-display font-bold text-gray-900 mb-2'>Email vérifié ! ✅</h2>
        <p className='text-gray-500 text-sm mb-1'>Votre adresse email a été confirmée.</p>
        <p className='text-gray-400 text-xs'>Redirection en cours...</p>
      </div>
    )
  }

  return (
    <div className='bg-white rounded-3xl shadow-card p-8'>
      {/* En-tête */}
      <div className='text-center mb-8'>
        <div className='w-16 h-16 bg-primary-100 rounded-2xl flex items-center justify-center mx-auto mb-4'>
          <Mail size={32} className='text-primary-500' />
        </div>
        <h1 className='text-2xl font-display font-bold text-gray-900 mb-1'>
          Vérifiez votre email
        </h1>
        <p className='text-gray-500 text-sm'>
          Un code à 6 chiffres a été envoyé à
        </p>
        <p className='font-semibold text-gray-800 text-sm mt-1'>
          {user?.email || 'votre adresse email'}
        </p>
      </div>

      {/* Saisie OTP */}
      <div className='flex justify-center gap-3 mb-6' onPaste={handlePaste}>
        {code.map((digit, i) => (
          <input
            key={i}
            ref={(el) => { inputs.current[i] = el }}
            type='text'
            inputMode='numeric'
            maxLength={1}
            value={digit}
            onChange={(e) => handleInput(i, e.target.value)}
            onKeyDown={(e) => handleKeyDown(i, e)}
            className={`w-12 h-14 text-center text-xl font-bold rounded-xl border-2 outline-none transition-all
              ${digit ? 'border-primary-500 bg-primary-50 text-primary-700' : 'border-gray-200'}
              ${error ? 'border-red-300 bg-red-50' : ''}
              focus:border-primary-500 focus:bg-primary-50`}
            autoFocus={i === 0}
          />
        ))}
      </div>

      {/* Erreur */}
      {error && (
        <div className='flex items-center justify-center gap-2 text-red-500 text-sm mb-4'>
          <AlertCircle size={15} /> {error}
        </div>
      )}

      {/* Bouton valider */}
      <button
        onClick={() => handleVerify(code.join(''))}
        disabled={loading || code.some((c) => !c)}
        className='btn-primary w-full justify-center py-3 mb-4'>
        {loading ? <><Spinner size='sm' /> Vérification...</> : 'Confirmer le code'}
      </button>

      {/* Renvoyer */}
      <div className='text-center'>
        <p className='text-sm text-gray-400 mb-2'>Vous n'avez pas reçu le code ?</p>
        <button
          onClick={handleResend}
          disabled={resending}
          className='inline-flex items-center gap-2 text-primary-500 hover:text-primary-600 text-sm font-medium transition-colors'>
          {resending ? <Spinner size='sm' /> : <RefreshCw size={14} />}
          Renvoyer le code
        </button>
      </div>

      <p className='text-center text-xs text-gray-400 mt-4'>
        Vérifiez aussi votre dossier <strong>spam</strong>.
      </p>
    </div>
  )
}
