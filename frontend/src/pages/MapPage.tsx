/**
 * AES MARKET — Page Carte des annonces (Étape 6)
 * Vue cartographique des annonces avec filtres.
 */
import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { Map, List, Locate, SlidersHorizontal } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { apiClient } from '@api/client'
import { useUserLocation } from '@hooks/useGeo'
import MapView from '@components/ui/MapView'
import type { MapPoint } from '@hooks/useGeo'

const COUNTRIES = [
  { code: 'CI', name: "Côte d'Ivoire", flag: '🇨🇮' },
  { code: 'SN', name: 'Sénégal',       flag: '🇸🇳' },
  { code: 'BJ', name: 'Bénin',         flag: '🇧🇯' },
  { code: 'TG', name: 'Togo',          flag: '🇹🇬' },
  { code: 'BF', name: 'Burkina Faso',  flag: '🇧🇫' },
  { code: 'CM', name: 'Cameroun',      flag: '🇨🇲' },
  { code: 'GH', name: 'Ghana',         flag: '🇬🇭' },
  { code: 'NG', name: 'Nigeria',       flag: '🇳🇬' },
]

const CATEGORIES = [
  { slug: '',          label: 'Toutes', icon: '🗂️' },
  { slug: 'vehicles',  label: 'Véhicules', icon: '🚗' },
  { slug: 'real_estate', label: 'Immobilier', icon: '🏠' },
  { slug: 'electronics', label: 'Électronique', icon: '📱' },
  { slug: 'jobs',      label: 'Emplois', icon: '💼' },
]

export default function MapPage() {
  const [country, setCountry]   = useState('CI')
  const [category, setCategory] = useState('')
  const [selected, setSelected] = useState<MapPoint | null>(null)
  const { position, requestLocation, loading: geoLoading } = useUserLocation()

  // Points de la carte
  const { data: mapData, isLoading } = useQuery({
    queryKey: ['map-points', country, category],
    queryFn: async () => {
      const { data } = await apiClient.get('/geo/map-points/', {
        params: { country: country || undefined, category: category || undefined },
      })
      return data as { points: MapPoint[]; count: number }
    },
    staleTime: 5 * 60 * 1000,
  })

  const points = mapData?.points || []

  // Centre selon le pays sélectionné
  const countryCenters: Record<string, { lat: number; lng: number; zoom: number }> = {
    CI: { lat: 7.54,  lng: -5.55,  zoom: 7 },
    SN: { lat: 14.50, lng: -14.45, zoom: 7 },
    BJ: { lat: 9.31,  lng: 2.32,   zoom: 7 },
    TG: { lat: 8.62,  lng: 0.82,   zoom: 7 },
    BF: { lat: 12.36, lng: -1.53,  zoom: 7 },
    CM: { lat: 3.87,  lng: 11.52,  zoom: 6 },
    GH: { lat: 7.95,  lng: -1.02,  zoom: 7 },
    NG: { lat: 9.08,  lng: 8.68,   zoom: 6 },
  }
  const mapCenter = position
    ? { lat: position.lat, lng: position.lng }
    : (countryCenters[country] || { lat: 7.54, lng: -5.55 })
  const mapZoom = position ? 12 : (countryCenters[country]?.zoom || 7)

  return (
    <div className='max-w-7xl mx-auto px-4 py-6'>

      {/* En-tête */}
      <div className='flex items-center justify-between mb-5'>
        <div>
          <h1 className='text-2xl font-display font-bold text-gray-900 flex items-center gap-2'>
            <Map size={24} className='text-primary-500' /> Carte des annonces
          </h1>
          <p className='text-sm text-gray-500 mt-0.5'>
            {isLoading ? 'Chargement...' : `${points.length} annonce${points.length > 1 ? 's' : ''} sur la carte`}
          </p>
        </div>
        <Link to='/annonces' className='btn-ghost border border-gray-200 py-2 px-4 text-sm'>
          <List size={15} /> Vue liste
        </Link>
      </div>

      {/* Filtres */}
      <div className='bg-white rounded-2xl p-4 shadow-card mb-5'>
        <div className='flex flex-wrap gap-3 items-center'>
          {/* Pays */}
          <div className='flex items-center gap-1.5'>
            <span className='text-xs font-semibold text-gray-500'>Pays :</span>
            <div className='flex gap-1 flex-wrap'>
              {COUNTRIES.map((c) => (
                <button key={c.code} type='button'
                  onClick={() => setCountry(c.code)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all border
                    ${country === c.code
                      ? 'bg-primary-500 text-white border-primary-500'
                      : 'bg-white text-gray-600 border-gray-200 hover:border-primary-300'}`}>
                  {c.flag} {c.name}
                </button>
              ))}
            </div>
          </div>

          {/* Catégorie */}
          <div className='flex items-center gap-1.5 ml-auto'>
            <span className='text-xs font-semibold text-gray-500'>Catégorie :</span>
            <select value={category} onChange={(e) => setCategory(e.target.value)}
              className='text-sm border border-gray-200 rounded-lg px-3 py-1.5 outline-none
                         focus:border-primary-400 cursor-pointer'>
              {CATEGORIES.map((c) => (
                <option key={c.slug} value={c.slug}>{c.icon} {c.label}</option>
              ))}
            </select>
          </div>

          {/* Géolocaliser */}
          <button onClick={requestLocation} disabled={geoLoading}
            className='btn-ghost border border-gray-200 py-1.5 px-3 text-sm'>
            <Locate size={14} className={geoLoading ? 'animate-spin' : ''} />
            {geoLoading ? 'Localisation...' : 'Me localiser'}
          </button>
        </div>
      </div>

      {/* Carte + panneau latéral */}
      <div className='flex gap-5'>

        {/* Carte principale */}
        <div className='flex-1 min-w-0'>
          <MapView
            points={points}
            center={mapCenter}
            zoom={mapZoom}
            height='550px'
            showUserLocation={!!position}
            onMarkerClick={(point) => setSelected(point)}
          />
        </div>

        {/* Panneau info annonce sélectionnée */}
        {selected && (
          <div className='w-72 shrink-0 animate-slide-up'>
            <div className='bg-white rounded-2xl shadow-card overflow-hidden'>
              <div className='p-4'>
                <div className='flex items-start justify-between mb-2'>
                  <span className='text-2xl'>{selected.category_icon}</span>
                  <button onClick={() => setSelected(null)}
                    className='text-gray-400 hover:text-gray-600 text-lg leading-none'>×</button>
                </div>
                <h3 className='font-semibold text-gray-900 text-sm line-clamp-2 mb-1'>
                  {selected.title}
                </h3>
                <p className='text-primary-500 font-bold mb-1'>{selected.price}</p>
                <p className='text-xs text-gray-400 mb-4'>📍 {selected.city}</p>
                <Link to={`/annonces/${selected.slug}`}
                  className='btn-primary w-full justify-center py-2 text-sm'>
                  Voir l'annonce →
                </Link>
              </div>
            </div>

            {/* Liste des points visibles */}
            <div className='mt-3 space-y-2 max-h-80 overflow-y-auto'>
              {points.slice(0, 10).map((p) => (
                <Link key={p.id} to={`/annonces/${p.slug}`}
                  onClick={() => setSelected(p)}
                  className={`block bg-white rounded-xl px-4 py-3 shadow-card text-sm
                    hover:shadow-card-hover transition-all border-2
                    ${selected.id === p.id ? 'border-primary-400' : 'border-transparent'}`}>
                  <p className='font-medium text-gray-800 truncate'>{p.title}</p>
                  <p className='text-primary-500 font-bold text-sm'>{p.price}</p>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
