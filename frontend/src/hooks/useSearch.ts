/**
 * AES MARKET — Hook useSearch (Étape 4)
 * Recherche instantanée avec debounce, suggestions, filtres avancés.
 */
import { useState, useEffect, useCallback, useRef } from 'react'
import { useQuery } from '@tanstack/react-query'
import { apiClient } from '@api/client'

// ─── Types ────────────────────────────────────────────────────────────────────

export interface SearchSuggestion {
  type: 'listing' | 'category' | 'city'
  label: string
  sublabel: string
  url: string
}

export interface PlatformStats {
  total_listings: number
  total_cities: number
  total_categories: number
  top_categories: Array<{ name: string; slug: string; icon: string; listing_count: number }>
  top_cities: Array<{ city: string; count: number }>
}

export interface PriceRange {
  min_price: number
  max_price: number
  avg_price: number
}

// ─── Debounce utilitaire ───────────────────────────────────────────────────────

function useDebounce<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(timer)
  }, [value, delay])
  return debounced
}

// ─── Hook : Suggestions autocomplete ─────────────────────────────────────────

export function useSearchSuggestions(query: string) {
  const debouncedQuery = useDebounce(query, 300)

  return useQuery({
    queryKey: ['search-suggestions', debouncedQuery],
    queryFn: async () => {
      const { data } = await apiClient.get('/listings/search/suggestions/', {
        params: { q: debouncedQuery },
      })
      return data.suggestions as SearchSuggestion[]
    },
    enabled: debouncedQuery.length >= 2,
    staleTime: 2 * 60 * 1000,
    placeholderData: [],
  })
}

// ─── Hook : Stats plateforme ──────────────────────────────────────────────────

export function usePlatformStats() {
  return useQuery({
    queryKey: ['platform-stats'],
    queryFn: async () => {
      const { data } = await apiClient.get('/listings/search/stats/')
      return data as PlatformStats
    },
    staleTime: 10 * 60 * 1000,
  })
}

// ─── Hook : Fourchette de prix ────────────────────────────────────────────────

export function usePriceRange(categorySlug?: string, city?: string) {
  return useQuery({
    queryKey: ['price-range', categorySlug, city],
    queryFn: async () => {
      const { data } = await apiClient.get('/listings/search/price-range/', {
        params: { category: categorySlug, city },
      })
      return data as PriceRange
    },
    staleTime: 5 * 60 * 1000,
    enabled: true,
  })
}

// ─── Hook : Recherches populaires ────────────────────────────────────────────

export function usePopularSearches() {
  return useQuery({
    queryKey: ['popular-searches'],
    queryFn: async () => {
      const { data } = await apiClient.get('/listings/search/popular/')
      return data
    },
    staleTime: 5 * 60 * 1000,
  })
}

// ─── Hook : Barre de recherche avec état complet ──────────────────────────────

export function useSearchBar() {
  const [query, setQuery]           = useState('')
  const [city, setCity]             = useState('')
  const [isOpen, setIsOpen]         = useState(false)
  const [selected, setSelected]     = useState<SearchSuggestion | null>(null)
  const inputRef                    = useRef<HTMLInputElement>(null)

  const { data: suggestions = [], isLoading } = useSearchSuggestions(query)

  // Fermer quand on clique ailleurs
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (inputRef.current && !inputRef.current.closest('.search-container')?.contains(e.target as Node)) {
        setIsOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  // Ouvrir les suggestions quand on tape
  useEffect(() => {
    if (query.length >= 2 && suggestions.length > 0) {
      setIsOpen(true)
    } else if (query.length < 2) {
      setIsOpen(false)
    }
  }, [query, suggestions])

  const handleSelect = useCallback((suggestion: SearchSuggestion) => {
    setSelected(suggestion)
    setQuery(suggestion.label.replace(/^[^\w]*/, '').trim())
    setIsOpen(false)
  }, [])

  const buildSearchUrl = useCallback(() => {
    const params = new URLSearchParams()
    if (query.trim()) params.set('q', query.trim())
    if (city.trim())  params.set('city', city.trim())
    return `/annonces?${params.toString()}`
  }, [query, city])

  const reset = useCallback(() => {
    setQuery('')
    setCity('')
    setSelected(null)
    setIsOpen(false)
  }, [])

  return {
    query, setQuery,
    city, setCity,
    isOpen, setIsOpen,
    suggestions,
    isLoadingSuggestions: isLoading,
    selected,
    inputRef,
    handleSelect,
    buildSearchUrl,
    reset,
  }
}
