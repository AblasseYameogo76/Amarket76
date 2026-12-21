/**
 * AES MARKET — Hooks React Query : Annonces
 */
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { listingsAPI } from '@api/client'
import type { ListingFilters } from '@types/index'

/**
 * Lister les annonces avec filtres
 */
export function useListings(filters: ListingFilters = {}) {
  return useQuery({
    queryKey: ['listings', filters],
    queryFn: () => listingsAPI.list({ ...filters, page_size: filters.page_size || 24 }),
    select: (res) => res.data,
    placeholderData: (prev) => prev, // Garder l'ancienne data pendant le refetch
  })
}

/**
 * Détail d'une annonce par slug
 */
export function useListing(slug: string | undefined) {
  return useQuery({
    queryKey: ['listing', slug],
    queryFn: () => listingsAPI.get(slug!),
    select: (res) => res.data,
    enabled: !!slug,
  })
}

/**
 * Mes annonces
 */
export function useMyListings() {
  return useQuery({
    queryKey: ['my-listings'],
    queryFn: () => listingsAPI.getMyListings(),
    select: (res) => res.data,
  })
}

/**
 * Annonces similaires
 */
export function useSimilarListings(slug: string | undefined) {
  return useQuery({
    queryKey: ['listing', slug, 'similar'],
    queryFn: () => listingsAPI.getSimilar(slug!),
    select: (res) => res.data,
    enabled: !!slug,
  })
}

/**
 * Toggle favori
 */
export function useToggleFavorite(slug: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => listingsAPI.toggleFavorite(slug),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['listing', slug] })
      queryClient.invalidateQueries({ queryKey: ['favorites'] })
      toast.success(res.data.favorited ? 'Ajouté aux favoris ❤️' : 'Retiré des favoris')
    },
    onError: () => toast.error('Erreur. Veuillez réessayer.'),
  })
}

/**
 * Créer une annonce
 */
export function useCreateListing() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: any) => listingsAPI.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-listings'] })
      queryClient.invalidateQueries({ queryKey: ['listings'] })
    },
  })
}

/**
 * Supprimer une annonce
 */
export function useDeleteListing() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (slug: string) => listingsAPI.delete(slug),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-listings'] })
      queryClient.invalidateQueries({ queryKey: ['listings'] })
      toast.success('Annonce supprimée.')
    },
    onError: () => toast.error('Erreur lors de la suppression.'),
  })
}

/**
 * Mes favoris
 */
export function useFavorites() {
  return useQuery({
    queryKey: ['favorites'],
    queryFn: () => listingsAPI.getFavorites(),
    select: (res) => res.data,
  })
}
