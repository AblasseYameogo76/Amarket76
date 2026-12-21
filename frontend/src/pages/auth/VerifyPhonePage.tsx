/**
 * AES MARKET — Page Vérification Téléphone (OTP SMS)
 */
import React, { useState, useRef } from 'react'
import { Phone, CheckCircle, AlertCircle, RefreshCw } from 'lucide-react'
import toast from 'react-hot-toast'
import { authAPI } from '@api/client'
import { useAuthStore } from '@store/index'
import { Spinner } from '@components/ui/index'

export default function VerifyPhonePage() {
  const [phone, setPhone] = useState('')
  const [token, setToken] = useState('')
  const [code, setCode] = useState(['', '', '', '', '', ''])
  const [step, setStep] = useState<'phone' | 'otp'>('phone')
  const [loading, setLoading] = useState(false)
  const [verified, setVerified] = useState(false)
  const [error, setError] = useState('')
  const inputs = useRef<(HTMLInputElement | null)[]>([])
  const { user, fetchMe } = useAuthStore()

  const handleSendOTP = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const { data } = await authAPI.sendPhoneOTP(phone)
      setToken(data.token)
      setStep('otp')
      toast.success(`Code envoyé au ${phone}`)
      setTimeout(() => inputs.current[0]?.focus(), 100)
    } catch (err: any) {
      setError(err.response?.data?.error || 'Impossible d\'envoyer le SMS.')
    } finally {
      setLoading(false)
    }
  }

  const handleInput = (index: number, value: string) => {
    if (!/^\d*$/.test(value)) return
    const newCode = [...code]
    newCode[index] = value.slice(-1)
    setCode(newCode)
    setError('')
    if (value && index < 5) inputs.current[index + 1]?.focus()
    if (newCode.every((c) => c) && newCode.join('').length === 6) {
      handleVerify(newCode.join(''))
    }
  }

  const handleKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace' && !code[index] && index > 0) {
      inputs.current[index - 1]?.focus()
    }
  }

  const handleVerify = async (fullCode: string) => {
    setLoading(true)
    setError('')
    try {
      await authAPI.verifyPhoneOTP(token, fullCode)
      setVerified(true)
      await fetchMe()
      toast.success('Téléphone vérifié avec succès ✅')
    } catch (err: any) {
      setError(err.response?.data?.error || 'Code incorrect ou expiré.')
      setCode(['', '', '', '', '', ''])
      inputs.current[0]?.focus()
    } finally {
      setLoading(false)
    }
  }

  if (verified) {
    return (
      <div className='bg-white rounded-3xl shadow-card p-10 text-center max-w-sm mx-auto'>
        <div className='w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4'>
          <CheckCircle size={40} className='text-green-500' />
        </div>
        <h2 className='text-2xl font-display font-bold text-gray-900 mb-2'>Téléphone vérifié !</h2>
        <p className='text-gray-500 text-sm'>Votre numéro de téléphone a été confirmé.</p>
      </div>
    )
  }

  return (
    <div className='bg-white rounded-3xl shadow-card p-8 max-w-sm mx-auto'>
      <div className='text-center mb-6'>
        <div className='w-14 h-14 bg-primary-100 rounded-2xl flex items-center justify-center mx-auto mb-3'>
          <Phone size={28} className='text-primary-500' />
        </div>
        <h1 className='text-2xl font-display font-bold text-gray-900 mb-1'>
          {step === 'phone' ? 'Ajouter un numéro' : 'Code SMS reçu ?'}
        </h1>
        <p className='text-gray-400 text-sm'>
          {step === 'phone'
            ? 'Entrez votre numéro pour recevoir un code de vérification'
            : `Code envoyé au ${phone}`}
        </p>
      </div>

      {/* Étape 1 : saisie du numéro */}
      {step === 'phone' && (
        <form onSubmit={handleSendOTP} className='space-y-4'>
          <div>
            <label className='block text-sm font-medium text-gray-700 mb-1.5'>
              Numéro de téléphone
            </label>
            <div className='relative'>
              <Phone size={16} className='absolute left-3 top-1/2 -translate-y-1/2 text-gray-400' />
              <input
                type='tel'
                value={phone}
                onChange={(e) => { setPhone(e.target.value); setError('') }}
                placeholder='+225 07 00 00 00 00'
                required
                className='form-input pl-9'
              />
            </div>
            <p className='text-xs text-gray-400 mt-1'>Format international requis : +225XXXXXXXXXX</p>
          </div>

          {error && (
            <div className='flex items-center gap-2 text-red-500 text-sm'>
              <AlertCircle size={14} /> {error}
            </div>
          )}

          <button type='submit' disabled={loading || !phone}
            className='btn-primary w-full justify-center py-3'>
            {loading ? <><Spinner size='sm' /> Envoi en cours...</> : 'Envoyer le code SMS'}
          </button>
        </form>
      )}

      {/* Étape 2 : saisie du code OTP */}
      {step === 'otp' && (
        <div>
          <div className='flex justify-center gap-3 mb-4'>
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
                className={`w-11 h-13 text-center text-xl font-bold rounded-xl border-2 outline-none transition-all
                  ${digit ? 'border-primary-500 bg-primary-50 text-primary-700' : 'border-gray-200'}
                  ${error ? 'border-red-300 bg-red-50' : ''}
                  focus:border-primary-500`}
              />
            ))}
          </div>

          {error && (
            <div className='flex items-center justify-center gap-2 text-red-500 text-sm mb-3'>
              <AlertCircle size={14} /> {error}
            </div>
          )}

          <button
            onClick={() => handleVerify(code.join(''))}
            disabled={loading || code.some((c) => !c)}
            className='btn-primary w-full justify-center py-3 mb-3'>
            {loading ? <><Spinner size='sm' /> Vérification...</> : 'Confirmer'}
          </button>

          <div className='flex items-center justify-between text-sm'>
            <button onClick={() => { setStep('phone'); setCode(['','','','','','']); setError('') }}
              className='text-gray-400 hover:text-gray-600'>
              ← Changer le numéro
            </button>
            <button onClick={() => handleSendOTP({ preventDefault: () => {} } as any)}
              disabled={loading}
              className='flex items-center gap-1 text-primary-500 hover:text-primary-600'>
              <RefreshCw size={13} /> Renvoyer
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
