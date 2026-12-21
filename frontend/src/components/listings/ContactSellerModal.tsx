/**
 * AES MARKET — Modal Contacter le vendeur (Étape 5)
 * Démarre une conversation depuis la page d'une annonce.
 */
import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { X, Send, MessageCircle } from 'lucide-react'
import { useStartConversation } from '@hooks/useMessages'
import { useAuthStore } from '@store/index'
import { Spinner } from '@components/ui/index'

interface ContactSellerModalProps {
  isOpen:     boolean
  onClose:    () => void
  listingId:  string
  listingTitle: string
  sellerName: string
}

const QUICK_MESSAGES = [
  'Bonjour, est-ce que cet article est toujours disponible ?',
  'Bonjour, quel est votre dernier prix ?',
  'Bonjour, puis-je venir voir l\'article ?',
  'Bonjour, pouvez-vous me donner plus de détails ?',
]

export default function ContactSellerModal({
  isOpen, onClose, listingId, listingTitle, sellerName,
}: ContactSellerModalProps) {
  const [message, setMessage] = useState('')
  const navigate = useNavigate()
  const { isAuthenticated } = useAuthStore()
  const { mutate: startConv, isPending } = useStartConversation()

  const handleQuickMessage = (msg: string) => setMessage(msg)

  const handleSend = () => {
    if (!message.trim()) return
    if (!isAuthenticated) {
      navigate('/login')
      return
    }
    startConv(
      { listingId, message: message.trim() },
      {
        onSuccess: (res) => {
          onClose()
          navigate(`/messages/${res.data.id}`)
        },
      }
    )
  }

  if (!isOpen) return null

  return (
    <>
      {/* Overlay */}
      <div className='fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center p-4'
        onClick={onClose}>

        {/* Modal */}
        <div className='bg-white rounded-3xl w-full max-w-md shadow-2xl animate-slide-up'
          onClick={(e) => e.stopPropagation()}>

          {/* Header */}
          <div className='flex items-center justify-between p-5 border-b border-gray-100'>
            <div className='flex items-center gap-2'>
              <MessageCircle size={20} className='text-primary-500' />
              <h2 className='font-display font-bold text-gray-900'>Contacter {sellerName}</h2>
            </div>
            <button onClick={onClose} className='text-gray-400 hover:text-gray-600 transition-colors'>
              <X size={20} />
            </button>
          </div>

          <div className='p-5 space-y-4'>
            {/* Annonce concernée */}
            <div className='bg-gray-50 rounded-xl p-3'>
              <p className='text-xs text-gray-400 mb-0.5'>À propos de</p>
              <p className='text-sm font-semibold text-gray-800 line-clamp-2'>{listingTitle}</p>
            </div>

            {/* Messages rapides */}
            <div>
              <p className='text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2'>
                Messages rapides
              </p>
              <div className='space-y-1.5'>
                {QUICK_MESSAGES.map((msg) => (
                  <button
                    key={msg}
                    type='button'
                    onClick={() => handleQuickMessage(msg)}
                    className={`w-full text-left text-sm px-3 py-2 rounded-xl border transition-all
                      ${message === msg
                        ? 'border-primary-400 bg-primary-50 text-primary-700 font-medium'
                        : 'border-gray-200 hover:border-primary-200 text-gray-600'
                      }`}>
                    {msg}
                  </button>
                ))}
              </div>
            </div>

            {/* Message personnalisé */}
            <div>
              <label className='block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2'>
                Ou écrivez votre message
              </label>
              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                rows={3}
                placeholder='Votre message personnalisé...'
                maxLength={500}
                className='form-input resize-none text-sm'
              />
              <p className='text-xs text-gray-400 text-right mt-1'>{message.length}/500</p>
            </div>

            {/* Bouton envoyer */}
            <button
              onClick={handleSend}
              disabled={!message.trim() || isPending}
              className='btn-primary w-full justify-center py-3 disabled:opacity-50'>
              {isPending
                ? <><Spinner size='sm' /> Envoi...</>
                : <><Send size={16} /> Envoyer le message</>
              }
            </button>

            {!isAuthenticated && (
              <p className='text-center text-xs text-gray-400'>
                Vous serez redirigé vers la connexion
              </p>
            )}
          </div>
        </div>
      </div>
    </>
  )
}
