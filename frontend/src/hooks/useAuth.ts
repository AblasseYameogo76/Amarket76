/**
 * AES MARKET — Hook useAuth
 * Centralise toutes les actions d'authentification avec gestion d'état.
 * Utilise le store Zustand pour l'état global.
 */
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { useAuthStore } from '@store/index'
import { authAPI } from '@api/client'

// ─── Hook principal ────────────────────────────────────────────────────────
export function useAuth() {
  const store = useAuthStore()
  const navigate = useNavigate()

  /**
   * Connexion — redirige vers l'accueil en cas de succès
   */
  const login = async (email: string, password: string) => {
    try {
      await store.login(email, password)
      toast.success('Connexion réussie ! Bienvenue 👋')
      navigate('/', { replace: true })
    } catch {
      // L'erreur est déjà dans store.error
    }
  }

  /**
   * Inscription — stocke le token de vérification + redirige
   */
  const register = async (data: {
    email: string
    first_name: string
    last_name: string
    password: string
    password_confirm: string
    phone?: string
    account_type?: 'personal' | 'professional'
  }) => {
    try {
      await store.register(data)
      toast.success('Compte créé ! Vérifiez votre email 📧')
      navigate('/verifier-email', { replace: true })
    } catch {
      // L'erreur est déjà dans store.error
    }
  }

  /**
   * Déconnexion — redirige vers la page de connexion
   */
  const logout = async () => {
    await store.logout()
    toast.success('Déconnexion réussie.')
    navigate('/login', { replace: true })
  }

  return {
    // État
    user:            store.user,
    isAuthenticated: store.isAuthenticated,
    isLoading:       store.isLoading,
    error:           store.error,

    // Actions
    login,
    register,
    logout,
    clearError: store.clearError,
    fetchMe:    store.fetchMe,
    updateUser: store.updateUser,
  }
}

// ─── Hook vérification email ───────────────────────────────────────────────
export function useEmailVerification() {
  const [loading, setLoading] = useState(false)
  const [error, setError]     = useState('')
  const [success, setSuccess] = useState(false)
  const { fetchMe } = useAuthStore()

  const verify = async (token: string, code: string) => {
    setLoading(true)
    setError('')
    try {
      await authAPI.verifyEmail(token, code)
      await fetchMe()
      setSuccess(true)
      localStorage.removeItem('verify_email_token')
      return true
    } catch (err: any) {
      const msg = err.response?.data?.error || 'Code incorrect ou expiré.'
      setError(msg)
      return false
    } finally {
      setLoading(false)
    }
  }

  const resend = async () => {
    setLoading(true)
    setError('')
    try {
      await authAPI.resendVerification()
      toast.success('Nouveau code envoyé !')
      return true
    } catch {
      toast.error('Erreur lors de l\'envoi. Réessayez.')
      return false
    } finally {
      setLoading(false)
    }
  }

  return { loading, error, success, verify, resend }
}

// ─── Hook vérification téléphone ──────────────────────────────────────────
export function usePhoneVerification() {
  const [loading, setLoading]   = useState(false)
  const [error, setError]       = useState('')
  const [token, setToken]       = useState('')
  const [step, setStep]         = useState<'phone' | 'otp'>('phone')
  const [verified, setVerified] = useState(false)
  const { fetchMe } = useAuthStore()

  const sendOTP = async (phone: string) => {
    setLoading(true)
    setError('')
    try {
      const { data } = await authAPI.sendPhoneOTP(phone)
      setToken(data.token)
      setStep('otp')
      toast.success(`Code SMS envoyé au ${phone}`)
      return true
    } catch (err: any) {
      setError(err.response?.data?.error || 'Impossible d\'envoyer le SMS.')
      return false
    } finally {
      setLoading(false)
    }
  }

  const verifyOTP = async (code: string) => {
    setLoading(true)
    setError('')
    try {
      await authAPI.verifyPhoneOTP(token, code)
      await fetchMe()
      setVerified(true)
      toast.success('Téléphone vérifié ✅')
      return true
    } catch (err: any) {
      setError(err.response?.data?.error || 'Code incorrect.')
      return false
    } finally {
      setLoading(false)
    }
  }

  const reset = () => {
    setStep('phone')
    setToken('')
    setError('')
  }

  return { loading, error, token, step, verified, sendOTP, verifyOTP, reset }
}

// ─── Hook réinitialisation mot de passe ───────────────────────────────────
export function usePasswordReset() {
  const [loading, setLoading] = useState(false)
  const [error, setError]     = useState('')
  const [sent, setSent]       = useState(false)
  const [done, setDone]       = useState(false)

  const requestReset = async (email: string) => {
    setLoading(true)
    setError('')
    try {
      await authAPI.requestPasswordReset(email)
      setSent(true)
      return true
    } catch {
      // Toujours afficher succès (anti-énumération)
      setSent(true)
      return true
    } finally {
      setLoading(false)
    }
  }

  const confirmReset = async (token: string, code: string, newPassword: string, confirmPassword: string) => {
    if (newPassword !== confirmPassword) {
      setError('Les mots de passe ne correspondent pas.')
      return false
    }
    if (newPassword.length < 8) {
      setError('Le mot de passe doit contenir au moins 8 caractères.')
      return false
    }
    setLoading(true)
    setError('')
    try {
      await authAPI.resetPassword({
        token,
        code,
        new_password: newPassword,
        new_password_confirm: confirmPassword,
      })
      setDone(true)
      toast.success('Mot de passe réinitialisé avec succès !')
      return true
    } catch (err: any) {
      const msg = err.response?.data?.error || 'Lien invalide ou expiré.'
      setError(msg)
      return false
    } finally {
      setLoading(false)
    }
  }

  return { loading, error, sent, done, requestReset, confirmReset }
}

// ─── Hook changement de mot de passe ──────────────────────────────────────
export function useChangePassword() {
  const [loading, setLoading] = useState(false)
  const [error, setError]     = useState('')

  const changePassword = async (oldPassword: string, newPassword: string, confirmPassword: string) => {
    if (newPassword !== confirmPassword) {
      setError('Les mots de passe ne correspondent pas.')
      return false
    }
    setLoading(true)
    setError('')
    try {
      await authAPI.changePassword({
        old_password: oldPassword,
        new_password: newPassword,
        new_password_confirm: confirmPassword,
      })
      toast.success('Mot de passe modifié avec succès !')
      return true
    } catch (err: any) {
      const msg = err.response?.data?.errors?.old_password?.[0]
        || err.response?.data?.message
        || 'Erreur lors du changement de mot de passe.'
      setError(msg)
      return false
    } finally {
      setLoading(false)
    }
  }

  return { loading, error, changePassword }
}
