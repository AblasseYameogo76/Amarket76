/**
 * AES MARKET — Page Paiement & Plans tarifaires (Étape 7)
 */
import React, { useState } from 'react'
import { useSearchParams, useNavigate } from 'react-router-dom'
import { Check, Smartphone, CreditCard, Star, Zap, ArrowLeft } from 'lucide-react'
import { usePricingPlans, usePaymentFlow } from '@hooks/usePayments'
import { Spinner } from '@components/ui/index'
import type { PricingPlan } from '@hooks/usePayments'

const PROVIDER_OPTIONS = [
  { value: 'orange_money', label: 'Orange Money',       icon: '🟠', color: 'border-orange-400 bg-orange-50' },
  { value: 'moov_money',   label: 'Moov Money (Flooz)', icon: '🔵', color: 'border-blue-400 bg-blue-50' },
  { value: 'stripe',       label: 'Carte bancaire',     icon: '💳', color: 'border-purple-400 bg-purple-50' },
]

const PLAN_ICONS: Record<string, string> = {
  boost:   '⭐',
  top:     '🔝',
  urgent:  '🔥',
  premium: '👑',
}

export default function PaymentPage() {
  const [searchParams]   = useSearchParams()
  const navigate         = useNavigate()
  const listingId        = searchParams.get('listing_id') || undefined
  const preselect        = searchParams.get('plan')

  const { data: plans = [], isLoading } = usePricingPlans()

  const {
    step, selectedPlan, provider, phone, isLoading: payLoading,
    selectPlan, selectProvider, handleInitiate, handleVerify, reset, setPhone,
  } = usePaymentFlow()

  // Présélectionner un plan depuis l'URL
  React.useEffect(() => {
    if (preselect && plans.length > 0) {
      const plan = plans.find((p) => p.plan_type === preselect)
      if (plan) selectPlan(plan)
    }
  }, [preselect, plans])

  if (isLoading) {
    return (
      <div className='flex items-center justify-center min-h-[60vh]'>
        <Spinner size='lg' />
      </div>
    )
  }

  return (
    <div className='max-w-3xl mx-auto px-4 py-8'>

      {/* En-tête */}
      <div className='mb-8 text-center'>
        <h1 className='text-3xl font-display font-bold text-gray-900 mb-2'>
          Boostez votre visibilité
        </h1>
        <p className='text-gray-500'>
          Choisissez un plan pour augmenter la portée de vos annonces.
        </p>
      </div>

      {/* ── Étape 1 : Sélection du plan ──── */}
      {step === 'select' && (
        <div className='grid grid-cols-1 sm:grid-cols-2 gap-4'>
          {plans.map((plan) => (
            <PlanCard
              key={plan.id}
              plan={plan}
              onSelect={() => selectPlan(plan)}
            />
          ))}
        </div>
      )}

      {/* ── Étape 2 : Sélection du provider ── */}
      {step === 'provider' && selectedPlan && (
        <div className='bg-white rounded-2xl p-6 shadow-card max-w-md mx-auto'>
          <button onClick={reset} className='flex items-center gap-1.5 text-sm text-gray-400 hover:text-gray-600 mb-5'>
            <ArrowLeft size={15} /> Changer de plan
          </button>

          <div className='bg-gray-50 rounded-xl p-3 mb-6 flex items-center gap-3'>
            <span className='text-2xl'>{PLAN_ICONS[selectedPlan.plan_type]}</span>
            <div>
              <p className='font-semibold text-gray-900'>{selectedPlan.name}</p>
              <p className='text-primary-500 font-bold'>
                {Number(selectedPlan.price_xof).toLocaleString('fr-FR')} XOF
              </p>
            </div>
          </div>

          <h2 className='font-bold text-gray-900 mb-4'>Choisissez votre moyen de paiement</h2>
          <div className='space-y-3'>
            {PROVIDER_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                onClick={() => selectProvider(opt.value)}
                className={`w-full flex items-center gap-4 p-4 rounded-2xl border-2 
                           hover:shadow-md transition-all text-left ${opt.color}`}>
                <span className='text-3xl'>{opt.icon}</span>
                <div>
                  <p className='font-semibold text-gray-900'>{opt.label}</p>
                  <p className='text-xs text-gray-500'>
                    {opt.value === 'stripe' ? 'Visa, Mastercard' : 'Paiement mobile Afrique'}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ── Étape 3 : Saisie numéro de téléphone ── */}
      {step === 'phone' && selectedPlan && (
        <div className='bg-white rounded-2xl p-6 shadow-card max-w-md mx-auto'>
          <button onClick={() => { reset(); selectPlan(selectedPlan) }}
            className='flex items-center gap-1.5 text-sm text-gray-400 hover:text-gray-600 mb-5'>
            <ArrowLeft size={15} /> Changer de moyen de paiement
          </button>

          <div className='text-center mb-6'>
            <div className='w-14 h-14 bg-orange-100 rounded-full flex items-center justify-center mx-auto mb-3'>
              <Smartphone size={28} className='text-orange-500' />
            </div>
            <h2 className='font-bold text-gray-900 mb-1'>Entrez votre numéro</h2>
            <p className='text-sm text-gray-400'>
              {provider === 'orange_money' ? 'Orange Money' : 'Moov Money (Flooz)'}
            </p>
          </div>

          <div className='space-y-4'>
            <div>
              <label className='block text-sm font-medium text-gray-700 mb-1.5'>
                Numéro de téléphone
              </label>
              <input
                type='tel'
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder='+225 07 00 00 00 00'
                className='form-input'
                autoFocus
              />
              <p className='text-xs text-gray-400 mt-1'>
                Format international requis : +225XXXXXXXXXX
              </p>
            </div>

            <div className='bg-yellow-50 border border-yellow-200 rounded-xl p-3 text-sm text-yellow-700'>
              📱 Vous recevrez une notification de confirmation sur ce numéro.
            </div>

            <button
              onClick={() => handleInitiate(provider, phone, listingId)}
              disabled={!phone.trim() || payLoading}
              className='btn-primary w-full justify-center py-3 disabled:opacity-50'>
              {payLoading
                ? <><Spinner size='sm' /> Traitement...</>
                : `Payer ${Number(selectedPlan.price_xof).toLocaleString('fr-FR')} XOF`}
            </button>
          </div>
        </div>
      )}

      {/* ── Étape traitement ── */}
      {step === 'processing' && (
        <div className='text-center py-16'>
          <Spinner size='lg' />
          <p className='text-gray-600 mt-4 font-medium'>Traitement du paiement...</p>
          <p className='text-gray-400 text-sm mt-1'>Veuillez patienter</p>
        </div>
      )}

      {/* ── Étape succès ── */}
      {step === 'done' && (
        <div className='text-center py-16 max-w-sm mx-auto'>
          <div className='w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4'>
            <Check size={36} className='text-green-500' />
          </div>
          <h2 className='text-2xl font-display font-bold text-gray-900 mb-2'>Paiement réussi ! 🎉</h2>
          <p className='text-gray-500 mb-6'>
            Votre service a été activé avec succès.
          </p>
          <div className='flex gap-3'>
            <button onClick={() => navigate('/mes-annonces')} className='btn-secondary flex-1 py-2.5'>
              Mes annonces
            </button>
            <button onClick={reset} className='btn-primary flex-1 py-2.5'>
              Nouveau boost
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

// ─── Composant carte plan ──────────────────────────────────────────────────────
function PlanCard({ plan, onSelect }: { plan: PricingPlan; onSelect: () => void }) {
  const isPremium = plan.plan_type === 'premium'

  return (
    <div className={`relative bg-white rounded-2xl p-6 shadow-card hover:shadow-card-hover
                     transition-all border-2 cursor-pointer group
                     ${isPremium ? 'border-primary-400' : 'border-gray-100 hover:border-primary-200'}`}
      onClick={onSelect}>

      {isPremium && (
        <div className='absolute -top-3 left-1/2 -translate-x-1/2'>
          <span className='bg-primary-500 text-white text-xs font-bold px-3 py-1 rounded-full'>
            ⭐ Recommandé
          </span>
        </div>
      )}

      <div className='text-3xl mb-3'>{PLAN_ICONS[plan.plan_type]}</div>
      <h3 className='font-display font-bold text-gray-900 text-lg mb-1'>{plan.name}</h3>
      <p className='text-gray-500 text-sm mb-4 leading-relaxed'>{plan.description}</p>

      <div className='mb-4'>
        <span className='text-3xl font-bold text-gray-900'>
          {Number(plan.price_xof).toLocaleString('fr-FR')}
        </span>
        <span className='text-gray-500 text-sm ml-1'>XOF / {plan.duration_days}j</span>
      </div>

      <ul className='space-y-1.5 mb-5'>
        {plan.features.map((feature, i) => (
          <li key={i} className='flex items-start gap-2 text-sm text-gray-600'>
            <Check size={14} className='text-green-500 mt-0.5 shrink-0' />
            {feature}
          </li>
        ))}
      </ul>

      <button className={`w-full py-3 rounded-xl font-semibold text-sm transition-all
        ${isPremium
          ? 'bg-primary-500 hover:bg-primary-600 text-white shadow-primary'
          : 'bg-gray-100 hover:bg-primary-50 text-gray-800 group-hover:text-primary-600'}`}>
        Choisir ce plan →
      </button>
    </div>
  )
}
