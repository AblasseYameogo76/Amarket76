/**
 * AES MARKET — Admin : Signalements (Étape 8)
 */
import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { CheckCircle, Flag, Trash2, Eye } from 'lucide-react'
import toast from 'react-hot-toast'
import { apiClient } from '@api/client'
import { PageSpinner } from '@components/ui/index'

const REASON_LABELS: Record<string, string> = {
  spam:           '📢 Spam',
  fraud:          '🚨 Arnaque',
  prohibited:     '🚫 Article interdit',
  inappropriate:  '⚠️ Contenu inapproprié',
  duplicate:      '🔁 Doublon',
  wrong_category: '📂 Mauvaise catégorie',
  other:          '❓ Autre',
}

export default function AdminReports() {
  const queryClient  = useQueryClient()
  const [tab, setTab] = useState<'open' | 'resolved'>('open')

  const { data, isLoading } = useQuery({
    queryKey: ['admin-reports', tab],
    queryFn: async () => {
      const { data } = await apiClient.get('/listings/admin/reports/', {
        params: { resolved: tab === 'resolved' },
      })
      return data
    },
  })

  const resolveMutation = useMutation({
    mutationFn: (id: number) => apiClient.post(`/listings/admin/reports/${id}/resolve/`),
    onSuccess: () => {
      toast.success('Signalement résolu.')
      queryClient.invalidateQueries({ queryKey: ['admin-reports'] })
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] })
    },
    onError: () => toast.error('Erreur.'),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiClient.delete(`/listings/admin/${id}/delete/`),
    onSuccess: () => {
      toast.success('Annonce supprimée.')
      queryClient.invalidateQueries({ queryKey: ['admin-reports'] })
    },
  })

  if (isLoading) return <PageSpinner />
  const reports = data?.results || []

  return (
    <div className='max-w-5xl mx-auto px-4 py-8'>
      <div className='flex items-center justify-between mb-6'>
        <div>
          <h1 className='text-2xl font-display font-bold text-gray-900 flex items-center gap-2'>
            <Flag size={22} className='text-red-500' /> Signalements
          </h1>
          <p className='text-sm text-gray-500 mt-0.5'>{reports.length} signalement{reports.length > 1 ? 's' : ''}</p>
        </div>
        <Link to='/admin' className='btn-ghost border border-gray-200 py-2 px-4 text-sm'>
          ← Dashboard
        </Link>
      </div>

      {/* Tabs */}
      <div className='flex gap-1 mb-5 bg-gray-100 rounded-xl p-1 w-fit'>
        {(['open', 'resolved'] as const).map((t) => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-5 py-2 rounded-lg text-sm font-medium transition-all
              ${tab === t ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}>
            {t === 'open' ? '🔴 Ouverts' : '✅ Résolus'}
          </button>
        ))}
      </div>

      {reports.length === 0 ? (
        <div className='bg-white rounded-2xl p-12 text-center shadow-card'>
          <CheckCircle size={40} className='text-green-400 mx-auto mb-3' />
          <p className='text-gray-500'>Aucun signalement {tab === 'open' ? 'ouvert' : 'résolu'}.</p>
        </div>
      ) : (
        <div className='space-y-3'>
          {reports.map((report: any) => (
            <div key={report.id}
              className='bg-white rounded-2xl p-5 shadow-card'>
              <div className='flex items-start justify-between gap-4'>
                <div className='flex-1 min-w-0'>
                  {/* Raison */}
                  <div className='flex items-center gap-2 mb-2'>
                    <span className='badge badge-error text-xs'>
                      {REASON_LABELS[report.reason] || report.reason}
                    </span>
                    <span className='text-xs text-gray-400'>
                      {new Date(report.created_at).toLocaleDateString('fr-FR')}
                    </span>
                  </div>

                  {/* Annonce */}
                  <p className='font-semibold text-gray-900 text-sm mb-1'>
                    📦 {report.listing?.title}
                  </p>
                  <p className='text-xs text-gray-500 mb-1'>
                    Vendeur : {report.listing?.seller_email}
                    {' · '}Réf : {report.listing?.ref}
                  </p>
                  <p className='text-xs text-gray-400'>
                    Signalé par : {report.reporter?.email}
                  </p>
                  {report.description && (
                    <p className='text-sm text-gray-600 mt-2 bg-gray-50 rounded-lg p-2 italic'>
                      « {report.description} »
                    </p>
                  )}
                </div>

                {/* Actions */}
                <div className='flex flex-col gap-2 shrink-0'>
                  <Link to={`/annonces/${report.listing?.slug}`} target='_blank'
                    className='btn-ghost border border-gray-200 py-1.5 px-3 text-xs flex items-center gap-1'>
                    <Eye size={13} /> Voir
                  </Link>
                  {!report.is_resolved && (
                    <button
                      onClick={() => resolveMutation.mutate(report.id)}
                      disabled={resolveMutation.isPending}
                      className='flex items-center gap-1 bg-green-500 hover:bg-green-600
                                 text-white text-xs font-semibold py-1.5 px-3 rounded-xl transition-colors'>
                      <CheckCircle size={13} /> Résoudre
                    </button>
                  )}
                  <button
                    onClick={() => {
                      if (confirm('Supprimer cette annonce ?')) {
                        deleteMutation.mutate(report.listing?.id)
                      }
                    }}
                    className='flex items-center gap-1 text-red-400 hover:text-red-600
                               text-xs py-1 transition-colors'>
                    <Trash2 size={13} /> Supprimer
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
