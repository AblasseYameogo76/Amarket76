/**
 * AES MARKET — Bannière Installation PWA (Étape 10)
 * Invite l'utilisateur à installer l'app sur son téléphone.
 */
import React, { useState, useEffect } from 'react'
import { X, Download, Smartphone } from 'lucide-react'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

export default function PWAInstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null)
  const [isVisible, setIsVisible]           = useState(false)
  const [isIOS, setIsIOS]                   = useState(false)

  useEffect(() => {
    // Détecter iOS (pas de beforeinstallprompt)
    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent)
    setIsIOS(ios)

    // Ne pas montrer si déjà installé ou refusé récemment
    const dismissed = localStorage.getItem('pwa_dismissed')
    if (dismissed) {
      const date = new Date(dismissed)
      const daysSince = (Date.now() - date.getTime()) / (1000 * 60 * 60 * 24)
      if (daysSince < 7) return
    }

    if (ios) {
      // Sur iOS, montrer après 3 secondes si pas en standalone
      const isStandalone = (window.navigator as any).standalone
      if (!isStandalone) {
        setTimeout(() => setIsVisible(true), 3000)
      }
      return
    }

    // Android / Desktop
    const handler = (e: Event) => {
      e.preventDefault()
      setDeferredPrompt(e as BeforeInstallPromptEvent)
      setTimeout(() => setIsVisible(true), 2000)
    }
    window.addEventListener('beforeinstallprompt', handler)
    return () => window.removeEventListener('beforeinstallprompt', handler)
  }, [])

  const handleInstall = async () => {
    if (!deferredPrompt) return
    await deferredPrompt.prompt()
    const choice = await deferredPrompt.userChoice
    if (choice.outcome === 'accepted') {
      setIsVisible(false)
    }
    setDeferredPrompt(null)
  }

  const handleDismiss = () => {
    setIsVisible(false)
    localStorage.setItem('pwa_dismissed', new Date().toISOString())
  }

  if (!isVisible) return null

  return (
    <div className='fixed bottom-4 left-4 right-4 sm:left-auto sm:right-4 sm:w-80
                    bg-white rounded-2xl shadow-2xl border border-gray-100 p-4 z-50
                    animate-slide-up'>
      <div className='flex items-start gap-3'>
        {/* Icône */}
        <div className='w-12 h-12 bg-primary-500 rounded-2xl flex items-center justify-center shrink-0'>
          <span className='text-2xl'>🛒</span>
        </div>

        {/* Contenu */}
        <div className='flex-1 min-w-0'>
          <p className='font-bold text-gray-900 text-sm'>Installer AES Market</p>
          <p className='text-xs text-gray-500 mt-0.5 leading-relaxed'>
            {isIOS
              ? 'Appuyez sur 📤 puis "Sur l\'écran d\'accueil"'
              : 'Accédez à vos annonces même hors connexion'
            }
          </p>

          {!isIOS && (
            <button
              onClick={handleInstall}
              className='mt-2 flex items-center gap-1.5 bg-primary-500 hover:bg-primary-600
                         text-white text-xs font-semibold px-3 py-1.5 rounded-lg transition-colors'>
              <Download size={13} /> Installer l'application
            </button>
          )}
        </div>

        {/* Fermer */}
        <button onClick={handleDismiss}
          className='text-gray-400 hover:text-gray-600 p-1 shrink-0'>
          <X size={16} />
        </button>
      </div>
    </div>
  )
}
