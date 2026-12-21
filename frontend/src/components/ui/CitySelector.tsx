/**
 * AES MARKET — Sélecteur de ville (Étape 6)
 * Autocomplete des villes avec coordonnées GPS.
 */
import React, { useState, useRef, useEffect } from 'react'
import { MapPin, ChevronDown, X } from 'lucide-react'
import { useCities } from '@hooks/useGeo'

interface CitySelectorProps {
  country:      string
  value:        string
  onChange:     (city: string) => void
  onCoords?:    (lat: number, lng: number) => void
  placeholder?: string
  required?:    boolean
  error?:       string
}

export default function CitySelector({
  country, value, onChange, onCoords,
  placeholder = 'Choisir une ville',
  required = false,
  error,
}: CitySelectorProps) {
  const [query, setQuery]   = useState(value || '')
  const [isOpen, setIsOpen] = useState(false)
  const containerRef        = useRef<HTMLDivElement>(null)

  const { data: cities = [] } = useCities(country, query, false)

  // Fermer en cliquant ailleurs
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (!containerRef.current?.contains(e.target as Node)) {
        setIsOpen(false)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  const handleSelect = (city: any) => {
    setQuery(city.name)
    onChange(city.name)
    if (onCoords && city.latitude && city.longitude) {
      onCoords(city.latitude, city.longitude)
    }
    setIsOpen(false)
  }

  const handleClear = () => {
    setQuery('')
    onChange('')
    setIsOpen(false)
  }

  return (
    <div ref={containerRef} className='relative'>
      <div className={`flex items-center border rounded-xl transition-all bg-white
        ${error ? 'border-red-300' : 'border-gray-200'}
        ${isOpen ? 'border-primary-400 ring-2 ring-primary-100' : 'hover:border-gray-300'}`}>
        <MapPin size={16} className='ml-3 text-gray-400 shrink-0' />
        <input
          type='text'
          value={query}
          onChange={(e) => { setQuery(e.target.value); setIsOpen(true) }}
          onFocus={() => setIsOpen(true)}
          placeholder={placeholder}
          required={required}
          className='flex-1 px-3 py-3 text-sm text-gray-800 placeholder-gray-400 outline-none bg-transparent'
        />
        {query ? (
          <button type='button' onClick={handleClear} className='p-2 text-gray-300 hover:text-gray-500'>
            <X size={14} />
          </button>
        ) : (
          <ChevronDown size={14} className='mr-3 text-gray-400' />
        )}
      </div>

      {/* Dropdown */}
      {isOpen && cities.length > 0 && (
        <div className='absolute top-full left-0 right-0 mt-1 bg-white border border-gray-100
                        rounded-xl shadow-xl z-50 max-h-56 overflow-y-auto'>
          {cities.map((city: any) => (
            <button
              key={city.id}
              type='button'
              onClick={() => handleSelect(city)}
              className='w-full flex items-center gap-2 px-4 py-2.5 hover:bg-gray-50
                         transition-colors text-left group'>
              <MapPin size={13} className='text-gray-300 group-hover:text-primary-400 shrink-0' />
              <span className='text-sm text-gray-700 group-hover:text-primary-600 font-medium'>
                {city.name}
              </span>
              {city.is_major && (
                <span className='ml-auto text-xs text-gray-400'>Capitale</span>
              )}
            </button>
          ))}
        </div>
      )}

      {error && <p className='text-red-500 text-xs mt-1'>{error}</p>}
    </div>
  )
}
