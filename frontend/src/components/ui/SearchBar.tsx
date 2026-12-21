/**
 * AES MARKET — Composant SearchBar (Étape 4)
 * Recherche instantanée avec suggestions autocomplete.
 */
import React, { useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, MapPin, X, Loader2 } from 'lucide-react'
import { useSearchBar } from '@hooks/useSearch'
import type { SearchSuggestion } from '@hooks/useSearch'

interface SearchBarProps {
  placeholder?: string
  showCity?: boolean
  size?: 'sm' | 'md' | 'lg'
  className?: string
  onSearch?: (query: string, city: string) => void
}

export default function SearchBar({
  placeholder = 'Que cherchez-vous ?',
  showCity = true,
  size = 'md',
  className = '',
  onSearch,
}: SearchBarProps) {
  const navigate = useNavigate()
  const containerRef = useRef<HTMLDivElement>(null)

  const {
    query, setQuery,
    city, setCity,
    isOpen, setIsOpen,
    suggestions,
    isLoadingSuggestions,
    handleSelect,
    buildSearchUrl,
    reset,
  } = useSearchBar()

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (onSearch) {
      onSearch(query, city)
    } else {
      navigate(buildSearchUrl())
    }
    setIsOpen(false)
  }

  const handleSuggestionClick = (suggestion: SearchSuggestion) => {
    handleSelect(suggestion)
    navigate(suggestion.url)
  }

  // Tailles
  const inputClass = size === 'lg'
    ? 'py-4 text-base'
    : size === 'sm'
    ? 'py-2 text-sm'
    : 'py-3 text-sm'

  const btnClass = size === 'lg'
    ? 'px-8 py-4 text-base'
    : size === 'sm'
    ? 'px-4 py-2 text-sm'
    : 'px-6 py-3 text-sm'

  return (
    <div ref={containerRef} className={`search-container relative ${className}`}>
      <form onSubmit={handleSubmit}
        className='flex items-center bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden'>

        {/* Icône search */}
        <div className='pl-4 pr-2 shrink-0'>
          {isLoadingSuggestions
            ? <Loader2 size={18} className='text-primary-400 animate-spin' />
            : <Search size={18} className='text-gray-400' />
          }
        </div>

        {/* Input principal */}
        <input
          type='text'
          value={query}
          onChange={(e) => { setQuery(e.target.value); setIsOpen(true) }}
          onFocus={() => query.length >= 2 && setIsOpen(true)}
          placeholder={placeholder}
          className={`flex-1 outline-none text-gray-800 placeholder-gray-400 bg-transparent ${inputClass}`}
        />

        {/* Bouton clear */}
        {query && (
          <button type='button' onClick={reset}
            className='p-2 text-gray-300 hover:text-gray-500 transition-colors'>
            <X size={16} />
          </button>
        )}

        {/* Séparateur + Ville */}
        {showCity && (
          <>
            <div className='h-6 w-px bg-gray-200 mx-1 hidden sm:block' />
            <div className='hidden sm:flex items-center gap-1.5 px-3'>
              <MapPin size={15} className='text-gray-400 shrink-0' />
              <input
                type='text'
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder='Ville'
                className={`w-24 outline-none text-gray-700 placeholder-gray-400 bg-transparent text-sm ${inputClass}`}
              />
            </div>
          </>
        )}

        {/* Bouton rechercher */}
        <button type='submit'
          className={`bg-primary-500 hover:bg-primary-600 text-white font-semibold
                      transition-colors shrink-0 rounded-r-2xl ${btnClass}`}>
          Rechercher
        </button>
      </form>

      {/* ── Liste de suggestions ─────────────── */}
      {isOpen && suggestions.length > 0 && (
        <div className='absolute top-full left-0 right-0 mt-2 bg-white rounded-2xl shadow-xl
                        border border-gray-100 z-50 overflow-hidden animate-slide-up'>

          {/* Grouper par type */}
          {(['listing', 'category', 'city'] as const).map((type) => {
            const group = suggestions.filter((s) => s.type === type)
            if (group.length === 0) return null

            const labels: Record<string, string> = {
              listing:  '🔍 Annonces',
              category: '📂 Catégories',
              city:     '📍 Villes',
            }

            return (
              <div key={type}>
                <p className='text-xs font-semibold text-gray-400 px-4 pt-3 pb-1 uppercase tracking-wide'>
                  {labels[type]}
                </p>
                {group.map((suggestion, i) => (
                  <button
                    key={i}
                    type='button'
                    onClick={() => handleSuggestionClick(suggestion)}
                    className='w-full flex items-start gap-3 px-4 py-2.5 hover:bg-gray-50
                               transition-colors text-left group'>
                    <div className='flex-1 min-w-0'>
                      <p className='text-sm font-medium text-gray-800 truncate
                                   group-hover:text-primary-600 transition-colors'>
                        {suggestion.label}
                      </p>
                      <p className='text-xs text-gray-400 truncate'>{suggestion.sublabel}</p>
                    </div>
                  </button>
                ))}
              </div>
            )
          })}

          {/* Voir tous les résultats */}
          <div className='border-t border-gray-100 px-4 py-3'>
            <button
              type='button'
              onClick={handleSubmit as any}
              className='text-sm text-primary-500 hover:text-primary-600 font-medium
                         flex items-center gap-1.5 transition-colors'>
              <Search size={14} />
              Voir tous les résultats pour « {query} »
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
