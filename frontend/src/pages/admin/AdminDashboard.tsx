/**
 * AES MARKET — Dashboard Administrateur (Étape 8)
 * Statistiques globales de la plateforme.
 */
import React from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  Users, Package, AlertTriangle, MessageCircle,
  TrendingUp, CheckCircle, Clock, DollarSign,
} from 'lucide-react'
import { apiClient } from '@api/client'
import { PageSpinner } from '@components/ui/index'

export default function AdminDashboard() {
  const { data, isLoading } = useQuery({
    queryKey: ['admin-dashboard'],
    queryFn: async () => {
      const { data } = await apiClient.get('/listings/admin/dashboard/')
      return data
    },
    refetchInterval: 60000,
  })

  if (isLoading) return <PageSpinner />

  const stats = [
    {
      label:     'Utilisateurs',
      value:     data?.users?.total?.toLocaleString('fr-FR'),
      sub:       `+${data?.users?.new_7d} cette semaine`,
      icon:      <Users size={22} className='text-blue-500' />,
      bg:        'bg-blue-50',
      link:      '/admin/utilisateurs',
    },
    {
      label:     'Annonces actives',
      value:     data?.listings?.active?.toLocaleString('fr-FR'),
      sub:       `${data?.listings?.pending} en attente`,
      icon:      <Package size={22} className='text-green-500' />,
      bg:        'bg-green-50',
      link:      '/admin/annonces',
    },
    {
      label:     'Signalements ouverts',
      value:     data?.reports?.open,
      sub:       `${data?.reports?.resolved} résolus`,
      icon:      <AlertTriangle size={22} className='text-red-500' />,
      bg:        'bg-red-50',
      link:      '/admin/signalements',
      urgent:    data?.reports?.open > 0,
    },
    {
      label:     'Messages (7j)',
      value:     data?.messages?.new_7d?.toLocaleString('fr-FR'),
      sub:       `${data?.messages?.total?.toLocaleString('fr-FR')} au total`,
      icon:      <MessageCircle size={22} className='text-purple-500' />,
      bg:        'bg-purple-50',
    },
    {
      label:     'Revenus totaux',
      value:     `${Number(data?.revenue?.total || 0).toLocaleString('fr-FR')} XOF`,
      sub:       `${Number(data?.revenue?.last_30d || 0).toLocaleString('fr-FR')} XOF ce mois`,
      icon:      <DollarSign size={22} className='text-amber-500' />,
      bg:        'bg-amber-50',
      link:      '/admin/paiements',
    },
    {
      label:     'Utilisateurs Premium',
      value:     data?.users?.premium,
      sub:       `sur ${data?.users?.total} total`,
      icon:      <TrendingUp size={22} className='text-primary-500' />,
      bg:        'bg-primary-50',
    },
  ]

  return (
    <div className='max-w-7xl mx-auto px-4 py-8'>

      {/* En-tête */}
      <div className='flex items-center justify-between mb-8'>
        <div>
          <h1 className='text-2xl font-display font-bold text-gray-900'>
            Dashboard Administration
          </h1>
          <p className='text-sm text-gray-500 mt-0.5'>Vue d'ensemble de la plateforme AES Market</p>
        </div>
        <div className='flex gap-2'>
          <Link to='/admin/annonces' className='btn-secondary py-2 px-4 text-sm'>
            <Clock size={15} /> Annonces en attente
            {data?.listings?.pending > 0 && (
              <span className='ml-1.5 bg-primary-500 text-white text-xs rounded-full px-1.5 py-0.5'>
                {data.listings.pending}
              </span>
            )}
          </Link>
          <Link to='/admin/signalements' className='btn-primary py-2 px-4 text-sm'>
            <AlertTriangle size={15} /> Signalements
            {data?.reports?.open > 0 && (
              <span className='ml-1.5 bg-white text-primary-500 text-xs rounded-full px-1.5 py-0.5 font-bold'>
                {data.reports.open}
              </span>
            )}
          </Link>
        </div>
      </div>

      {/* Cartes stats */}
      <div className='grid grid-cols-2 lg:grid-cols-3 gap-4 mb-8'>
        {stats.map(({ label, value, sub, icon, bg, link, urgent }) => {
          const Card = (
            <div className={`bg-white rounded-2xl p-5 shadow-card
              ${urgent ? 'ring-2 ring-red-400' : ''}
              ${link ? 'hover:shadow-card-hover transition-shadow cursor-pointer' : ''}`}>
              <div className={`w-10 h-10 rounded-xl ${bg} flex items-center justify-center mb-3`}>
                {icon}
              </div>
              <p className='text-2xl font-bold text-gray-900'>{value ?? '—'}</p>
              <p className='text-sm font-medium text-gray-700 mt-0.5'>{label}</p>
              <p className='text-xs text-gray-400 mt-1'>{sub}</p>
            </div>
          )
          return link
            ? <Link key={label} to={link}>{Card}</Link>
            : <div key={label}>{Card}</div>
        })}
      </div>

      {/* Grille inférieure */}
      <div className='grid grid-cols-1 lg:grid-cols-2 gap-6'>

        {/* Inscriptions (7 derniers jours) */}
        <div className='bg-white rounded-2xl p-6 shadow-card'>
          <h2 className='font-bold text-gray-900 mb-4'>
            Inscriptions — 7 derniers jours
          </h2>
          <div className='flex items-end gap-2 h-32'>
            {(data?.charts?.registrations || []).map((day: any) => {
              const max = Math.max(...(data?.charts?.registrations || []).map((d: any) => d.count), 1)
              const height = Math.round((day.count / max) * 100)
              return (
                <div key={day.date} className='flex-1 flex flex-col items-center gap-1'>
                  <span className='text-xs text-gray-500 font-medium'>{day.count}</span>
                  <div
                    className='w-full bg-primary-500 rounded-t-lg transition-all'
                    style={{ height: `${Math.max(height, 4)}%` }}
                  />
                  <span className='text-xs text-gray-400'>
                    {new Date(day.date).toLocaleDateString('fr-FR', { weekday: 'short' })}
                  </span>
                </div>
              )
            })}
          </div>
        </div>

        {/* Top catégories */}
        <div className='bg-white rounded-2xl p-6 shadow-card'>
          <h2 className='font-bold text-gray-900 mb-4'>Top catégories</h2>
          <div className='space-y-3'>
            {(data?.charts?.top_categories || []).slice(0, 6).map((cat: any, i: number) => {
              const max = data?.charts?.top_categories?.[0]?.count || 1
              const pct = Math.round((cat.count / max) * 100)
              return (
                <div key={cat['category__name']} className='flex items-center gap-3'>
                  <span className='text-lg w-6'>{cat['category__icon']}</span>
                  <div className='flex-1'>
                    <div className='flex justify-between text-sm mb-1'>
                      <span className='font-medium text-gray-700'>{cat['category__name']}</span>
                      <span className='text-gray-400'>{cat.count.toLocaleString('fr-FR')}</span>
                    </div>
                    <div className='h-1.5 bg-gray-100 rounded-full overflow-hidden'>
                      <div
                        className='h-full bg-primary-400 rounded-full'
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Annonces par statut */}
        <div className='bg-white rounded-2xl p-6 shadow-card'>
          <h2 className='font-bold text-gray-900 mb-4'>Annonces par statut</h2>
          <div className='space-y-2'>
            {(data?.listings?.by_status || []).map((item: any) => {
              const colors: Record<string, string> = {
                active:   'bg-green-500',
                pending:  'bg-yellow-500',
                paused:   'bg-blue-400',
                sold:     'bg-purple-500',
                expired:  'bg-gray-400',
                rejected: 'bg-red-400',
                draft:    'bg-gray-300',
              }
              const labels: Record<string, string> = {
                active: 'Active', pending: 'En attente', paused: 'En pause',
                sold: 'Vendu', expired: 'Expirée', rejected: 'Rejetée', draft: 'Brouillon',
              }
              return (
                <div key={item.status} className='flex items-center justify-between'>
                  <div className='flex items-center gap-2'>
                    <div className={`w-3 h-3 rounded-full ${colors[item.status] || 'bg-gray-300'}`} />
                    <span className='text-sm text-gray-700'>{labels[item.status] || item.status}</span>
                  </div>
                  <span className='text-sm font-bold text-gray-800'>
                    {item.count.toLocaleString('fr-FR')}
                  </span>
                </div>
              )
            })}
          </div>
        </div>

        {/* Top villes */}
        <div className='bg-white rounded-2xl p-6 shadow-card'>
          <h2 className='font-bold text-gray-900 mb-4'>Top villes</h2>
          <div className='space-y-2'>
            {(data?.charts?.top_cities || []).map((city: any, i: number) => (
              <div key={city.city} className='flex items-center justify-between'>
                <div className='flex items-center gap-2'>
                  <span className='text-xs text-gray-400 w-4 font-bold'>{i + 1}</span>
                  <span className='text-sm text-gray-700'>📍 {city.city}</span>
                </div>
                <span className='text-sm font-bold text-gray-800'>
                  {city.count.toLocaleString('fr-FR')}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
