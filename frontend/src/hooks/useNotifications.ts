/**
 * AES MARKET — Hooks Notifications (Étape 9)
 */
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { apiClient } from '@api/client'
import { useAuthStore } from '@store/index'

export interface AppNotification {
  id: number
  notif_type: string
  title: string
  body: string
  is_read: boolean
  action_url: string
  data: Record<string, any>
  created_at: string
}

export interface CategorySubscription {
  id: number
  category: number
  category_name: string
  category_icon: string
  category_slug: string
  keywords: string
  max_price: number | null
  city: string
  created_at: string
}

// ─── Liste + badge non lus ────────────────────────────────────────────────────
export function useNotifications() {
  const { isAuthenticated } = useAuthStore()
  return useQuery({
    queryKey: ['notifications'],
    queryFn: async () => {
      const { data } = await apiClient.get('/notifications/')
      return data as { results: AppNotification[]; unread_count: number }
    },
    enabled: isAuthenticated,
    refetchInterval: 30000,
  })
}

// ─── Marquer tout comme lu ────────────────────────────────────────────────────
export function useMarkAllRead() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => apiClient.post('/notifications/mark-all-read/'),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  })
}

// ─── Marquer une notif lue ────────────────────────────────────────────────────
export function useMarkRead() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => apiClient.post(`/notifications/${id}/read/`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  })
}

// ─── Supprimer une notif ──────────────────────────────────────────────────────
export function useDeleteNotification() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => apiClient.delete(`/notifications/${id}/delete/`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  })
}

// ─── Abonnements catégories ───────────────────────────────────────────────────
export function useCategorySubscriptions() {
  const { isAuthenticated } = useAuthStore()
  return useQuery({
    queryKey: ['subscriptions'],
    queryFn: async () => {
      const { data } = await apiClient.get('/notifications/subscriptions/')
      return data as CategorySubscription[]
    },
    enabled: isAuthenticated,
  })
}

export function useSubscribeCategory() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: { category: number; keywords?: string; max_price?: number; city?: string }) =>
      apiClient.post('/notifications/subscriptions/subscribe/', payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['subscriptions'] })
      toast.success('Abonnement activé ! Vous recevrez des alertes.')
    },
    onError: (err: any) =>
      toast.error(err.response?.data?.error || 'Erreur lors de l\'abonnement.'),
  })
}

export function useUnsubscribeCategory() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (categoryId: number) =>
      apiClient.delete(`/notifications/subscriptions/${categoryId}/unsubscribe/`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['subscriptions'] })
      toast.success('Désabonné.')
    },
  })
}

// ─── Recommandations ──────────────────────────────────────────────────────────
export function useRecommendations() {
  const { isAuthenticated } = useAuthStore()
  return useQuery({
    queryKey: ['recommendations'],
    queryFn: async () => {
      const { data } = await apiClient.get('/notifications/recommendations/')
      return data
    },
    enabled: isAuthenticated,
    staleTime: 10 * 60 * 1000,
  })
}

// ─── Enregistrer token push ───────────────────────────────────────────────────
export function useRegisterPushToken() {
  return useMutation({
    mutationFn: ({ token, platform }: { token: string; platform: string }) =>
      apiClient.post('/notifications/push/register/', { token, platform }),
    onError: () => {},
  })
}
