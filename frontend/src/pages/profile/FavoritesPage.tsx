/**
 * AES MARKET — Mes favoris
 */
import { useQuery } from '@tanstack/react-query'
import { Heart } from 'lucide-react'
import { Link } from 'react-router-dom'
import { listingsAPI } from '@api/client'
import { PageSpinner } from '@components/ui/index'
import ListingCard from '@components/listings/ListingCard'
import type { Listing } from '@types/index'

export default function FavoritesPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['favorites'],
    queryFn: () => listingsAPI.getFavorites(),
    select: (res) => res.data,
  })

  if (isLoading) return <PageSpinner />

  const listings: Listing[] = data?.results || []

  return (
    <div className='max-w-5xl mx-auto px-4 py-8'>
      <div className='flex items-center gap-3 mb-6'>
        <Heart size={24} className='text-red-400 fill-red-400' />
        <div>
          <h1 className='text-2xl font-display font-bold text-gray-900'>Mes favoris</h1>
          <p className='text-sm text-gray-500'>{listings.length} annonce{listings.length > 1 ? 's' : ''} sauvegardée{listings.length > 1 ? 's' : ''}</p>
        </div>
      </div>

      {listings.length === 0 ? (
        <div className='bg-white rounded-2xl p-16 text-center shadow-card'>
          <Heart size={48} className='text-gray-200 mx-auto mb-4' />
          <h3 className='text-xl font-semibold text-gray-700 mb-2'>Aucun favori pour l'instant</h3>
          <p className='text-gray-400 text-sm mb-6'>
            Cliquez sur le cœur ❤️ d'une annonce pour la sauvegarder ici.
          </p>
          <Link to='/annonces' className='btn-primary py-2.5 px-6'>
            Explorer les annonces
          </Link>
        </div>
      ) : (
        <div className='grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4'>
          {listings.map((listing) => (
            <ListingCard key={listing.id} listing={listing} />
          ))}
        </div>
      )}
    </div>
  )
}
