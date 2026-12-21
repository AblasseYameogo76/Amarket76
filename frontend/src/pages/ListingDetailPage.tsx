/**
 * AES MARKET — Page Détail d'une annonce
 */
import React, { useState } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  MapPin, Eye, Heart, Share2, Flag, MessageCircle,
  Phone, Shield, ChevronLeft, ChevronRight,
  Star, Clock, Tag, CheckCircle, AlertTriangle,
} from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'
import { fr } from 'date-fns/locale'
import toast from 'react-hot-toast'
import { listingsAPI } from '@api/client'
import { useAuthStore } from '@store/index'
import { PageSpinner } from '@components/ui/index'
import ListingCard from '@components/listings/ListingCard'
import type { Listing } from '@types/index'

const CONDITION_LABELS: Record<string, string> = {
  new: 'Neuf', like_new: 'Comme neuf', good: 'Bon état', fair: 'État moyen', poor: 'Mauvais état',
}
const TRANSACTION_LABELS: Record<string, string> = {
  sell: 'Vente', rent: 'Location', give: 'Don', exchange: 'Échange', service: 'Service',
}

export default function ListingDetailPage() {
  const { slug } = useParams<{ slug: string }>()
  const navigate = useNavigate()
  const { isAuthenticated } = useAuthStore()
  const queryClient = useQueryClient()
  const [activeImage, setActiveImage] = useState(0)
  const [showPhone, setShowPhone] = useState(false)

  const { data: listing, isLoading, isError } = useQuery({
    queryKey: ['listing', slug],
    queryFn: () => listingsAPI.get(slug!),
    select: (res) => res.data as Listing,
    enabled: !!slug,
  })

  const { data: similar } = useQuery({
    queryKey: ['listing', slug, 'similar'],
    queryFn: () => listingsAPI.getSimilar(slug!),
    select: (res) => res.data,
    enabled: !!slug,
  })

  const favMutation = useMutation({
    mutationFn: () => listingsAPI.toggleFavorite(slug!),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['listing', slug] })
      toast.success(res.data.favorited ? 'Ajouté aux favoris ❤️' : 'Retiré des favoris')
    },
  })

  const handleShare = async () => {
    try {
      await navigator.share({ title: listing?.title, url: window.location.href })
    } catch {
      await navigator.clipboard.writeText(window.location.href)
      toast.success('Lien copié !')
    }
  }

  if (isLoading) return <PageSpinner />
  if (isError || !listing) {
    return (
      <div className='page-container text-center py-20'>
        <span className='text-5xl mb-4 block'>😕</span>
        <h2 className='text-2xl font-bold text-gray-800 mb-2'>Annonce introuvable</h2>
        <p className='text-gray-500 mb-6'>Cette annonce n'existe plus ou a été supprimée.</p>
        <button onClick={() => navigate(-1)} className='btn-primary'>← Retour</button>
      </div>
    )
  }

  const images = listing.images || []
  const coverImage = images.find((i) => i.is_cover) || images[0]
  const imageList = images.length > 0 ? images : [{ cloudinary_url: listing.cover_image, image: listing.cover_image }]

  return (
    <div className='max-w-6xl mx-auto px-4 py-6'>

      {/* ── Fil d'Ariane ────────────────── */}
      <nav className='flex items-center gap-1.5 text-sm text-gray-400 mb-5 flex-wrap'>
        <Link to='/' className='hover:text-primary-500'>Accueil</Link>
        <span>/</span>
        <Link to='/annonces' className='hover:text-primary-500'>Annonces</Link>
        {listing.category && (
          <>
            <span>/</span>
            <Link to={`/categorie/${listing.category.slug}`} className='hover:text-primary-500'>
              {listing.category.name}
            </Link>
          </>
        )}
        <span>/</span>
        <span className='text-gray-600 truncate max-w-[200px]'>{listing.title}</span>
      </nav>

      <div className='grid grid-cols-1 lg:grid-cols-3 gap-6'>

        {/* ── Colonne gauche : images + détails ── */}
        <div className='lg:col-span-2 space-y-5'>

          {/* Galerie d'images */}
          <div className='bg-white rounded-2xl overflow-hidden shadow-card'>
            {/* Image principale */}
            <div className='aspect-video bg-gray-100 relative group'>
              {imageList[activeImage] ? (
                <img
                  src={(imageList[activeImage] as any).cloudinary_url || (imageList[activeImage] as any).image}
                  alt={listing.title}
                  className='w-full h-full object-cover'
                />
              ) : (
                <div className='w-full h-full flex items-center justify-center text-6xl text-gray-200'>📦</div>
              )}

              {/* Badges */}
              <div className='absolute top-3 left-3 flex gap-2'>
                {listing.is_featured && (
                  <span className='bg-yellow-400 text-yellow-900 font-bold text-xs px-3 py-1 rounded-full'>
                    ⭐ À la une
                  </span>
                )}
                {listing.is_urgent && (
                  <span className='bg-red-500 text-white font-bold text-xs px-3 py-1 rounded-full'>
                    🔥 Urgent
                  </span>
                )}
              </div>

              {/* Navigation images */}
              {imageList.length > 1 && (
                <>
                  <button
                    onClick={() => setActiveImage((a) => (a - 1 + imageList.length) % imageList.length)}
                    className='absolute left-2 top-1/2 -translate-y-1/2 w-10 h-10 bg-white/90 rounded-full flex items-center justify-center shadow-md opacity-0 group-hover:opacity-100 transition-opacity'>
                    <ChevronLeft size={20} />
                  </button>
                  <button
                    onClick={() => setActiveImage((a) => (a + 1) % imageList.length)}
                    className='absolute right-2 top-1/2 -translate-y-1/2 w-10 h-10 bg-white/90 rounded-full flex items-center justify-center shadow-md opacity-0 group-hover:opacity-100 transition-opacity'>
                    <ChevronRight size={20} />
                  </button>
                  <div className='absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5'>
                    {imageList.map((_, i) => (
                      <button key={i} onClick={() => setActiveImage(i)}
                        className={`w-2 h-2 rounded-full transition-all ${i === activeImage ? 'bg-white w-4' : 'bg-white/60'}`} />
                    ))}
                  </div>
                </>
              )}
            </div>

            {/* Miniatures */}
            {imageList.length > 1 && (
              <div className='flex gap-2 p-3 overflow-x-auto'>
                {imageList.map((img, i) => (
                  <button key={i} onClick={() => setActiveImage(i)}
                    className={`w-16 h-16 shrink-0 rounded-lg overflow-hidden border-2 transition-all ${
                      i === activeImage ? 'border-primary-500' : 'border-transparent'
                    }`}>
                    <img
                      src={(img as any).cloudinary_url || (img as any).image}
                      alt={`Photo ${i + 1}`}
                      className='w-full h-full object-cover'
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Description */}
          <div className='bg-white rounded-2xl p-5 shadow-card'>
            <h2 className='font-semibold text-gray-800 mb-3 text-lg'>Description</h2>
            <p className='text-gray-600 text-sm leading-relaxed whitespace-pre-line'>
              {listing.description}
            </p>
          </div>

          {/* Attributs spécifiques */}
          {listing.attributes && listing.attributes.length > 0 && (
            <div className='bg-white rounded-2xl p-5 shadow-card'>
              <h2 className='font-semibold text-gray-800 mb-3 text-lg'>Caractéristiques</h2>
              <div className='grid grid-cols-2 gap-3'>
                {listing.attributes.map((attr) => (
                  <div key={attr.id} className='flex flex-col'>
                    <span className='text-xs text-gray-400 uppercase tracking-wide'>{attr.name}</span>
                    <span className='text-sm font-medium text-gray-800'>
                      {attr.value} {attr.unit}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Annonces similaires */}
          {similar?.results?.length > 0 && (
            <div>
              <h2 className='section-title'>Annonces similaires</h2>
              <div className='grid grid-cols-2 sm:grid-cols-3 gap-4'>
                {similar.results.slice(0, 6).map((l: Listing) => (
                  <ListingCard key={l.id} listing={l} />
                ))}
              </div>
            </div>
          )}
        </div>

        {/* ── Colonne droite : prix + vendeur ── */}
        <div className='space-y-4'>

          {/* Prix et titre */}
          <div className='bg-white rounded-2xl p-5 shadow-card'>
            <div className='flex items-start justify-between gap-2 mb-2'>
              <h1 className='text-xl font-display font-bold text-gray-900 leading-tight flex-1'>
                {listing.title}
              </h1>
              <div className='flex gap-1.5 shrink-0'>
                <button onClick={handleShare} className='btn-ghost p-2' title='Partager'>
                  <Share2 size={18} />
                </button>
                <button
                  onClick={() => isAuthenticated ? favMutation.mutate() : navigate('/login')}
                  className='btn-ghost p-2' title='Favoris'>
                  <Heart size={18}
                    className={listing.is_favorited ? 'fill-red-500 text-red-500' : ''} />
                </button>
              </div>
            </div>

            <p className='text-3xl font-bold text-primary-500 mb-1'>{listing.formatted_price}</p>
            {listing.price_negotiable && (
              <p className='text-sm text-gray-400 mb-3'>Prix négociable</p>
            )}

            {/* Méta infos */}
            <div className='flex flex-col gap-2 text-sm text-gray-500 pt-3 border-t border-gray-100'>
              <div className='flex items-center gap-2'>
                <Tag size={15} className='text-gray-400' />
                <span>Réf : <strong className='text-gray-700'>{listing.reference_number}</strong></span>
              </div>
              <div className='flex items-center gap-2'>
                <MapPin size={15} className='text-gray-400' />
                <span>{listing.city}, {listing.country}</span>
              </div>
              <div className='flex items-center gap-2'>
                <Clock size={15} className='text-gray-400' />
                <span>{formatDistanceToNow(new Date(listing.created_at), { addSuffix: true, locale: fr })}</span>
              </div>
              <div className='flex items-center gap-2'>
                <Eye size={15} className='text-gray-400' />
                <span>{listing.views_count} vue{listing.views_count > 1 ? 's' : ''}</span>
              </div>
            </div>

            {/* Badges état / type */}
            <div className='flex gap-2 flex-wrap pt-3 mt-1 border-t border-gray-100'>
              {listing.condition && (
                <span className='badge badge-success'>{CONDITION_LABELS[listing.condition]}</span>
              )}
              {listing.transaction_type && (
                <span className='badge badge-primary'>{TRANSACTION_LABELS[listing.transaction_type]}</span>
              )}
            </div>
          </div>

          {/* Actions contact */}
          <div className='bg-white rounded-2xl p-5 shadow-card space-y-3'>
            {/* Message */}
            <button
              onClick={() => isAuthenticated ? navigate('/messages') : navigate('/login')}
              className='btn-primary w-full justify-center py-3'>
              <MessageCircle size={18} />
              Envoyer un message
            </button>

            {/* Téléphone */}
            {listing.show_phone && listing.contact_phone && (
              <button
                onClick={() => setShowPhone(true)}
                className='btn-secondary w-full justify-center py-3'>
                <Phone size={18} />
                {showPhone ? listing.contact_phone : 'Afficher le numéro'}
              </button>
            )}

            {/* WhatsApp */}
            {listing.contact_whatsapp && (
              <a
                href={`https://wa.me/${listing.contact_whatsapp.replace(/\D/g, '')}`}
                target='_blank' rel='noopener noreferrer'
                className='flex items-center justify-center gap-2 w-full py-3 rounded-xl bg-green-500 hover:bg-green-600 text-white font-semibold transition-colors'>
                💬 WhatsApp
              </a>
            )}
          </div>

          {/* Profil vendeur */}
          {listing.seller && (
            <div className='bg-white rounded-2xl p-5 shadow-card'>
              <h3 className='font-semibold text-gray-800 mb-3 text-sm'>Vendeur</h3>
              <Link to={`/vendeur/${listing.seller.id}`} className='flex items-center gap-3 hover:opacity-80 transition-opacity'>
                <div className='w-12 h-12 rounded-full overflow-hidden bg-primary-100 flex items-center justify-center'>
                  {listing.seller.avatar_url ? (
                    <img src={listing.seller.avatar_url} alt={listing.seller.full_name}
                      className='w-full h-full object-cover' />
                  ) : (
                    <span className='text-primary-600 font-bold text-lg'>
                      {listing.seller.full_name?.[0]?.toUpperCase()}
                    </span>
                  )}
                </div>
                <div>
                  <p className='font-semibold text-gray-900 text-sm flex items-center gap-1'>
                    {listing.seller.full_name}
                    {listing.seller.is_premium && <span className='text-yellow-500'>⭐</span>}
                  </p>
                  {listing.seller.rating > 0 && (
                    <div className='flex items-center gap-1 text-xs text-gray-500'>
                      <Star size={12} className='fill-yellow-400 text-yellow-400' />
                      {listing.seller.rating.toFixed(1)}
                    </div>
                  )}
                  {listing.seller.city && (
                    <p className='text-xs text-gray-400 flex items-center gap-1'>
                      <MapPin size={10} /> {listing.seller.city}
                    </p>
                  )}
                </div>
              </Link>
              <Link to={`/vendeur/${listing.seller.id}`}
                className='block text-center text-xs text-primary-500 mt-3 hover:underline'>
                Voir toutes ses annonces →
              </Link>
            </div>
          )}

          {/* Sécurité */}
          <div className='bg-blue-50 border border-blue-100 rounded-2xl p-4'>
            <div className='flex items-start gap-2'>
              <Shield size={18} className='text-blue-500 shrink-0 mt-0.5' />
              <div>
                <p className='text-sm font-semibold text-blue-800 mb-1'>Conseils de sécurité</p>
                <ul className='text-xs text-blue-600 space-y-1'>
                  <li>• Ne payez pas à l'avance</li>
                  <li>• Vérifiez l'article avant d'acheter</li>
                  <li>• Préférez les échanges en lieu public</li>
                  <li>• Méfiez-vous des prix trop bas</li>
                </ul>
              </div>
            </div>
          </div>

          {/* Signaler */}
          {isAuthenticated && (
            <button className='w-full flex items-center justify-center gap-2 text-xs text-gray-400 hover:text-red-400 py-2 transition-colors'>
              <Flag size={14} /> Signaler cette annonce
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
