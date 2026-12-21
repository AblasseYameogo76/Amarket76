/**
 * AES MARKET — Mes annonces
 */
import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Edit2, Trash2, Eye, Heart, TrendingUp, PauseCircle, CheckCircle, Clock } from 'lucide-react'
import toast from 'react-hot-toast'
import { listingsAPI } from '@api/client'
import { PageSpinner } from '@components/ui/index'
import type { Listing } from '@types/index'

const STATUS_CONFIG: Record<string, { label: string; color: string; icon: React.ReactNode }> = {
  active:   { label: 'Active',       color: 'badge-success', icon: <CheckCircle size={12} /> },
  pending:  { label: 'En attente',   color: 'badge-warning', icon: <Clock size={12} /> },
  paused:   { label: 'En pause',     color: 'badge-primary', icon: <PauseCircle size={12} /> },
  draft:    { label: 'Brouillon',    color: 'bg-gray-100 text-gray-500', icon: <Edit2 size={12} /> },
  sold:     { label: 'Vendu',        color: 'bg-blue-100 text-blue-600', icon: <CheckCircle size={12} /> },
  expired:  { label: 'Expirée',      color: 'badge-error', icon: <Clock size={12} /> },
  rejected: { label: 'Rejetée',      color: 'badge-error', icon: null },
}

export default function MyListingsPage() {
  const queryClient = useQueryClient()
  const [statusFilter, setStatusFilter] = useState<string>('')

  const { data, isLoading } = useQuery({
    queryKey: ['my-listings'],
    queryFn: () => listingsAPI.getMyListings(),
    select: (res) => res.data,
  })

  const deleteMutation = useMutation({
    mutationFn: (slug: string) => listingsAPI.delete(slug),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-listings'] })
      toast.success('Annonce supprimée.')
    },
    onError: () => toast.error('Erreur lors de la suppression.'),
  })

  const handleDelete = (slug: string, title: string) => {
    if (confirm(`Supprimer "${title}" ?`)) deleteMutation.mutate(slug)
  }

  if (isLoading) return <PageSpinner />

  const listings: Listing[] = data?.results || []
  const filtered = statusFilter ? listings.filter((l) => l.status === statusFilter) : listings

  // Stats
  const stats = {
    total: listings.length,
    active: listings.filter((l) => l.status === 'active').length,
    totalViews: listings.reduce((sum, l) => sum + l.views_count, 0),
    totalFavs: listings.reduce((sum, l) => sum + l.favorites_count, 0),
  }

  return (
    <div className='max-w-5xl mx-auto px-4 py-8'>

      {/* En-tête */}
      <div className='flex items-center justify-between mb-6'>
        <div>
          <h1 className='text-2xl font-display font-bold text-gray-900'>Mes annonces</h1>
          <p className='text-sm text-gray-500 mt-0.5'>{stats.total} annonce{stats.total > 1 ? 's' : ''} au total</p>
        </div>
        <Link to='/annonces/publier' className='btn-primary py-2.5 px-5'>
          <Plus size={18} /> Nouvelle annonce
        </Link>
      </div>

      {/* Stats rapides */}
      <div className='grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6'>
        {[
          { label: 'Annonces actives', value: stats.active,       icon: <CheckCircle size={20} className='text-green-500' /> },
          { label: 'Total annonces',   value: stats.total,        icon: <TrendingUp size={20} className='text-primary-500' /> },
          { label: 'Vues totales',     value: stats.totalViews,   icon: <Eye size={20} className='text-blue-500' /> },
          { label: 'Favoris totaux',   value: stats.totalFavs,    icon: <Heart size={20} className='text-red-400' /> },
        ].map(({ label, value, icon }) => (
          <div key={label} className='bg-white rounded-2xl p-4 shadow-card flex items-center gap-3'>
            {icon}
            <div>
              <p className='text-2xl font-bold text-gray-800'>{value}</p>
              <p className='text-xs text-gray-400'>{label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Filtres par statut */}
      <div className='flex gap-2 flex-wrap mb-4'>
        {[{ value: '', label: 'Toutes' }, ...Object.entries(STATUS_CONFIG).map(([v, c]) => ({ value: v, label: c.label }))].map(({ value, label }) => (
          <button key={value}
            onClick={() => setStatusFilter(value)}
            className={`px-3 py-1.5 rounded-xl text-sm font-medium transition-all ${
              statusFilter === value
                ? 'bg-primary-500 text-white'
                : 'bg-white border border-gray-200 text-gray-600 hover:border-primary-300'
            }`}>
            {label}
          </button>
        ))}
      </div>

      {/* Liste des annonces */}
      {filtered.length === 0 ? (
        <div className='bg-white rounded-2xl p-12 text-center shadow-card'>
          <span className='text-5xl mb-4 block'>📭</span>
          <h3 className='text-lg font-semibold text-gray-700 mb-2'>Aucune annonce</h3>
          <p className='text-gray-400 text-sm mb-6'>
            {statusFilter ? `Aucune annonce avec le statut "${STATUS_CONFIG[statusFilter]?.label}".` : 'Publiez votre première annonce !'}
          </p>
          <Link to='/annonces/publier' className='btn-primary py-2 px-6'>
            <Plus size={16} /> Publier une annonce
          </Link>
        </div>
      ) : (
        <div className='space-y-3'>
          {filtered.map((listing) => {
            const statusCfg = STATUS_CONFIG[listing.status] || STATUS_CONFIG.draft
            return (
              <div key={listing.id}
                className='bg-white rounded-2xl p-4 shadow-card flex gap-4 items-start hover:shadow-card-hover transition-shadow'>

                {/* Image */}
                <div className='w-20 h-16 sm:w-24 sm:h-20 shrink-0 rounded-xl overflow-hidden bg-gray-100'>
                  {listing.cover_image ? (
                    <img src={listing.cover_image} alt={listing.title} className='w-full h-full object-cover' />
                  ) : (
                    <div className='w-full h-full flex items-center justify-center text-2xl text-gray-300'>📦</div>
                  )}
                </div>

                {/* Infos */}
                <div className='flex-1 min-w-0'>
                  <div className='flex items-start justify-between gap-2'>
                    <div>
                      <Link to={`/annonces/${listing.slug}`}
                        className='font-semibold text-gray-900 hover:text-primary-600 transition-colors text-sm sm:text-base line-clamp-1'>
                        {listing.title}
                      </Link>
                      <p className='text-primary-500 font-bold mt-0.5'>{listing.formatted_price}</p>
                    </div>
                    <span className={`badge ${statusCfg.color} shrink-0 flex items-center gap-1`}>
                      {statusCfg.icon} {statusCfg.label}
                    </span>
                  </div>

                  <div className='flex items-center gap-4 mt-2 text-xs text-gray-400'>
                    <span className='flex items-center gap-1'><Eye size={12} />{listing.views_count} vues</span>
                    <span className='flex items-center gap-1'><Heart size={12} />{listing.favorites_count}</span>
                    <span>{new Date(listing.created_at).toLocaleDateString('fr-FR')}</span>
                  </div>
                </div>

                {/* Actions */}
                <div className='flex flex-col sm:flex-row gap-2 shrink-0'>
                  <Link to={`/annonces/${listing.slug}/modifier`}
                    className='btn-ghost border border-gray-200 py-1.5 px-3 text-xs'>
                    <Edit2 size={13} /> Modifier
                  </Link>
                  <button
                    onClick={() => handleDelete(listing.slug, listing.title)}
                    className='btn-ghost border border-red-100 text-red-400 hover:bg-red-50 py-1.5 px-3 text-xs'>
                    <Trash2 size={13} /> Supprimer
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
