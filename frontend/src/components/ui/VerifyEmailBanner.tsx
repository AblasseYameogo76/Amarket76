/**
 * AES MARKET — Bannière de rappel vérification email
 * Affichée en haut de page si l'email n'est pas encore vérifié.
 */
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Mail, X, RefreshCw } from 'lucide-react'
import toast from 'react-hot-toast'
import { authAPI } from '@api/client'
import { useAuthStore } from '@store/index'

export default function VerifyEmailBanner() {
  const { user, isAuthenticated } = useAuthStore()
  const [dismissed, setDismissed] = useState(false)
  const [sending, setSending] = useState(false)

  // Afficher uniquement si connecté et email non vérifié
  if (!isAuthenticated || !user || user.email_verified || dismissed) {
    return null
  }

  const handleResend = async () => {
    setSending(true)
    try {
      await authAPI.resendVerification()
      toast.success('Email de vérification envoyé !')
    } catch {
      toast.error('Erreur. Réessayez dans quelques instants.')
    } finally {
      setSending(false)
    }
  }

  return (
    <div className='bg-amber-50 border-b border-amber-200'>
      <div className='max-w-6xl mx-auto px-4 py-2.5 flex items-center justify-between gap-3'>

        <div className='flex items-center gap-2 text-sm text-amber-800 flex-1 min-w-0'>
          <Mail size={15} className='text-amber-600 shrink-0' />
          <span className='truncate'>
            <strong>Vérifiez votre email</strong> — Un code a été envoyé à{' '}
            <span className='font-medium'>{user.email}</span>
          </span>
        </div>

        <div className='flex items-center gap-2 shrink-0'>
          {/* Lien vérifier */}
          <Link
            to='/verifier-email'
            className='text-xs font-semibold text-amber-700 hover:text-amber-900
                       bg-amber-100 hover:bg-amber-200 px-3 py-1.5 rounded-lg transition-colors'>
            Vérifier maintenant
          </Link>

          {/* Renvoyer */}
          <button
            onClick={handleResend}
            disabled={sending}
            className='text-xs text-amber-600 hover:text-amber-800 flex items-center gap-1 transition-colors'>
            {sending
              ? <><RefreshCw size={12} className='animate-spin' /> Envoi...</>
              : <><RefreshCw size={12} /> Renvoyer</>
            }
          </button>

          {/* Fermer */}
          <button
            onClick={() => setDismissed(true)}
            className='text-amber-400 hover:text-amber-700 transition-colors p-1'>
            <X size={14} />
          </button>
        </div>

      </div>
    </div>
  )
}
