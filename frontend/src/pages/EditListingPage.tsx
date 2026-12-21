/**
 * AES MARKET — Page Modification d'une annonce
 * Charge les données existantes et permet la modification complète.
 */
import React, { useState, useEffect } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { useQuery, useMutation } from '@tanstack/react-query'
import { Save, ArrowLeft, Trash2, Eye, AlertCircle } from 'lucide-react'
import toast from 'react-hot-toast'
import { listingsAPI, categoriesAPI } from '@api/client'
import { Spinner } from '@components/ui/index'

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
const CURRENCIES = ['XOF', 'XAF', 'GHS', 'NGN', 'USD', 'EUR']

export default function EditListingPage() {
  const { slug } = useParams<{ slug: string }>()
  const navigate = useNavigate()
  const [form, setForm] = useState<any>(null)
  const [errors, setErrors] = useState<Record<string, string>>({})

  // Charger l'annonce existante
  const { data: listing, isLoading, isError } = useQuery({
    queryKey: ['listing', slug],
    queryFn: () => listingsAPI.get(slug!),
    select: (res) => res.data,
    enabled: !!slug,
  })

  // Charger les catégories
  const { data: categories } = useQuery({
    queryKey: ['categories'],
    queryFn: () => categoriesAPI.list(),
    select: (res) => res.data,
  })

  // Initialiser le formulaire avec les données existantes
  useEffect(() => {
    if (listing) {
      setForm({
        title:            listing.title || '',
        description:      listing.description || '',
        category:         listing.category?.id || '',
        price:            listing.price || '',
        currency:         listing.currency || 'XOF',
        price_negotiable: listing.price_negotiable || false,
        price_on_request: listing.price_on_request || false,
        transaction_type: listing.transaction_type || 'sell',
        condition:        listing.condition || 'good',
        city:             listing.city || '',
        country:          listing.country || 'CI',
        address:          listing.address || '',
        contact_phone:    listing.contact_phone || '',
        contact_whatsapp: listing.contact_whatsapp || '',
        show_phone:       listing.show_phone ?? true,
      })
    }
  }, [listing])

  const set = (field: string) => (e: React.ChangeEvent<any>) => {
    const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value
    setForm((f: any) => ({ ...f, [field]: value }))
    setErrors((prev) => ({ ...prev, [field]: '' }))
  }

  // Mutation mise à jour
  const updateMutation = useMutation({
    mutationFn: (data: any) => listingsAPI.update(slug!, data),
    onSuccess: () => {
      toast.success('Annonce mise à jour ✅')
      navigate(`/annonces/${slug}`)
    },
    onError: (err: any) => {
      const apiErrors = err.response?.data?.errors || {}
      if (typeof apiErrors === 'object') {
        const fieldErrors: Record<string, string> = {}
        Object.entries(apiErrors).forEach(([k, v]) => {
          fieldErrors[k] = Array.isArray(v) ? v[0] : String(v)
        })
        setErrors(fieldErrors)
      }
      toast.error(err.response?.data?.message || 'Erreur lors de la mise à jour.')
    },
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const payload = {
      ...form,
      price: form.price_on_request ? null : (form.price ? Number(form.price) : null),
    }
    updateMutation.mutate(payload)
  }

  if (isLoading) {
    return (
      <div className='flex items-center justify-center min-h-[60vh]'>
        <Spinner size='lg' />
      </div>
    )
  }

  if (isError || !listing) {
    return (
      <div className='max-w-2xl mx-auto px-4 py-16 text-center'>
        <AlertCircle size={48} className='text-red-400 mx-auto mb-3' />
        <h2 className='text-xl font-bold text-gray-800 mb-2'>Annonce introuvable</h2>
        <Link to='/mes-annonces' className='btn-primary px-5 py-2.5'>← Mes annonces</Link>
      </div>
    )
  }

  if (!form) return null

  return (
    <div className='max-w-2xl mx-auto px-4 py-8'>

      {/* En-tête */}
      <div className='flex items-center justify-between mb-6'>
        <div>
          <Link to='/mes-annonces'
            className='inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700 mb-2'>
            <ArrowLeft size={15} /> Mes annonces
          </Link>
          <h1 className='text-2xl font-display font-bold text-gray-900'>
            Modifier l'annonce
          </h1>
          <p className='text-xs text-gray-400 mt-0.5'>Réf : {listing.reference_number}</p>
        </div>
        <Link to={`/annonces/${slug}`}
          className='btn-ghost border border-gray-200 py-2 px-3 text-sm'>
          <Eye size={15} /> Voir l'annonce
        </Link>
      </div>

      <form onSubmit={handleSubmit} className='space-y-5'>

        {/* ── Titre ─────────────────────────────── */}
        <div className='bg-white rounded-2xl p-5 shadow-card'>
          <h2 className='font-semibold text-gray-800 mb-4'>Informations principales</h2>

          <div className='space-y-4'>
            <div>
              <label className='block text-sm font-medium text-gray-700 mb-1.5'>
                Titre <span className='text-red-400'>*</span>
              </label>
              <input type='text' value={form.title} onChange={set('title')}
                maxLength={150} required
                className={`form-input ${errors.title ? 'border-red-300' : ''}`} />
              {errors.title && <p className='text-red-500 text-xs mt-1'>{errors.title}</p>}
              <p className='text-xs text-gray-400 mt-1 text-right'>{form.title.length}/150</p>
            </div>

            <div>
              <label className='block text-sm font-medium text-gray-700 mb-1.5'>
                Description <span className='text-red-400'>*</span>
              </label>
              <textarea value={form.description} onChange={set('description')}
                rows={6} required
                className={`form-input resize-none ${errors.description ? 'border-red-300' : ''}`} />
              {errors.description && <p className='text-red-500 text-xs mt-1'>{errors.description}</p>}
            </div>

            <div>
              <label className='block text-sm font-medium text-gray-700 mb-1.5'>Catégorie</label>
              <select value={form.category} onChange={set('category')} className='form-input cursor-pointer'>
                {(categories || []).map((cat: any) => (
                  <option key={cat.id} value={cat.id}>{cat.icon} {cat.name}</option>
                ))}
              </select>
            </div>

            <div className='grid grid-cols-2 gap-4'>
              <div>
                <label className='block text-sm font-medium text-gray-700 mb-1.5'>Type</label>
                <select value={form.transaction_type} onChange={set('transaction_type')} className='form-input cursor-pointer'>
                  {TRANSACTION_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>{t.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className='block text-sm font-medium text-gray-700 mb-1.5'>État</label>
                <select value={form.condition} onChange={set('condition')} className='form-input cursor-pointer'>
                  {CONDITIONS.map((c) => (
                    <option key={c.value} value={c.value}>{c.label}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* ── Prix ──────────────────────────────── */}
        <div className='bg-white rounded-2xl p-5 shadow-card'>
          <h2 className='font-semibold text-gray-800 mb-4'>Prix</h2>

          <label className='flex items-center gap-2 cursor-pointer mb-4'>
            <input type='checkbox' checked={form.price_on_request} onChange={set('price_on_request')}
              className='w-4 h-4 accent-primary-500' />
            <span className='text-sm text-gray-700'>Prix sur demande</span>
          </label>

          {!form.price_on_request && (
            <div className='space-y-3'>
              <div className='flex gap-2'>
                <input type='number' value={form.price} onChange={set('price')} min='0'
                  placeholder='Montant'
                  className={`form-input flex-1 ${errors.price ? 'border-red-300' : ''}`} />
                <select value={form.currency} onChange={set('currency')} className='form-input w-24 cursor-pointer'>
                  {CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              {errors.price && <p className='text-red-500 text-xs'>{errors.price}</p>}
              <label className='flex items-center gap-2 cursor-pointer'>
                <input type='checkbox' checked={form.price_negotiable} onChange={set('price_negotiable')}
                  className='w-4 h-4 accent-primary-500' />
                <span className='text-sm text-gray-700'>Prix négociable</span>
              </label>
            </div>
          )}
        </div>

        {/* ── Localisation ──────────────────────── */}
        <div className='bg-white rounded-2xl p-5 shadow-card'>
          <h2 className='font-semibold text-gray-800 mb-4'>Localisation</h2>
          <div className='grid grid-cols-2 gap-4'>
            <div>
              <label className='block text-sm font-medium text-gray-700 mb-1.5'>
                Ville <span className='text-red-400'>*</span>
              </label>
              <input type='text' value={form.city} onChange={set('city')} required
                className={`form-input ${errors.city ? 'border-red-300' : ''}`} />
              {errors.city && <p className='text-red-500 text-xs mt-1'>{errors.city}</p>}
            </div>
            <div>
              <label className='block text-sm font-medium text-gray-700 mb-1.5'>Pays</label>
              <select value={form.country} onChange={set('country')} className='form-input cursor-pointer'>
                {[['CI',"Côte d'Ivoire"],['SN','Sénégal'],['BJ','Bénin'],['TG','Togo'],
                  ['BF','Burkina Faso'],['CM','Cameroun'],['GH','Ghana'],['NG','Nigeria']
                ].map(([code, name]) => (
                  <option key={code} value={code}>{name}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* ── Contact ───────────────────────────── */}
        <div className='bg-white rounded-2xl p-5 shadow-card'>
          <h2 className='font-semibold text-gray-800 mb-4'>Contact</h2>
          <div className='space-y-3'>
            <div>
              <label className='block text-sm font-medium text-gray-700 mb-1.5'>Téléphone</label>
              <input type='tel' value={form.contact_phone} onChange={set('contact_phone')}
                placeholder='+225 07 00 00 00' className='form-input' />
            </div>
            <div>
              <label className='block text-sm font-medium text-gray-700 mb-1.5'>WhatsApp</label>
              <input type='tel' value={form.contact_whatsapp} onChange={set('contact_whatsapp')}
                placeholder='+225 07 00 00 00' className='form-input' />
            </div>
            <label className='flex items-center gap-2 cursor-pointer'>
              <input type='checkbox' checked={form.show_phone} onChange={set('show_phone')}
                className='w-4 h-4 accent-primary-500' />
              <span className='text-sm text-gray-700'>Afficher le numéro publiquement</span>
            </label>
          </div>
        </div>

        {/* ── Actions ───────────────────────────── */}
        <div className='flex gap-3'>
          <Link to={`/annonces/${slug}`}
            className='btn-ghost border border-gray-200 px-5 py-3 flex-1 justify-center text-sm'>
            Annuler
          </Link>
          <button type='submit'
            disabled={updateMutation.isPending}
            className='btn-primary flex-1 justify-center py-3'>
            {updateMutation.isPending
              ? <><Spinner size='sm' /> Enregistrement...</>
              : <><Save size={16} /> Enregistrer les modifications</>
            }
          </button>
        </div>

      </form>
    </div>
  )
}
