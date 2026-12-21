/**
 * AES MARKET — Composant ListingCard
 * Utilisé dans la grille des annonces (mode grid et list)
 */
import { Link } from 'react-router-dom'
import { MapPin, Heart, Eye, Star, Clock } from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'
import { fr } from 'date-fns/locale'
import type { Listing } from '@types/index'

interface ListingCardProps {
  listing: Listing
  mode?: 'grid' | 'list'
  onToggleFavorite?: (id: string) => void
}

export default function ListingCard({ listing, mode = 'grid', onToggleFavorite }: ListingCardProps) {
  const timeAgo = formatDistanceToNow(new Date(listing.created_at), {
    addSuffix: true, locale: fr,
  })

  if (mode === 'list') {
    return (
      <Link to={`/annonces/${listing.slug}`}
        className='listing-card flex gap-4 p-3 hover:scale-[1.005] transition-transform'>
        {/* Image */}
        <div className='w-32 h-24 sm:w-40 sm:h-28 shrink-0 rounded-xl overflow-hidden bg-gray-100'>
          {listing.cover_image ? (
            <img src={listing.cover_image} alt={listing.title}
              className='w-full h-full object-cover' />
          ) : (
            <div className='w-full h-full flex items-center justify-center text-3xl'>📦</div>
          )}
        </div>
        {/* Infos */}
        <div className='flex-1 min-w-0 py-1'>
          <div className='flex items-start gap-2 mb-1'>
            {listing.is_featured && <span className='badge badge-warning shrink-0'>⭐ À la une</span>}
            {listing.is_urgent && <span className='badge badge-error shrink-0'>🔥 Urgent</span>}
          </div>
          <h3 className='font-semibold text-gray-900 line-clamp-2 text-sm sm:text-base leading-snug'>
            {listing.title}
          </h3>
          <p className='text-primary-500 font-bold text-base sm:text-lg mt-1'>{listing.formatted_price}</p>
          <div className='flex items-center flex-wrap gap-3 mt-2 text-xs text-gray-400'>
            <span className='flex items-center gap-1'><MapPin size={12} />{listing.city}</span>
            <span className='flex items-center gap-1'><Eye size={12} />{listing.views_count}</span>
            <span className='flex items-center gap-1'><Clock size={12} />{timeAgo}</span>
          </div>
        </div>
        {/* Favori */}
        {onToggleFavorite && (
          <button onClick={(e) => { e.preventDefault(); onToggleFavorite(listing.id) }}
            className='shrink-0 p-2 self-start'>
            <Heart size={18}
              className={listing.is_favorited ? 'fill-red-500 text-red-500' : 'text-gray-300'} />
          </button>
        )}
      </Link>
    )
  }

  // Mode grille (défaut)
  return (
    <Link to={`/annonces/${listing.slug}`}
      className='listing-card group hover:scale-[1.02] transition-transform'>

      {/* Image */}
      <div className='aspect-[4/3] bg-gray-100 overflow-hidden relative'>
        {listing.cover_image ? (
          <img src={listing.cover_image} alt={listing.title}
            className='w-full h-full object-cover group-hover:scale-105 transition-transform duration-300' />
        ) : (
          <div className='w-full h-full flex items-center justify-center text-4xl text-gray-300'>📦</div>
        )}

        {/* Badges superposés */}
        <div className='absolute top-2 left-2 flex flex-col gap-1'>
          {listing.is_featured && (
            <span className='bg-yellow-400 text-yellow-900 text-xs font-bold px-2 py-0.5 rounded-full'>
              ⭐ Une
            </span>
          )}
          {listing.is_urgent && (
            <span className='bg-red-500 text-white text-xs font-bold px-2 py-0.5 rounded-full'>
              🔥 Urgent
            </span>
          )}
        </div>

        {/* Bouton favori */}
        {onToggleFavorite && (
          <button
            onClick={(e) => { e.preventDefault(); onToggleFavorite(listing.id) }}
            className='absolute top-2 right-2 w-8 h-8 rounded-full bg-white/90 backdrop-blur-sm flex items-center justify-center shadow-sm hover:bg-white transition-colors'>
            <Heart size={15}
              className={listing.is_favorited ? 'fill-red-500 text-red-500' : 'text-gray-400'} />
          </button>
        )}

        {/* Vendeur premium */}
        {listing.seller?.is_premium && (
          <div className='absolute bottom-2 right-2'>
            <span className='badge badge-premium text-xs'>⭐ Pro</span>
          </div>
        )}
      </div>

      {/* Contenu */}
      <div className='p-3'>
        <h3 className='font-semibold text-gray-900 text-sm line-clamp-2 leading-snug mb-1.5
                        group-hover:text-primary-600 transition-colors'>
          {listing.title}
        </h3>

        <p className='text-primary-500 font-bold text-base'>
          {listing.formatted_price}
        </p>

        {listing.price_negotiable && (
          <span className='text-xs text-gray-400'>Négociable</span>
        )}

        <div className='flex items-center justify-between mt-2 text-xs text-gray-400'>
          <span className='flex items-center gap-1 truncate'>
            <MapPin size={11} className='shrink-0' />
            <span className='truncate'>{listing.city}</span>
          </span>
          <span>{timeAgo}</span>
        </div>

        <div className='flex items-center gap-2 mt-2 text-xs text-gray-300'>
          <span className='flex items-center gap-1'>
            <Eye size={11} /> {listing.views_count}
          </span>
          <span className='flex items-center gap-1'>
            <Heart size={11} /> {listing.favorites_count}
          </span>
        </div>
      </div>
    </Link>
  )
}
