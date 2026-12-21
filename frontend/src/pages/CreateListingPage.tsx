/**
 * AES MARKET — Page Publication d'une annonce
 */
import React, { useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery, useMutation } from '@tanstack/react-query'
import { Upload, X, Image as ImageIcon, MapPin, DollarSign, Tag, Info } from 'lucide-react'
import toast from 'react-hot-toast'
import { listingsAPI, categoriesAPI } from '@api/client'
import { Spinner } from '@components/ui/index'

const TRANSACTION_TYPES = [
  { value: 'sell',     label: 'Vente' },
  { value: 'rent',     label: 'Location' },
  { value: 'give',     label: 'Don gratuit' },
  { value: 'exchange', label: 'Échange' },
  { value: 'service',  label: 'Service' },
]
const CONDITIONS = [
  { value: 'new',      label: 'Neuf' },
  { value: 'like_new', label: 'Comme neuf' },
  { value: 'good',     label: 'Bon état' },
  { value: 'fair',     label: 'État moyen' },
  { value: 'poor',     label: 'Mauvais état' },
]
const CURRENCIES = ['XOF', 'XAF', 'GHS', 'NGN', 'USD', 'EUR']
const STEPS = ['Catégorie', 'Détails', 'Prix', 'Photos', 'Contact']

export default function CreateListingPage() {
  const navigate = useNavigate()
  const fileRef = useRef<HTMLInputElement>(null)
  const [step, setStep] = useState(0)
  const [images, setImages] = useState<File[]>([])
  const [previews, setPreviews] = useState<string[]>([])
  const [form, setForm] = useState({
    category: '',
    title: '',
    description: '',
    transaction_type: 'sell',
    condition: 'good',
    price: '',
    currency: 'XOF',
    price_negotiable: false,
    price_on_request: false,
    city: '',
    country: 'CI',
    address: '',
    contact_phone: '',
    contact_whatsapp: '',
    show_phone: true,
  })

  const set = (field: string) => (e: React.ChangeEvent<any>) => {
    const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value
    setForm((f) => ({ ...f, [field]: value }))
  }

  const { data: categories } = useQuery({
    queryKey: ['categories'],
    queryFn: () => categoriesAPI.list(),
    select: (res) => res.data,
  })

  // Sélection de photos
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || [])
    const newFiles = [...images, ...files].slice(0, 10)
    setImages(newFiles)
    const newPreviews = newFiles.map((f) => URL.createObjectURL(f))
    setPreviews(newPreviews)
  }

  const removeImage = (i: number) => {
    setImages((imgs) => imgs.filter((_, idx) => idx !== i))
    setPreviews((ps) => ps.filter((_, idx) => idx !== i))
  }

  // Créer l'annonce
  const createMutation = useMutation({
    mutationFn: async () => {
      // 1. Créer l'annonce
      const payload = {
        ...form,
        price: form.price_on_request ? undefined : (form.price ? Number(form.price) : undefined),
      }
      const { data: listing } = await listingsAPI.create(payload as any)

      // 2. Uploader les images
      for (let i = 0; i < images.length; i++) {
        await listingsAPI.uploadImage(listing.slug, images[i], i === 0)
      }
      return listing
    },
    onSuccess: (listing) => {
      toast.success('Annonce publiée avec succès ! 🎉')
      navigate(`/annonces/${listing.slug}`)
    },
    onError: (err: any) => {
      const msg = err.response?.data?.message || 'Erreur lors de la publication.'
      toast.error(msg)
    },
  })

  const canNext = () => {
    if (step === 0) return !!form.category
    if (step === 1) return form.title.length >= 10 && form.description.length >= 20
    if (step === 2) return form.price_on_request || !!form.price || form.transaction_type === 'give'
    if (step === 3) return true
    if (step === 4) return !!form.city
    return true
  }

  return (
    <div className='max-w-2xl mx-auto px-4 py-8'>

      {/* En-tête */}
      <h1 className='text-2xl font-display font-bold text-gray-900 mb-2'>Publier une annonce</h1>

      {/* Stepper */}
      <div className='flex items-center gap-0 mb-8 mt-4'>
        {STEPS.map((label, i) => (
          <React.Fragment key={i}>
            <div className='flex flex-col items-center'>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold transition-all ${
                i < step ? 'bg-green-500 text-white'
                : i === step ? 'bg-primary-500 text-white ring-4 ring-primary-100'
                : 'bg-gray-100 text-gray-400'
              }`}>
                {i < step ? '✓' : i + 1}
              </div>
              <span className={`text-xs mt-1 font-medium ${i === step ? 'text-primary-500' : 'text-gray-400'}`}>
                {label}
              </span>
            </div>
            {i < STEPS.length - 1 && (
              <div className={`flex-1 h-0.5 mx-1 mb-4 transition-all ${i < step ? 'bg-green-500' : 'bg-gray-200'}`} />
            )}
          </React.Fragment>
        ))}
      </div>

      {/* Contenu de l'étape */}
      <div className='bg-white rounded-2xl p-6 shadow-card min-h-[320px]'>

        {/* Étape 0 : Catégorie */}
        {step === 0 && (
          <div>
            <h2 className='font-semibold text-gray-800 mb-4 flex items-center gap-2'>
              <Tag size={18} className='text-primary-500' /> Choisissez une catégorie
            </h2>
            <div className='grid grid-cols-2 sm:grid-cols-3 gap-3'>
              {(categories || []).map((cat: any) => (
                <button key={cat.id} type='button'
                  onClick={() => setForm((f) => ({ ...f, category: cat.id }))}
                  className={`flex items-center gap-2 p-3 rounded-xl border-2 text-left transition-all text-sm font-medium ${
                    form.category === cat.id
                      ? 'border-primary-500 bg-primary-50 text-primary-700'
                      : 'border-gray-100 hover:border-primary-200 text-gray-600'
                  }`}>
                  <span className='text-xl'>{cat.icon}</span>
                  <span className='leading-tight'>{cat.name}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Étape 1 : Titre & Description */}
        {step === 1 && (
          <div className='space-y-4'>
            <h2 className='font-semibold text-gray-800 mb-2 flex items-center gap-2'>
              <Info size={18} className='text-primary-500' /> Décrivez votre annonce
            </h2>
            <div>
              <label className='block text-sm font-medium text-gray-700 mb-1.5'>
                Titre <span className='text-gray-400 text-xs'>(10-150 caractères)</span>
              </label>
              <input type='text' value={form.title} onChange={set('title')}
                maxLength={150} placeholder='Ex : iPhone 14 Pro Max 256Go — Parfait état'
                className='form-input' />
              <p className='text-xs text-gray-400 mt-1 text-right'>{form.title.length}/150</p>
            </div>
            <div>
              <label className='block text-sm font-medium text-gray-700 mb-1.5'>
                Description <span className='text-gray-400 text-xs'>(min 20 caractères)</span>
              </label>
              <textarea value={form.description} onChange={set('description')}
                rows={6} placeholder='Décrivez votre article en détail : état, caractéristiques, raison de la vente...'
                className='form-input resize-none' />
              <p className='text-xs text-gray-400 mt-1 text-right'>{form.description.length} caractères</p>
            </div>
            <div className='grid grid-cols-2 gap-4'>
              <div>
                <label className='block text-sm font-medium text-gray-700 mb-1.5'>Type d'annonce</label>
                <select value={form.transaction_type} onChange={set('transaction_type')} className='form-input cursor-pointer'>
                  {TRANSACTION_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                </select>
              </div>
              <div>
                <label className='block text-sm font-medium text-gray-700 mb-1.5'>État de l'article</label>
                <select value={form.condition} onChange={set('condition')} className='form-input cursor-pointer'>
                  {CONDITIONS.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
                </select>
              </div>
            </div>
          </div>
        )}

        {/* Étape 2 : Prix */}
        {step === 2 && (
          <div className='space-y-4'>
            <h2 className='font-semibold text-gray-800 mb-2 flex items-center gap-2'>
              <DollarSign size={18} className='text-primary-500' /> Définissez votre prix
            </h2>

            <label className='flex items-center gap-3 cursor-pointer p-3 rounded-xl border border-gray-100 hover:border-primary-200 transition-colors'>
              <input type='checkbox' checked={form.price_on_request} onChange={set('price_on_request')}
                className='w-4 h-4 accent-primary-500' />
              <div>
                <p className='text-sm font-medium text-gray-800'>Prix sur demande</p>
                <p className='text-xs text-gray-400'>Le prix sera communiqué directement à l'acheteur</p>
              </div>
            </label>

            {!form.price_on_request && (
              <>
                <div>
                  <label className='block text-sm font-medium text-gray-700 mb-1.5'>Prix</label>
                  <div className='flex gap-2'>
                    <input type='number' value={form.price} onChange={set('price')} min='0'
                      placeholder='0' className='form-input flex-1' />
                    <select value={form.currency} onChange={set('currency')}
                      className='form-input w-24 cursor-pointer'>
                      {CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                </div>
                <label className='flex items-center gap-2 cursor-pointer'>
                  <input type='checkbox' checked={form.price_negotiable} onChange={set('price_negotiable')}
                    className='w-4 h-4 accent-primary-500' />
                  <span className='text-sm text-gray-700'>Prix négociable</span>
                </label>
              </>
            )}
          </div>
        )}

        {/* Étape 3 : Photos */}
        {step === 3 && (
          <div>
            <h2 className='font-semibold text-gray-800 mb-1 flex items-center gap-2'>
              <ImageIcon size={18} className='text-primary-500' /> Ajoutez des photos
            </h2>
            <p className='text-xs text-gray-400 mb-4'>Maximum 10 photos. La 1ère sera la photo principale.</p>

            {/* Zone de drop */}
            <button type='button' onClick={() => fileRef.current?.click()}
              className='w-full border-2 border-dashed border-gray-200 hover:border-primary-400 rounded-2xl p-8 text-center transition-colors group'>
              <Upload size={32} className='mx-auto text-gray-300 group-hover:text-primary-400 mb-2 transition-colors' />
              <p className='text-sm text-gray-500'>Cliquez pour ajouter des photos</p>
              <p className='text-xs text-gray-400 mt-1'>JPG, PNG — max 5 Mo par image</p>
            </button>
            <input ref={fileRef} type='file' accept='image/*' multiple onChange={handleFileChange} className='hidden' />

            {/* Prévisualisation */}
            {previews.length > 0 && (
              <div className='grid grid-cols-3 sm:grid-cols-5 gap-2 mt-4'>
                {previews.map((src, i) => (
                  <div key={i} className='relative aspect-square rounded-xl overflow-hidden bg-gray-100'>
                    <img src={src} alt={`Photo ${i + 1}`} className='w-full h-full object-cover' />
                    {i === 0 && (
                      <div className='absolute bottom-0 left-0 right-0 bg-primary-500/80 text-white text-xs text-center py-0.5'>
                        Principale
                      </div>
                    )}
                    <button type='button' onClick={() => removeImage(i)}
                      className='absolute top-1 right-1 w-5 h-5 bg-red-500 text-white rounded-full flex items-center justify-center'>
                      <X size={12} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Étape 4 : Contact & Localisation */}
        {step === 4 && (
          <div className='space-y-4'>
            <h2 className='font-semibold text-gray-800 mb-2 flex items-center gap-2'>
              <MapPin size={18} className='text-primary-500' /> Localisation & contact
            </h2>
            <div className='grid grid-cols-2 gap-4'>
              <div>
                <label className='block text-sm font-medium text-gray-700 mb-1.5'>Ville *</label>
                <input type='text' value={form.city} onChange={set('city')} placeholder='Ex : Abidjan'
                  required className='form-input' />
              </div>
              <div>
                <label className='block text-sm font-medium text-gray-700 mb-1.5'>Pays</label>
                <select value={form.country} onChange={set('country')} className='form-input cursor-pointer'>
                  {[['CI',"Côte d'Ivoire"],['SN','Sénégal'],['BJ','Bénin'],['TG','Togo'],['BF','Burkina Faso'],['CM','Cameroun'],['GH','Ghana'],['NG','Nigeria']].map(([code, name]) => (
                    <option key={code} value={code}>{name}</option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label className='block text-sm font-medium text-gray-700 mb-1.5'>Téléphone de contact</label>
              <input type='tel' value={form.contact_phone} onChange={set('contact_phone')}
                placeholder='+225 07 00 00 00 00' className='form-input' />
            </div>
            <div>
              <label className='block text-sm font-medium text-gray-700 mb-1.5'>WhatsApp</label>
              <input type='tel' value={form.contact_whatsapp} onChange={set('contact_whatsapp')}
                placeholder='+225 07 00 00 00 00' className='form-input' />
            </div>
            <label className='flex items-center gap-2 cursor-pointer'>
              <input type='checkbox' checked={form.show_phone} onChange={set('show_phone')}
                className='w-4 h-4 accent-primary-500' />
              <span className='text-sm text-gray-700'>Afficher mon numéro publiquement</span>
            </label>
          </div>
        )}
      </div>

      {/* Navigation étapes */}
      <div className='flex items-center justify-between mt-5'>
        <button type='button' onClick={() => setStep((s) => s - 1)} disabled={step === 0}
          className='btn-ghost border border-gray-200 px-5 py-2.5 disabled:opacity-40'>
          ← Précédent
        </button>

        {step < STEPS.length - 1 ? (
          <button type='button' onClick={() => setStep((s) => s + 1)} disabled={!canNext()}
            className='btn-primary px-6 py-2.5 disabled:opacity-50 disabled:cursor-not-allowed'>
            Suivant →
          </button>
        ) : (
          <button type='button'
            onClick={() => createMutation.mutate()}
            disabled={createMutation.isPending || !canNext()}
            className='btn-primary px-8 py-2.5 disabled:opacity-50'>
            {createMutation.isPending
              ? <><Spinner size='sm' /> Publication...</>
              : '🚀 Publier l\'annonce'}
          </button>
        )}
      </div>
    </div>
  )
}
