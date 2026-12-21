/**
 * AES MARKET — Hooks Paiements (Étape 7)
 */
import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { apiClient } from '@api/client'

// ─── Types ────────────────────────────────────────────────────────────────────

export interface PricingPlan {
  id: number
  name: string
  plan_type: 'boost' | 'premium' | 'top' | 'urgent'
  price_xof: number
  price_usd: number
  duration_days: number
  description: string
  features: string[]
}

export interface Payment {
  id: string
  payment_type: string
  payment_type_label: string
  provider: string
  provider_label: string
  status: string
  status_label: string
  amount: string
  currency: string
  description: string
  service_expires_at: string | null
  created_at: string
}

export interface InitiatePayload {
  plan_type: string
  provider:  'orange_money' | 'moov_money' | 'stripe'
  phone_number?: string
  listing_id?: string
}

// ─── Plans tarifaires ─────────────────────────────────────────────────────────

export function usePricingPlans() {
  return useQuery({
    queryKey: ['pricing-plans'],
    queryFn: async () => {
      const { data } = await apiClient.get('/payments/plans/')
      return data as PricingPlan[]
    },
    staleTime: 30 * 60 * 1000,
  })
}

// ─── Historique paiements ─────────────────────────────────────────────────────

export function usePaymentHistory() {
  return useQuery({
    queryKey: ['payment-history'],
    queryFn: async () => {
      const { data } = await apiClient.get('/payments/history/')
      return data as Payment[]
    },
  })
}

// ─── Initier un paiement ──────────────────────────────────────────────────────

export function useInitiatePayment() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (payload: InitiatePayload) => {
      const { data } = await apiClient.post('/payments/initiate/', payload)
      return data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['payment-history'] })
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.error || 'Erreur lors de l\'initiation du paiement.')
    },
  })
}

// ─── Vérifier un paiement ─────────────────────────────────────────────────────

export function useVerifyPayment() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (paymentId: string) => {
      const { data } = await apiClient.post('/payments/verify/', { payment_id: paymentId })
      return data
    },
    onSuccess: (data) => {
      if (data.success) {
        toast.success('Paiement validé ! Service activé. 🎉')
        queryClient.invalidateQueries({ queryKey: ['payment-history'] })
        queryClient.invalidateQueries({ queryKey: ['user', 'me'] })
      }
    },
    onError: () => toast.error('Erreur lors de la vérification.'),
  })
}

// ─── Hook flux de paiement complet ────────────────────────────────────────────

export function usePaymentFlow() {
  const [step, setStep] = useState<'select' | 'provider' | 'phone' | 'processing' | 'done'>('select')
  const [selectedPlan, setSelectedPlan] = useState<PricingPlan | null>(null)
  const [provider, setProvider]         = useState<string>('')
  const [phone, setPhone]               = useState<string>('')
  const [paymentId, setPaymentId]       = useState<string>('')
  const [error, setError]               = useState<string>('')

  const initiateMutation = useInitiatePayment()
  const verifyMutation   = useVerifyPayment()

  const selectPlan = (plan: PricingPlan) => {
    setSelectedPlan(plan)
    setStep('provider')
  }

  const selectProvider = (prov: string) => {
    setProvider(prov)
    if (prov === 'orange_money' || prov === 'moov_money') {
      setStep('phone')
    } else {
      handleInitiate(prov, '')
    }
  }

  const handleInitiate = async (prov: string, phoneNumber: string, listingId?: string) => {
    if (!selectedPlan) return
    setStep('processing')
    setError('')
    try {
      const result = await initiateMutation.mutateAsync({
        plan_type:    selectedPlan.plan_type,
        provider:     prov as any,
        phone_number: phoneNumber,
        listing_id:   listingId,
      })
      setPaymentId(result.payment_id)
      // Pour Orange/Moov : redirection vers URL de paiement
      if (result.payment_url) {
        window.location.href = result.payment_url
        return
      }
      // Pour Stripe : retourner les données pour le composant Stripe
      setStep('done')
    } catch {
      setStep('provider')
    }
  }

  const handleVerify = async () => {
    if (!paymentId) return
    const result = await verifyMutation.mutateAsync(paymentId)
    if (result?.success) setStep('done')
  }

  const reset = () => {
    setStep('select')
    setSelectedPlan(null)
    setProvider('')
    setPhone('')
    setPaymentId('')
    setError('')
  }

  return {
    step, selectedPlan, provider, phone, paymentId, error,
    isLoading: initiateMutation.isPending || verifyMutation.isPending,
    selectPlan, selectProvider,
    handleInitiate, handleVerify, reset,
    setPhone,
  }
}
