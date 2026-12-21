/**
 * AES MARKET — Page Profil utilisateur
 */
import React, { useState } from 'react'
import { useParams } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Camera, Edit2, MapPin, Phone, Star, Shield, CheckCircle, Package, Save } from 'lucide-react'
import toast from 'react-hot-toast'
import { usersAPI } from '@api/client'
import { useAuthStore } from '@store/index'
import { PageSpinner } from '@components/ui/index'
import ListingCard from '@components/listings/ListingCard'

export default function ProfilePage() {
  const { id } = useParams()
  const { user: currentUser, isAuthenticated, fetchMe } = useAuthStore()
  const queryClient = useQueryClient()
  const isOwnProfile = !id || id === currentUser?.id
  const [editing, setEditing] = useState(false)
  const [form, setForm] = useState({ first_name: '', last_name: '', bio: '', city: '', phone: '' })

  // Charger le profil
  const { data: profile, isLoading } = useQuery({
    queryKey: ['user', id || 'me'],
    queryFn: () => isOwnProfile ? usersAPI.getMe() : usersAPI.getPublicProfile(id!),
    select: (res) => res.data,
    onSuccess: (data: any) => {
      if (isOwnProfile) {
        setForm({
          first_name: data.first_name || '',
          last_name: data.last_name || '',
          bio: data.bio || '',
          city: data.city || '',
          phone: data.phone || '',
        })
      }
    },
  })

  // Charger les annonces du vendeur
  const { data: listings } = useQuery({
    queryKey: ['user-listings', id || currentUser?.id],
    queryFn: () => usersAPI.getUserListings(id || currentUser!.id),
    select: (res) => res.data,
    enabled: !!(id || currentUser?.id),
  })

  const updateMutation = useMutation({
    mutationFn: (data: any) => usersAPI.updateMe(data),
    onSuccess: async () => {
      await fetchMe()
      queryClient.invalidateQueries({ queryKey: ['user', 'me'] })
      setEditing(false)
      toast.success('Profil mis à jour !')
    },
    onError: () => toast.error('Erreur lors de la mise à jour.'),
  })

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      await usersAPI.uploadAvatar(file)
      await fetchMe()
      toast.success('Photo de profil mise à jour !')
    } catch {
      toast.error('Erreur lors du chargement de la photo.')
    }
  }

  if (isLoading) return <PageSpinner />
  if (!profile) return null

  const displayUser = profile
  const memberSince = new Date(displayUser.created_at).getFullYear()

  return (
    <div className='max-w-5xl mx-auto px-4 py-8'>
      <div className='grid grid-cols-1 lg:grid-cols-3 gap-6'>

        {/* ── Colonne gauche : infos profil ── */}
        <div className='space-y-4'>

          {/* Carte profil principale */}
          <div className='bg-white rounded-2xl p-6 shadow-card text-center'>
            {/* Avatar */}
            <div className='relative inline-block mb-4'>
              <div className='w-24 h-24 rounded-full overflow-hidden bg-primary-100 mx-auto ring-4 ring-primary-100'>
                {displayUser.avatar ? (
                  <img src={displayUser.avatar} alt={displayUser.full_name}
                    className='w-full h-full object-cover' />
                ) : (
                  <div className='w-full h-full flex items-center justify-center text-primary-500 font-bold text-3xl'>
                    {displayUser.full_name?.[0]?.toUpperCase()}
                  </div>
                )}
              </div>
              {isOwnProfile && (
                <label className='absolute bottom-0 right-0 w-8 h-8 bg-primary-500 rounded-full flex items-center justify-center cursor-pointer shadow-md hover:bg-primary-600 transition-colors'>
                  <Camera size={14} className='text-white' />
                  <input type='file' accept='image/*' onChange={handleAvatarChange} className='hidden' />
                </label>
              )}
            </div>

            {/* Nom */}
            <h1 className='text-xl font-display font-bold text-gray-900 mb-1'>
              {displayUser.full_name}
            </h1>

            {/* Badges de vérification */}
            <div className='flex items-center justify-center gap-2 flex-wrap mb-3'>
              {displayUser.email_verified && (
                <span className='badge badge-success text-xs'>
                  <CheckCircle size={12} /> Email vérifié
                </span>
              )}
              {displayUser.identity_verified && (
                <span className='badge badge-primary text-xs'>
                  <Shield size={12} /> Identité vérifiée
                </span>
              )}
              {displayUser.is_premium && (
                <span className='badge badge-premium text-xs'>⭐ Premium</span>
              )}
            </div>

            {/* Note */}
            {displayUser.rating > 0 && (
              <div className='flex items-center justify-center gap-1 text-sm text-gray-600 mb-2'>
                <Star size={16} className='fill-yellow-400 text-yellow-400' />
                <strong>{Number(displayUser.rating).toFixed(1)}</strong>
                <span className='text-gray-400'>({displayUser.rating_count} avis)</span>
              </div>
            )}

            {/* Localisation & membre depuis */}
            {displayUser.city && (
              <p className='text-sm text-gray-500 flex items-center justify-center gap-1 mb-1'>
                <MapPin size={14} /> {displayUser.city}
              </p>
            )}
            <p className='text-xs text-gray-400'>Membre depuis {memberSince}</p>

            {/* Stats rapides */}
            <div className='grid grid-cols-2 gap-3 mt-5 pt-4 border-t border-gray-100'>
              <div className='text-center'>
                <p className='text-2xl font-bold text-gray-800'>{displayUser.total_listings}</p>
                <p className='text-xs text-gray-400'>Annonces</p>
              </div>
              <div className='text-center'>
                <p className='text-2xl font-bold text-gray-800'>{displayUser.total_sales}</p>
                <p className='text-xs text-gray-400'>Ventes</p>
              </div>
            </div>

            {/* Bouton modifier */}
            {isOwnProfile && (
              <button onClick={() => setEditing(!editing)}
                className='btn-secondary w-full mt-4 py-2 text-sm justify-center'>
                <Edit2 size={15} />
                {editing ? 'Annuler' : 'Modifier le profil'}
              </button>
            )}
          </div>

          {/* Formulaire édition */}
          {isOwnProfile && editing && (
            <div className='bg-white rounded-2xl p-5 shadow-card animate-slide-up'>
              <h3 className='font-semibold text-gray-800 mb-4'>Modifier mes informations</h3>
              <div className='space-y-3'>
                {[
                  { field: 'first_name', label: 'Prénom', type: 'text' },
                  { field: 'last_name',  label: 'Nom',    type: 'text' },
                  { field: 'city',       label: 'Ville',  type: 'text' },
                  { field: 'phone',      label: 'Téléphone', type: 'tel' },
                ].map(({ field, label, type }) => (
                  <div key={field}>
                    <label className='block text-xs font-medium text-gray-500 mb-1'>{label}</label>
                    <input type={type} value={(form as any)[field]}
                      onChange={(e) => setForm((f) => ({ ...f, [field]: e.target.value }))}
                      className='form-input text-sm py-2' />
                  </div>
                ))}
                <div>
                  <label className='block text-xs font-medium text-gray-500 mb-1'>Biographie</label>
                  <textarea value={form.bio}
                    onChange={(e) => setForm((f) => ({ ...f, bio: e.target.value }))}
                    rows={3} maxLength={500}
                    className='form-input text-sm py-2 resize-none' />
                </div>
                <button
                  onClick={() => updateMutation.mutate(form)}
                  disabled={updateMutation.isPending}
                  className='btn-primary w-full justify-center py-2 text-sm'>
                  <Save size={15} />
                  {updateMutation.isPending ? 'Enregistrement...' : 'Sauvegarder'}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* ── Colonne droite : annonces ────── */}
        <div className='lg:col-span-2'>
          <h2 className='text-xl font-display font-bold text-gray-900 mb-4 flex items-center gap-2'>
            <Package size={20} className='text-primary-500' />
            Annonces de {isOwnProfile ? 'moi' : displayUser.full_name}
            {listings?.count > 0 && (
              <span className='text-sm font-normal text-gray-400'>({listings.count})</span>
            )}
          </h2>

          {!listings?.results?.length ? (
            <div className='bg-white rounded-2xl p-10 text-center shadow-card'>
              <span className='text-5xl mb-3 block'>📭</span>
              <p className='text-gray-500'>Aucune annonce pour l'instant.</p>
            </div>
          ) : (
            <div className='grid grid-cols-2 sm:grid-cols-3 gap-4'>
              {listings.results.map((l: any) => (
                <ListingCard key={l.id} listing={l} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
