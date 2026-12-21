/**
 * AES MARKET — Page Notifications complète (Étape 9)
 */
import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bell, CheckCheck, Trash2, Check, Star } from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'
import { fr } from 'date-fns/locale'
import {
  useNotifications, useMarkAllRead,
  useMarkRead, useDeleteNotification,
  useCategorySubscriptions, useUnsubscribeCategory,
  useRecommendations,
} from '@hooks/useNotifications'
import ListingCard from '@components/listings/ListingCard'
import { PageSpinner } from '@components/ui/index'
import type { AppNotification } from '@hooks/useNotifications'
import type { Listing } from '@types/index'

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

export default function NotificationsPage() {
  const [tab, setTab] = useState<'all' | 'unread' | 'subscriptions' | 'recommendations'>('all')
  const navigate      = useNavigate()

  const { data, isLoading }       = useNotifications()
  const { data: subs = [] }       = useCategorySubscriptions()
  const { data: recoData }        = useRecommendations()
  const markAllRead               = useMarkAllRead()
  const markRead                  = useMarkRead()
  const deleteNotif               = useDeleteNotification()
  const unsubscribe               = useUnsubscribeCategory()

  if (isLoading) return <PageSpinner />

  const notifications = data?.results || []
  const displayed     = tab === 'unread'
    ? notifications.filter((n) => !n.is_read)
    : notifications

  const handleNotifClick = (notif: AppNotification) => {
    if (!notif.is_read) markRead.mutate(notif.id)
    if (notif.action_url) navigate(notif.action_url)
  }

  return (
    <div className='max-w-3xl mx-auto px-4 py-8'>

      {/* En-tête */}
      <div className='flex items-center justify-between mb-6'>
        <div>
          <h1 className='text-2xl font-display font-bold text-gray-900 flex items-center gap-2'>
            <Bell size={22} className='text-primary-500' /> Notifications
          </h1>
          {data?.unread_count ? (
            <p className='text-sm text-gray-500 mt-0.5'>
              {data.unread_count} non lue{data.unread_count > 1 ? 's' : ''}
            </p>
          ) : null}
        </div>
        {data?.unread_count ? (
          <button onClick={() => markAllRead.mutate()}
            className='btn-ghost border border-gray-200 py-2 px-4 text-sm flex items-center gap-1.5'>
            <CheckCheck size={15} /> Tout marquer comme lu
          </button>
        ) : null}
      </div>

      {/* Tabs */}
      <div className='flex gap-1 mb-5 bg-gray-100 rounded-xl p-1 overflow-x-auto'>
        {[
          { key: 'all',             label: '🔔 Toutes' },
          { key: 'unread',          label: `🔴 Non lues${data?.unread_count ? ` (${data.unread_count})` : ''}` },
          { key: 'subscriptions',   label: `📂 Abonnements (${subs.length})` },
          { key: 'recommendations', label: '✨ Pour vous' },
        ].map(({ key, label }) => (
          <button key={key} onClick={() => setTab(key as any)}
            className={`px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-all
              ${tab === key ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}>
            {label}
          </button>
        ))}
      </div>

      {/* ── Onglet Notifications ─────────────── */}
      {(tab === 'all' || tab === 'unread') && (
        <div className='space-y-2'>
          {displayed.length === 0 ? (
            <div className='bg-white rounded-2xl p-12 text-center shadow-card'>
              <Bell size={40} className='text-gray-200 mx-auto mb-3' />
              <p className='text-gray-500 font-medium'>
                {tab === 'unread' ? 'Aucune notification non lue' : 'Aucune notification'}
              </p>
            </div>
          ) : (
            displayed.map((notif) => (
              <div key={notif.id}
                onClick={() => handleNotifClick(notif)}
                className={`bg-white rounded-2xl p-4 shadow-card flex items-start gap-3
                           cursor-pointer hover:shadow-card-hover transition-all
                           ${!notif.is_read ? 'border-l-4 border-primary-400' : ''}`}>
                {/* Icône */}
                <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 text-lg
                  ${!notif.is_read ? 'bg-primary-100' : 'bg-gray-100'}`}>
                  {NOTIF_ICONS[notif.notif_type] || '📢'}
                </div>

                {/* Contenu */}
                <div className='flex-1 min-w-0'>
                  <p className={`text-sm ${!notif.is_read ? 'font-semibold text-gray-900' : 'text-gray-700'}`}>
                    {notif.title}
                  </p>
                  <p className='text-xs text-gray-500 mt-0.5 line-clamp-2'>{notif.body}</p>
                  <p className='text-xs text-gray-400 mt-1'>
                    {formatDistanceToNow(new Date(notif.created_at), { addSuffix: true, locale: fr })}
                  </p>
                </div>

                {/* Actions */}
                <div className='flex items-center gap-1 shrink-0'>
                  {!notif.is_read && (
                    <button onClick={(e) => { e.stopPropagation(); markRead.mutate(notif.id) }}
                      className='p-1.5 text-primary-400 hover:text-primary-600 transition-colors'
                      title='Marquer comme lu'>
                      <Check size={14} />
                    </button>
                  )}
                  <button onClick={(e) => { e.stopPropagation(); deleteNotif.mutate(notif.id) }}
                    className='p-1.5 text-gray-300 hover:text-red-400 transition-colors'
                    title='Supprimer'>
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* ── Onglet Abonnements ───────────────── */}
      {tab === 'subscriptions' && (
        <div className='space-y-3'>
          {subs.length === 0 ? (
            <div className='bg-white rounded-2xl p-12 text-center shadow-card'>
              <Star size={40} className='text-gray-200 mx-auto mb-3' />
              <p className='text-gray-500 font-medium mb-2'>Aucun abonnement</p>
              <p className='text-gray-400 text-sm'>
                Abonnez-vous à des catégories depuis la page annonces
                pour recevoir des alertes automatiques.
              </p>
            </div>
          ) : (
            subs.map((sub) => (
              <div key={sub.id}
                className='bg-white rounded-2xl p-4 shadow-card flex items-center gap-3'>
                <span className='text-2xl'>{sub.category_icon}</span>
                <div className='flex-1 min-w-0'>
                  <p className='font-semibold text-gray-900 text-sm'>{sub.category_name}</p>
                  <div className='flex flex-wrap gap-2 mt-1 text-xs text-gray-400'>
                    {sub.city && <span>📍 {sub.city}</span>}
                    {sub.max_price && (
                      <span>Max : {Number(sub.max_price).toLocaleString('fr-FR')} XOF</span>
                    )}
                    {sub.keywords && <span>🔑 {sub.keywords}</span>}
                  </div>
                </div>
                <button
                  onClick={() => unsubscribe.mutate(sub.category)}
                  className='text-xs text-red-400 hover:text-red-600 border border-red-200
                             hover:bg-red-50 px-3 py-1.5 rounded-lg transition-all'>
                  Se désabonner
                </button>
              </div>
            ))
          )}
        </div>
      )}

      {/* ── Onglet Recommandations ───────────── */}
      {tab === 'recommendations' && (
        <div>
          {!recoData?.results?.length ? (
            <div className='bg-white rounded-2xl p-12 text-center shadow-card'>
              <span className='text-5xl mb-3 block'>✨</span>
              <p className='text-gray-500 font-medium mb-1'>Pas encore de recommandations</p>
              <p className='text-gray-400 text-sm'>
                Ajoutez des annonces en favoris ou abonnez-vous à des catégories.
              </p>
            </div>
          ) : (
            <>
              {recoData.personalized && (
                <p className='text-sm text-gray-500 mb-4 flex items-center gap-1.5'>
                  ✨ Sélection personnalisée basée sur vos favoris et abonnements
                </p>
              )}
              <div className='grid grid-cols-2 sm:grid-cols-3 gap-4'>
                {recoData.results.map((listing: Listing) => (
                  <ListingCard key={listing.id} listing={listing} />
                ))}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  )
}
