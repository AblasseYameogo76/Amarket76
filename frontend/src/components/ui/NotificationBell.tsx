/**
 * AES MARKET — Cloche de notifications (Étape 9)
 * Badge de compteur + dropdown des notifications récentes.
 */
import React, { useState, useRef, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bell, Check, Trash2, CheckCheck } from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'
import { fr } from 'date-fns/locale'
import {
  useNotifications,
  useMarkAllRead,
  useMarkRead,
  useDeleteNotification,
} from '@hooks/useNotifications'
import type { AppNotification } from '@hooks/useNotifications'

const NOTIF_ICONS: Record<string, string> = {
  new_message:      '💬',
  listing_approved: '✅',
  listing_rejected: '❌',
  listing_expired:  '⏰',
  new_offer:        '💰',
  favorite_listing: '❤️',
  price_drop:       '📉',
  system:           '📢',
}

export default function NotificationBell() {
  const [isOpen, setIsOpen] = useState(false)
  const containerRef        = useRef<HTMLDivElement>(null)
  const navigate            = useNavigate()

  const { data }          = useNotifications()
  const markAllRead       = useMarkAllRead()
  const markRead          = useMarkRead()
  const deleteNotif       = useDeleteNotification()

  const notifications  = data?.results || []
  const unreadCount    = data?.unread_count || 0

  // Fermer au clic extérieur
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (!containerRef.current?.contains(e.target as Node)) setIsOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  const handleClick = (notif: AppNotification) => {
    if (!notif.is_read) markRead.mutate(notif.id)
    if (notif.action_url) {
      navigate(notif.action_url)
      setIsOpen(false)
    }
  }

  return (
    <div ref={containerRef} className='relative'>

      {/* Bouton cloche */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className='relative btn-ghost p-2'>
        <Bell size={20} className={unreadCount > 0 ? 'text-primary-500' : 'text-gray-500'} />
        {unreadCount > 0 && (
          <span className='absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] bg-red-500
                           text-white text-xs font-bold rounded-full flex items-center justify-center px-1'>
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {/* Dropdown */}
      {isOpen && (
        <div className='absolute right-0 top-full mt-2 w-80 bg-white rounded-2xl shadow-xl
                        border border-gray-100 z-50 overflow-hidden animate-slide-up'>

          {/* Header */}
          <div className='flex items-center justify-between px-4 py-3 border-b border-gray-100'>
            <h3 className='font-bold text-gray-900 text-sm flex items-center gap-2'>
              <Bell size={15} /> Notifications
              {unreadCount > 0 && (
                <span className='badge badge-error text-xs'>{unreadCount}</span>
              )}
            </h3>
            {unreadCount > 0 && (
              <button
                onClick={() => markAllRead.mutate()}
                className='text-xs text-primary-500 hover:text-primary-600 flex items-center gap-1 font-medium'>
                <CheckCheck size={13} /> Tout lire
              </button>
            )}
          </div>

          {/* Liste */}
          <div className='max-h-96 overflow-y-auto'>
            {notifications.length === 0 ? (
              <div className='flex flex-col items-center justify-center py-10 text-center'>
                <Bell size={32} className='text-gray-200 mb-2' />
                <p className='text-gray-400 text-sm'>Aucune notification</p>
              </div>
            ) : (
              notifications.map((notif) => (
                <div key={notif.id}
                  className={`flex items-start gap-3 px-4 py-3 border-b border-gray-50 group
                    hover:bg-gray-50 transition-colors cursor-pointer
                    ${!notif.is_read ? 'bg-primary-50/50' : ''}`}
                  onClick={() => handleClick(notif)}>

                  {/* Icône */}
                  <div className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 text-base
                    ${!notif.is_read ? 'bg-primary-100' : 'bg-gray-100'}`}>
                    {NOTIF_ICONS[notif.notif_type] || '📢'}
                  </div>

                  {/* Contenu */}
                  <div className='flex-1 min-w-0'>
                    <p className={`text-sm leading-snug ${!notif.is_read ? 'font-semibold text-gray-900' : 'text-gray-700'}`}>
                      {notif.title}
                    </p>
                    <p className='text-xs text-gray-500 line-clamp-2 mt-0.5'>{notif.body}</p>
                    <p className='text-xs text-gray-400 mt-1'>
                      {formatDistanceToNow(new Date(notif.created_at), { addSuffix: true, locale: fr })}
                    </p>
                  </div>

                  {/* Actions */}
                  <div className='flex flex-col gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0'>
                    {!notif.is_read && (
                      <button
                        onClick={(e) => { e.stopPropagation(); markRead.mutate(notif.id) }}
                        className='p-1 text-primary-400 hover:text-primary-600'
                        title='Marquer comme lu'>
                        <Check size={13} />
                      </button>
                    )}
                    <button
                      onClick={(e) => { e.stopPropagation(); deleteNotif.mutate(notif.id) }}
                      className='p-1 text-gray-300 hover:text-red-400'
                      title='Supprimer'>
                      <Trash2 size={13} />
                    </button>
                  </div>

                  {/* Point non lu */}
                  {!notif.is_read && (
                    <div className='w-2 h-2 bg-primary-500 rounded-full shrink-0 mt-1.5' />
                  )}
                </div>
              ))
            )}
          </div>

          {/* Footer */}
          {notifications.length > 0 && (
            <div className='px-4 py-3 border-t border-gray-100 text-center'>
              <button
                onClick={() => { navigate('/notifications'); setIsOpen(false) }}
                className='text-xs text-primary-500 hover:text-primary-600 font-medium'>
                Voir toutes les notifications →
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
