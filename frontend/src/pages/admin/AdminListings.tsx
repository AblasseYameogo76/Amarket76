/**
 * AES MARKET — Admin : Modération des annonces (Étape 8)
 */
import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { CheckCircle, XCircle, Trash2, Eye, Clock, AlertCircle } from 'lucide-react'
import toast from 'react-hot-toast'
import { apiClient } from '@api/client'
import { PageSpinner } from '@components/ui/index'

export default function AdminListings() {
  const queryClient = useQueryClient()
  const [rejectModal, setRejectModal] = useState<{ id: string; title: string } | null>(null)
  const [rejectReason, setRejectReason] = useState('')

  const { data, isLoading } = useQuery({
    queryKey: ['admin-pending'],
    queryFn: async () => {
      const { data } = await apiClient.get('/listings/admin/pending/')
      return data
    },
    refetchInterval: 30000,
  })

  const approveMutation = useMutation({
    mutationFn: (id: string) => apiClient.post(`/listings/admin/${id}/approve/`),
    onSuccess: (_, id) => {
      toast.success('Annonce approuvée ✅')
      queryClient.invalidateQueries({ queryKey: ['admin-pending'] })
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] })
    },
    onError: () => toast.error('Erreur lors de l\'approbation.'),
  })

  const rejectMutation = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      apiClient.post(`/listings/admin/${id}/reject/`, { reason }),
    onSuccess: () => {
      toast.success('Annonce rejetée.')
      setRejectModal(null)
      setRejectReason('')
      queryClient.invalidateQueries({ queryKey: ['admin-pending'] })
    },
    onError: () => toast.error('Erreur lors du rejet.'),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiClient.delete(`/listings/admin/${id}/delete/`),
    onSuccess: () => {
      toast.success('Annonce supprimée.')
      queryClient.invalidateQueries({ queryKey: ['admin-pending'] })
    },
    onError: () => toast.error('Erreur lors de la suppression.'),
  })

  if (isLoading) return <PageSpinner />

  const listings = data?.results || []

  return (
    <div className='max-w-6xl mx-auto px-4 py-8'>

      <div className='flex items-center justify-between mb-6'>
        <div>
          <h1 className='text-2xl font-display font-bold text-gray-900'>
            Modération des annonces
          </h1>
          <p className='text-sm text-gray-500 mt-0.5 flex items-center gap-1.5'>
            <Clock size={14} />
            {data?.pagination?.count || 0} annonce{(data?.pagination?.count || 0) > 1 ? 's' : ''} en attente
          </p>
        </div>
        <Link to='/admin' className='btn-ghost border border-gray-200 py-2 px-4 text-sm'>
          ← Dashboard
        </Link>
      </div>

      {listings.length === 0 ? (
        <div className='bg-white rounded-2xl p-16 text-center shadow-card'>
          <CheckCircle size={48} className='text-green-400 mx-auto mb-4' />
          <h3 className='text-xl font-bold text-gray-700 mb-2'>Aucune annonce en attente</h3>
          <p className='text-gray-400 text-sm'>Toutes les annonces ont été traitées.</p>
        </div>
      ) : (
        <div className='space-y-4'>
          {listings.map((listing: any) => (
            <div key={listing.id}
              className='bg-white rounded-2xl p-5 shadow-card flex gap-4 items-start'>

              {/* Image */}
              <div className='w-24 h-20 rounded-xl overflow-hidden bg-gray-100 shrink-0'>
                {listing.cover_image
                  ? <img src={listing.cover_image} alt='' className='w-full h-full object-cover' />
                  : <div className='w-full h-full flex items-center justify-center text-2xl'>📦</div>
                }
              </div>

              {/* Infos */}
              <div className='flex-1 min-w-0'>
                <div className='flex items-start justify-between gap-2 mb-1'>
                  <h3 className='font-semibold text-gray-900 text-sm truncate'>
                    {listing.title}
                  </h3>
                  <span className='text-xs text-gray-400 shrink-0'>
                    {listing.reference_number}
                  </span>
                </div>
                <p className='text-primary-500 font-bold text-sm'>{listing.formatted_price}</p>
                <div className='flex flex-wrap gap-3 mt-1 text-xs text-gray-400'>
                  <span>📍 {listing.city}, {listing.country}</span>
                  <span>📂 {listing.category_name}</span>
                  <span>👤 {listing.seller?.full_name}</span>
                  <span>🕐 {new Date(listing.created_at).toLocaleDateString('fr-FR')}</span>
                </div>
              </div>

              {/* Actions */}
              <div className='flex flex-col gap-2 shrink-0'>
                <Link to={`/annonces/${listing.slug}`} target='_blank'
                  className='btn-ghost border border-gray-200 py-1.5 px-3 text-xs flex items-center gap-1'>
                  <Eye size={13} /> Voir
                </Link>
                <button
                  onClick={() => approveMutation.mutate(listing.id)}
                  disabled={approveMutation.isPending}
                  className='flex items-center gap-1 bg-green-500 hover:bg-green-600
                             text-white text-xs font-semibold py-1.5 px-3 rounded-xl transition-colors'>
                  <CheckCircle size={13} /> Approuver
                </button>
                <button
                  onClick={() => setRejectModal({ id: listing.id, title: listing.title })}
                  className='flex items-center gap-1 bg-red-100 hover:bg-red-200
                             text-red-600 text-xs font-semibold py-1.5 px-3 rounded-xl transition-colors'>
                  <XCircle size={13} /> Rejeter
                </button>
                <button
                  onClick={() => {
                    if (confirm(`Supprimer "${listing.title}" définitivement ?`)) {
                      deleteMutation.mutate(listing.id)
                    }
                  }}
                  className='flex items-center gap-1 text-gray-400 hover:text-red-500
                             text-xs py-1 transition-colors'>
                  <Trash2 size={13} /> Supprimer
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal de rejet */}
      {rejectModal && (
        <div className='fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4'>
          <div className='bg-white rounded-2xl p-6 w-full max-w-md shadow-2xl'>
            <h2 className='font-bold text-gray-900 mb-1 flex items-center gap-2'>
              <AlertCircle size={18} className='text-red-500' /> Rejeter l'annonce
            </h2>
            <p className='text-sm text-gray-500 mb-4 truncate'>
              « {rejectModal.title} »
            </p>
            <div>
              <label className='block text-sm font-medium text-gray-700 mb-1.5'>
                Raison du rejet <span className='text-red-400'>*</span>
              </label>
              <textarea
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                rows={3}
                placeholder='Expliquez pourquoi cette annonce est rejetée...'
                className='form-input resize-none text-sm'
              />
            </div>
            <div className='flex gap-3 mt-4'>
              <button
                onClick={() => { setRejectModal(null); setRejectReason('') }}
                className='btn-ghost border border-gray-200 flex-1 py-2.5 text-sm'>
                Annuler
              </button>
              <button
                onClick={() => rejectMutation.mutate({ id: rejectModal.id, reason: rejectReason })}
                disabled={!rejectReason.trim() || rejectMutation.isPending}
                className='flex-1 bg-red-500 hover:bg-red-600 text-white font-semibold
                           py-2.5 px-4 rounded-xl text-sm transition-colors disabled:opacity-50'>
                Confirmer le rejet
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
