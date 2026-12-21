/**
 * AES MARKET — Hooks Géolocalisation (Étape 6)
 */
import { useState, useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import { apiClient } from '@api/client'

// ─── Types ────────────────────────────────────────────────────────────────────

export interface GeoPosition {
  lat: number
  lng: number
  accuracy?: number
}

export interface City {
  id: number
  name: string
  slug: string
  latitude: number | null
  longitude: number | null
  is_major: boolean
}

export interface Country {
  code: string
  name: string
  flag: string
  currency: string
  phone_prefix: string
  cities: City[]
}

export interface MapPoint {
  id: string
  slug: string
  title: string
  price: string
  lat: number
  lng: number
  city: string
  category_icon: string
}

// ─── Hook : Position GPS utilisateur ──────────────────────────────────────────

export function useUserLocation() {
  const [position, setPosition]   = useState<GeoPosition | null>(null)
  const [loading, setLoading]     = useState(false)
  const [error, setError]         = useState<string | null>(null)
  const [permitted, setPermitted] = useState<boolean | null>(null)

  const requestLocation = () => {
    if (!navigator.geolocation) {
      setError('La géolocalisation n\'est pas supportée par votre navigateur.')
      return
    }
    setLoading(true)
    setError(null)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setPosition({ lat: pos.coords.latitude, lng: pos.coords.longitude, accuracy: pos.coords.accuracy })
        setPermitted(true)
        setLoading(false)
      },
      (err) => {
        const messages: Record<number, string> = {
          1: 'Accès à la localisation refusé.',
          2: 'Position indisponible.',
          3: 'Délai dépassé.',
        }
        setError(messages[err.code] || 'Erreur de géolocalisation.')
        setPermitted(false)
        setLoading(false)
      },
      { timeout: 10000, maximumAge: 300000, enableHighAccuracy: false }
    )
  }

  return { position, loading, error, permitted, requestLocation }
}

// ─── Hook : Pays ──────────────────────────────────────────────────────────────

export function useCountries() {
  return useQuery({
    queryKey: ['geo-countries'],
    queryFn: async () => {
      const { data } = await apiClient.get('/geo/countries/')
      return data as Country[]
    },
    staleTime: 60 * 60 * 1000, // 1 heure
  })
}

// ─── Hook : Villes d'un pays ──────────────────────────────────────────────────

export function useCities(countryCode: string, query = '', majorOnly = false) {
  return useQuery({
    queryKey: ['geo-cities', countryCode, query, majorOnly],
    queryFn: async () => {
      const { data } = await apiClient.get('/geo/cities/', {
        params: { country: countryCode, q: query || undefined, major: majorOnly || undefined },
      })
      return data as City[]
    },
    staleTime: 30 * 60 * 1000,
    enabled: !!countryCode,
  })
}

// ─── Hook : Annonces sur la carte ─────────────────────────────────────────────

export function useMapPoints(params: {
  country?: string
  city?: string
  category?: string
}) {
  return useQuery({
    queryKey: ['geo-map-points', params],
    queryFn: async () => {
      const { data } = await apiClient.get('/geo/map-points/', { params })
      return data as { points: MapPoint[]; count: number }
    },
    staleTime: 5 * 60 * 1000,
    enabled: !!(params.country || params.city || params.category),
  })
}

// ─── Hook : Annonces à proximité ──────────────────────────────────────────────

export function useNearbyListings(position: GeoPosition | null, radius = 20, category?: string) {
  return useQuery({
    queryKey: ['geo-nearby', position?.lat, position?.lng, radius, category],
    queryFn: async () => {
      const { data } = await apiClient.get('/geo/nearby/', {
        params: {
          lat: position!.lat,
          lng: position!.lng,
          radius,
          category,
        },
      })
      return data
    },
    enabled: !!position,
    staleTime: 5 * 60 * 1000,
  })
}

// ─── Hook : Géocodage d'une ville ─────────────────────────────────────────────

export function useGeocodeCity(name: string, country?: string) {
  return useQuery({
    queryKey: ['geo-geocode', name, country],
    queryFn: async () => {
      const { data } = await apiClient.get('/geo/geocode/', {
        params: { name, country },
      })
      return data as { name: string; country: string; lat: number; lng: number }
    },
    enabled: name.length >= 2,
    staleTime: 60 * 60 * 1000,
    retry: false,
  })
}
