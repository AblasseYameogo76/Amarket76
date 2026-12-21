/**
 * AES MARKET — Composant FilterPanel (Étape 4)
 * Filtres avancés : prix, catégorie, ville, état, type de transaction.
 */
import React, { useState, useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import { X, SlidersHorizontal, ChevronDown, ChevronUp } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { categoriesAPI } from '@api/client'
import { usePriceRange } from '@hooks/useSearch'

const CONDITIONS = [
  { value: 'new',      label: '✨ Neuf' },
  { value: 'like_new', label: '🌟 Comme neuf' },
  { value: 'good',     label: '👍 Bon état' },
  { value: 'fair',     label: '🤝 État moyen' },
  { value: 'poor',     label: '⚠️ Mauvais état' },
]

const TRANSACTION_TYPES = [
  { value: 'sell',     label: '💰 Vente' },
  { value: 'rent',     label: '🔑 Location' },
  { value: 'give',     label: '🎁 Don gratuit' },
  { value: 'exchange', label: '🔄 Échange' },
  { value: 'service',  label: '🛠️ Service' },
]

const COUNTRIES = [
  { code: 'CI', name: "Côte d'Ivoire" },
  { code: 'SN', name: 'Sénégal' },
  { code: 'BJ', name: 'Bénin' },
  { code: 'TG', name: 'Togo' },
  { code: 'BF', name: 'Burkina Faso' },
  { code: 'CM', name: 'Cameroun' },
  { code: 'GH', name: 'Ghana' },
  { code: 'NG', name: 'Nigeria' },
]

interface FilterPanelProps {
  isVisible: boolean
  onClose: () => void
}

// ─── Composant section pliable ────────────────────────────────────────────────
function Section({ title, children, defaultOpen = true }: {
  title: string
  children: React.ReactNode
  defaultOpen?: boolean
}) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <div className='border-b border-gray-100 pb-4 mb-4'>
      <button
        type='button'
        onClick={() => setOpen(!open)}
        className='flex items-center justify-between w-full mb-3'>
        <span className='text-sm font-semibold text-gray-800'>{title}</span>
        {open ? <ChevronUp size={16} className='text-gray-400' /> : <ChevronDown size={16} className='text-gray-400' />}
      </button>
      {open && <div>{children}</div>}
    </div>
  )
}

// ─── Composant principal ──────────────────────────────────────────────────────
export default function FilterPanel({ isVisible, onClose }: FilterPanelProps) {
  const [searchParams, setSearchParams] = useSearchParams()

  // Lire les filtres actuels depuis l'URL
  const [localFilters, setLocalFilters] = useState({
    category:         searchParams.get('category') || '',
    city:             searchParams.get('city') || '',
    country:          searchParams.get('country') || '',
    min_price:        searchParams.get('min_price') || '',
    max_price:        searchParams.get('max_price') || '',
    condition:        searchParams.getAll('condition') as string[],
    transaction_type: searchParams.getAll('transaction_type') as string[],
    is_featured:      searchParams.get('is_featured') || '',
    is_urgent:        searchParams.get('is_urgent') || '',
    price_negotiable: searchParams.get('price_negotiable') || '',
  })

  // Catégories
  const { data: categories } = useQuery({
    queryKey: ['categories'],
    queryFn: () => categoriesAPI.list(),
    select: (res) => res.data,
    staleTime: 15 * 60 * 1000,
  })

  // Fourchette de prix suggérée
  const { data: priceRange } = usePriceRange(localFilters.category)

  const set = (field: string) => (value: any) => {
    setLocalFilters((f) => ({ ...f, [field]: value }))
  }

  const toggleMulti = (field: 'condition' | 'transaction_type', value: string) => {
    setLocalFilters((f) => {
      const current = f[field] as string[]
      return {
        ...f,
        [field]: current.includes(value)
          ? current.filter((v) => v !== value)
          : [...current, value],
      }
    })
  }

  const applyFilters = () => {
    const params = new URLSearchParams(searchParams)

    // Supprimer tous les filtres existants
    ['category','city','country','min_price','max_price','condition',
     'transaction_type','is_featured','is_urgent','price_negotiable'].forEach(k => {
      params.delete(k)
    })

    // Appliquer les nouveaux
    if (localFilters.category)           params.set('category',         localFilters.category)
    if (localFilters.city)               params.set('city',             localFilters.city)
    if (localFilters.country)            params.set('country',          localFilters.country)
    if (localFilters.min_price)          params.set('min_price',        localFilters.min_price)
    if (localFilters.max_price)          params.set('max_price',        localFilters.max_price)
    if (localFilters.is_featured)        params.set('is_featured',      localFilters.is_featured)
    if (localFilters.is_urgent)          params.set('is_urgent',        localFilters.is_urgent)
    if (localFilters.price_negotiable)   params.set('price_negotiable', localFilters.price_negotiable)

    localFilters.condition.forEach(v        => params.append('condition',        v))
    localFilters.transaction_type.forEach(v => params.append('transaction_type', v))

    params.set('page', '1')
    setSearchParams(params)
    onClose()
  }

  const resetFilters = () => {
    setLocalFilters({
      category: '', city: '', country: '', min_price: '', max_price: '',
      condition: [], transaction_type: [], is_featured: '', is_urgent: '', price_negotiable: '',
    })
    const params = new URLSearchParams()
    params.set('ordering', '-created_at')
    setSearchParams(params)
    onClose()
  }

  const hasFilters = !!(
    localFilters.category || localFilters.city || localFilters.country ||
    localFilters.min_price || localFilters.max_price ||
    localFilters.condition.length || localFilters.transaction_type.length ||
    localFilters.is_featured || localFilters.is_urgent
  )

  if (!isVisible) return null

  return (
    <>
      {/* Overlay mobile */}
      <div className='fixed inset-0 bg-black/40 z-40 md:hidden' onClick={onClose} />

      {/* Panneau */}
      <div className='fixed md:relative inset-y-0 left-0 z-50 md:z-auto
                      w-80 md:w-64 bg-white md:bg-transparent shadow-2xl md:shadow-none
                      overflow-y-auto md:overflow-visible
                      animate-slide-up md:animate-none'>

        <div className='p-5 md:p-0'>
          {/* En-tête mobile */}
          <div className='flex items-center justify-between mb-5 md:hidden'>
            <div className='flex items-center gap-2'>
              <SlidersHorizontal size={18} className='text-primary-500' />
              <h3 className='font-bold text-gray-900'>Filtres</h3>
            </div>
            <button onClick={onClose} className='p-1 text-gray-400 hover:text-gray-600'>
              <X size={20} />
            </button>
          </div>

          {/* ── Catégorie ──────────────────────── */}
          <Section title='Catégorie'>
            <div className='space-y-1'>
              <button
                type='button'
                onClick={() => set('category')('')}
                className={`w-full text-left text-sm px-2 py-1.5 rounded-lg transition-colors
                  ${!localFilters.category ? 'bg-primary-50 text-primary-600 font-medium' : 'text-gray-600 hover:bg-gray-50'}`}>
                Toutes les catégories
              </button>
              {(categories || []).map((cat: any) => (
                <button
                  key={cat.slug}
                  type='button'
                  onClick={() => set('category')(cat.slug)}
                  className={`w-full text-left text-sm px-2 py-1.5 rounded-lg transition-colors flex items-center gap-2
                    ${localFilters.category === cat.slug
                      ? 'bg-primary-50 text-primary-600 font-medium'
                      : 'text-gray-600 hover:bg-gray-50'}`}>
                  <span>{cat.icon}</span>
                  <span className='truncate'>{cat.name}</span>
                  {cat.listing_count > 0 && (
                    <span className='ml-auto text-xs text-gray-400'>{cat.listing_count}</span>
                  )}
                </button>
              ))}
            </div>
          </Section>

          {/* ── Prix ───────────────────────────── */}
          <Section title='Prix (XOF)'>
            {priceRange && (
              <p className='text-xs text-gray-400 mb-2'>
                De {priceRange.min_price.toLocaleString('fr-FR')} à {priceRange.max_price.toLocaleString('fr-FR')} XOF
              </p>
            )}
            <div className='flex items-center gap-2'>
              <input
                type='number'
                placeholder='Min'
                value={localFilters.min_price}
                onChange={(e) => set('min_price')(e.target.value)}
                className='form-input text-sm py-2 w-full'
              />
              <span className='text-gray-400 text-sm shrink-0'>–</span>
              <input
                type='number'
                placeholder='Max'
                value={localFilters.max_price}
                onChange={(e) => set('max_price')(e.target.value)}
                className='form-input text-sm py-2 w-full'
              />
            </div>
            <label className='flex items-center gap-2 cursor-pointer mt-2'>
              <input
                type='checkbox'
                checked={localFilters.price_negotiable === 'true'}
                onChange={(e) => set('price_negotiable')(e.target.checked ? 'true' : '')}
                className='w-4 h-4 accent-primary-500'
              />
              <span className='text-sm text-gray-600'>Prix négociable uniquement</span>
            </label>
          </Section>

          {/* ── Localisation ───────────────────── */}
          <Section title='Localisation'>
            <div className='space-y-3'>
              <input
                type='text'
                placeholder='Ville (ex : Abidjan)'
                value={localFilters.city}
                onChange={(e) => set('city')(e.target.value)}
                className='form-input text-sm py-2'
              />
              <select
                value={localFilters.country}
                onChange={(e) => set('country')(e.target.value)}
                className='form-input text-sm py-2 cursor-pointer'>
                <option value=''>Tous les pays</option>
                {COUNTRIES.map((c) => (
                  <option key={c.code} value={c.code}>{c.name}</option>
                ))}
              </select>
            </div>
          </Section>

          {/* ── État ───────────────────────────── */}
          <Section title='État'>
            <div className='space-y-1'>
              {CONDITIONS.map((c) => (
                <label key={c.value} className='flex items-center gap-2 cursor-pointer py-1'>
                  <input
                    type='checkbox'
                    checked={localFilters.condition.includes(c.value)}
                    onChange={() => toggleMulti('condition', c.value)}
                    className='w-4 h-4 accent-primary-500'
                  />
                  <span className='text-sm text-gray-700'>{c.label}</span>
                </label>
              ))}
            </div>
          </Section>

          {/* ── Type ───────────────────────────── */}
          <Section title='Type d'annonce'>
            <div className='space-y-1'>
              {TRANSACTION_TYPES.map((t) => (
                <label key={t.value} className='flex items-center gap-2 cursor-pointer py-1'>
                  <input
                    type='checkbox'
                    checked={localFilters.transaction_type.includes(t.value)}
                    onChange={() => toggleMulti('transaction_type', t.value)}
                    className='w-4 h-4 accent-primary-500'
                  />
                  <span className='text-sm text-gray-700'>{t.label}</span>
                </label>
              ))}
            </div>
          </Section>

          {/* ── Options ────────────────────────── */}
          <Section title='Options' defaultOpen={false}>
            <div className='space-y-2'>
              <label className='flex items-center gap-2 cursor-pointer'>
                <input
                  type='checkbox'
                  checked={localFilters.is_featured === 'true'}
                  onChange={(e) => set('is_featured')(e.target.checked ? 'true' : '')}
                  className='w-4 h-4 accent-primary-500'
                />
                <span className='text-sm text-gray-700'>⭐ À la une uniquement</span>
              </label>
              <label className='flex items-center gap-2 cursor-pointer'>
                <input
                  type='checkbox'
                  checked={localFilters.is_urgent === 'true'}
                  onChange={(e) => set('is_urgent')(e.target.checked ? 'true' : '')}
                  className='w-4 h-4 accent-primary-500'
                />
                <span className='text-sm text-gray-700'>🔥 Urgent uniquement</span>
              </label>
            </div>
          </Section>

          {/* ── Boutons d'action ───────────────── */}
          <div className='space-y-2 mt-4 pt-2 border-t border-gray-100'>
            <button
              type='button'
              onClick={applyFilters}
              className='btn-primary w-full justify-center py-2.5'>
              Appliquer les filtres
            </button>
            {hasFilters && (
              <button
                type='button'
                onClick={resetFilters}
                className='w-full text-sm text-red-400 hover:text-red-500 py-2 transition-colors'>
                Effacer tous les filtres
              </button>
            )}
          </div>
        </div>
      </div>
    </>
  )
}
