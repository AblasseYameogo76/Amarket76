/**
 * AES MARKET — Page Liste des annonces (Étape 4 améliorée)
 * Filtres latéraux, tri, pagination, mode grille/liste.
 */
import React, { useState } from 'react'
import { useSearchParams, useParams, Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { SlidersHorizontal, Grid3X3, List, X, ArrowUpDown } from 'lucide-react'
import { listingsAPI, categoriesAPI } from '@api/client'
import type { Listing } from '@types/index'
import { ListingCardSkeleton } from '@components/ui/index'
import ListingCard from '@components/listings/ListingCard'
import FilterPanel from '@components/listings/FilterPanel'

const SORT_OPTIONS = [
  { value: '-created_at',      label: 'Plus récentes' },
  { value: 'created_at',       label: 'Plus anciennes' },
  { value: 'price',            label: 'Prix croissant' },
  { value: '-price',           label: 'Prix décroissant' },
  { value: '-views_count',     label: 'Plus vues' },
  { value: '-favorites_count', label: 'Plus favorites' },
  { value: '-is_featured',     label: 'Mises en avant' },
]

export default function ListingsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const { slug: categorySlug } = useParams()
  const [showFilters, setShowFilters] = useState(false)
  const [viewMode, setViewMode]       = useState<'grid' | 'list'>('grid')

  // Construire les filtres depuis l'URL
  const filters: Record<string, any> = {
    q:                searchParams.get('q')                || undefined,
    category:         categorySlug || searchParams.get('category') || undefined,
    city:             searchParams.get('city')             || undefined,
    country:          searchParams.get('country')          || undefined,
    min_price:        searchParams.get('min_price')        || undefined,
    max_price:        searchParams.get('max_price')        || undefined,
    condition:        searchParams.getAll('condition')     || undefined,
    transaction_type: searchParams.getAll('transaction_type') || undefined,
    is_featured:      searchParams.get('is_featured')      || undefined,
    is_urgent:        searchParams.get('is_urgent')        || undefined,
    price_negotiable: searchParams.get('price_negotiable') || undefined,
    ordering:         searchParams.get('ordering')         || '-created_at',
    page:             Number(searchParams.get('page'))     || 1,
    page_size:        24,
  }

  // Annonces
  const { data, isLoading, isFetching } = useQuery({
    queryKey: ['listings', filters],
    queryFn: () => listingsAPI.list(filters),
    select: (res) => res.data,
    placeholderData: (prev: any) => prev,
  })

  // Catégorie active (pour afficher le nom)
  const { data: categories } = useQuery({
    queryKey: ['categories'],
    queryFn: () => categoriesAPI.list(),
    select: (res) => res.data,
    staleTime: 15 * 60 * 1000,
  })

  const activeCategory = categories?.find((c: any) =>
    c.slug === (categorySlug || filters.category)
  )

  // Filtres actifs (badges)
  const activeFilters: { key: string; label: string }[] = []
  if (filters.q)       activeFilters.push({ key: 'q',       label: `🔍 "${filters.q}"` })
  if (filters.city)    activeFilters.push({ key: 'city',    label: `📍 ${filters.city}` })
  if (filters.country) activeFilters.push({ key: 'country', label: `🌍 ${filters.country}` })
  if (filters.min_price) activeFilters.push({ key: 'min_price', label: `Min ${Number(filters.min_price).toLocaleString()} XOF` })
  if (filters.max_price) activeFilters.push({ key: 'max_price', label: `Max ${Number(filters.max_price).toLocaleString()} XOF` })

  const removeFilter = (key: string) => {
    const p = new URLSearchParams(searchParams)
    p.delete(key)
    p.set('page', '1')
    setSearchParams(p)
  }

  const updateSort = (ordering: string) => {
    const p = new URLSearchParams(searchParams)
    p.set('ordering', ordering)
    p.set('page', '1')
    setSearchParams(p)
  }

  const updatePage = (page: number) => {
    const p = new URLSearchParams(searchParams)
    p.set('page', String(page))
    setSearchParams(p)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const totalPages = data?.pagination?.total_pages || 1
  const currentPage = data?.pagination?.current_page || 1
  const count = data?.pagination?.count || 0

  return (
    <div className='max-w-7xl mx-auto px-4 py-6'>

      {/* ── En-tête ──────────────────────────────── */}
      <div className='flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5'>
        <div>
          <h1 className='text-2xl font-display font-bold text-gray-900'>
            {activeCategory
              ? `${activeCategory.icon} ${activeCategory.name}`
              : filters.q
              ? `Résultats pour « ${filters.q} »`
              : 'Toutes les annonces'}
          </h1>
          <p className='text-sm text-gray-500 mt-0.5 flex items-center gap-2'>
            {isLoading ? 'Chargement...' : `${count.toLocaleString('fr-FR')} annonce${count > 1 ? 's' : ''}`}
            {isFetching && !isLoading && (
              <span className='text-xs text-primary-400 animate-pulse'>• Actualisation...</span>
            )}
          </p>
        </div>

        <div className='flex items-center gap-2'>
          {/* Tri */}
          <div className='flex items-center gap-1.5 bg-white border border-gray-200 rounded-xl px-3 py-2'>
            <ArrowUpDown size={14} className='text-gray-400' />
            <select
              value={filters.ordering}
              onChange={(e) => updateSort(e.target.value)}
              className='text-sm text-gray-700 outline-none bg-transparent cursor-pointer'>
              {SORT_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </div>

          {/* Filtres */}
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`flex items-center gap-1.5 border rounded-xl px-3 py-2 text-sm font-medium transition-colors relative
              ${showFilters
                ? 'bg-primary-50 border-primary-300 text-primary-600'
                : 'bg-white border-gray-200 text-gray-600 hover:border-primary-200'}`}>
            <SlidersHorizontal size={15} />
            Filtres
            {activeFilters.length > 0 && (
              <span className='absolute -top-1.5 -right-1.5 w-4 h-4 bg-primary-500
                               text-white text-xs rounded-full flex items-center justify-center'>
                {activeFilters.length}
              </span>
            )}
          </button>

          {/* Vue grille / liste */}
          <div className='hidden sm:flex border border-gray-200 rounded-xl overflow-hidden bg-white'>
            <button onClick={() => setViewMode('grid')}
              className={`p-2 transition-colors ${viewMode === 'grid' ? 'bg-primary-50 text-primary-600' : 'text-gray-400 hover:bg-gray-50'}`}>
              <Grid3X3 size={16} />
            </button>
            <button onClick={() => setViewMode('list')}
              className={`p-2 transition-colors ${viewMode === 'list' ? 'bg-primary-50 text-primary-600' : 'text-gray-400 hover:bg-gray-50'}`}>
              <List size={16} />
            </button>
          </div>
        </div>
      </div>

      {/* ── Filtres actifs (badges) ──────────────── */}
      {activeFilters.length > 0 && (
        <div className='flex flex-wrap gap-2 mb-4'>
          {activeFilters.map(({ key, label }) => (
            <span key={key} className='badge badge-primary text-xs flex items-center gap-1.5 py-1 px-2.5'>
              {label}
              <button onClick={() => removeFilter(key)}><X size={11} /></button>
            </span>
          ))}
          <button
            onClick={() => setSearchParams({ ordering: '-created_at' })}
            className='text-xs text-red-400 hover:text-red-600 font-medium ml-1 transition-colors'>
            Tout effacer
          </button>
        </div>
      )}

      {/* ── Layout principal ─────────────────────── */}
      <div className='flex gap-6'>

        {/* Filtres latéraux (desktop) */}
        <aside className='hidden lg:block w-56 shrink-0'>
          <FilterPanel isVisible={true} onClose={() => {}} />
        </aside>

        {/* Filtres mobile (overlay) */}
        <FilterPanel
          isVisible={showFilters && typeof window !== 'undefined' && window.innerWidth < 1024}
          onClose={() => setShowFilters(false)}
        />

        {/* Grille d'annonces */}
        <div className='flex-1 min-w-0'>
          {isLoading ? (
            <div className={`grid gap-4 ${viewMode === 'grid' ? 'grid-cols-2 sm:grid-cols-3' : 'grid-cols-1'}`}>
              {Array.from({ length: 12 }).map((_, i) => <ListingCardSkeleton key={i} />)}
            </div>
          ) : data?.results?.length === 0 ? (
            <div className='flex flex-col items-center justify-center py-20 text-center bg-white rounded-2xl shadow-card'>
              <span className='text-6xl mb-4'>🔍</span>
              <h3 className='text-xl font-bold text-gray-800 mb-2'>Aucune annonce trouvée</h3>
              <p className='text-gray-400 text-sm mb-6 max-w-sm'>
                Essayez de modifier vos critères ou d'explorer d'autres catégories.
              </p>
              <button
                onClick={() => setSearchParams({ ordering: '-created_at' })}
                className='btn-primary py-2 px-6'>
                Voir toutes les annonces
              </button>
            </div>
          ) : (
            <>
              <div className={`grid gap-4 ${viewMode === 'grid' ? 'grid-cols-2 sm:grid-cols-3' : 'grid-cols-1'}`}>
                {data?.results?.map((listing: Listing) => (
                  <ListingCard key={listing.id} listing={listing} mode={viewMode} />
                ))}
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className='flex items-center justify-center gap-2 mt-10'>
                  <button
                    onClick={() => updatePage(currentPage - 1)}
                    disabled={currentPage === 1}
                    className='btn-ghost border border-gray-200 px-4 py-2 text-sm
                               disabled:opacity-40 disabled:cursor-not-allowed'>
                    ← Précédent
                  </button>

                  <div className='flex items-center gap-1'>
                    {Array.from({ length: Math.min(totalPages, 7) }, (_, i) => {
                      let page: number
                      if (totalPages <= 7) {
                        page = i + 1
                      } else if (currentPage <= 4) {
                        page = i + 1
                      } else if (currentPage >= totalPages - 3) {
                        page = totalPages - 6 + i
                      } else {
                        page = currentPage - 3 + i
                      }
                      return (
                        <button
                          key={page}
                          onClick={() => updatePage(page)}
                          className={`w-9 h-9 rounded-xl text-sm font-medium transition-colors
                            ${page === currentPage
                              ? 'bg-primary-500 text-white shadow-primary'
                              : 'text-gray-600 hover:bg-gray-100 bg-white border border-gray-200'}`}>
                          {page}
                        </button>
                      )
                    })}
                    {totalPages > 7 && currentPage < totalPages - 3 && (
                      <>
                        <span className='text-gray-400 px-1'>...</span>
                        <button onClick={() => updatePage(totalPages)}
                          className='w-9 h-9 rounded-xl text-sm font-medium text-gray-600
                                     hover:bg-gray-100 bg-white border border-gray-200'>
                          {totalPages}
                        </button>
                      </>
                    )}
                  </div>

                  <button
                    onClick={() => updatePage(currentPage + 1)}
                    disabled={currentPage === totalPages}
                    className='btn-ghost border border-gray-200 px-4 py-2 text-sm
                               disabled:opacity-40 disabled:cursor-not-allowed'>
                    Suivant →
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
