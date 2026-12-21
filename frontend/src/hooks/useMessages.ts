/**
 * AES MARKET — Hooks messagerie (Étape 5)
 */
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useRef, useEffect, useState, useCallback } from 'react'
import toast from 'react-hot-toast'
import { apiClient } from '@api/client'
import { useAuthStore } from '@store/index'

// ─── API helpers ──────────────────────────────────────────────────────────────
const messagesAPI = {
  listConversations: () => apiClient.get('/messages/'),
  startConversation: (listingId: string, message: string) =>
    apiClient.post('/messages/start/', { listing_id: listingId, initial_message: message }),
  getMessages: (conversationId: number | string) =>
    apiClient.get(`/messages/${conversationId}/messages/`),
  sendMessage: (conversationId: number | string, content: string, type = 'text') =>
    apiClient.post(`/messages/${conversationId}/send/`, { content, message_type: type }),
  markRead: (conversationId: number | string) =>
    apiClient.post(`/messages/${conversationId}/read/`),
  archive: (conversationId: number | string) =>
    apiClient.post(`/messages/${conversationId}/archive/`),
  getUnreadCount: () => apiClient.get('/messages/unread-count/'),
}

// ─── Hook liste des conversations ─────────────────────────────────────────────
export function useConversations() {
  return useQuery({
    queryKey: ['conversations'],
    queryFn: () => messagesAPI.listConversations(),
    select: (res) => res.data,
    refetchInterval: 30000, // Rafraîchir toutes les 30s
  })
}

// ─── Hook messages d'une conversation ─────────────────────────────────────────
export function useMessages(conversationId: number | string | undefined) {
  return useQuery({
    queryKey: ['messages', conversationId],
    queryFn: () => messagesAPI.getMessages(conversationId!),
    select: (res) => res.data,
    enabled: !!conversationId,
    refetchInterval: false, // Le WS gère les mises à jour temps réel
  })
}

// ─── Hook démarrer une conversation ───────────────────────────────────────────
export function useStartConversation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ listingId, message }: { listingId: string; message: string }) =>
      messagesAPI.startConversation(listingId, message),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['conversations'] })
      toast.success('Message envoyé !')
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.error || 'Erreur lors de l\'envoi.')
    },
  })
}

// ─── Hook envoyer un message (REST fallback) ───────────────────────────────────
export function useSendMessage(conversationId: number | string | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ content, type }: { content: string; type?: string }) =>
      messagesAPI.sendMessage(conversationId!, content, type),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['messages', conversationId] })
    },
    onError: () => toast.error('Erreur lors de l\'envoi.'),
  })
}

// ─── Hook badge non lus ────────────────────────────────────────────────────────
export function useUnreadCount() {
  const { isAuthenticated } = useAuthStore()
  return useQuery({
    queryKey: ['unread-count'],
    queryFn: () => messagesAPI.getUnreadCount(),
    select: (res) => res.data.unread_count as number,
    enabled: isAuthenticated,
    refetchInterval: 60000, // Toutes les 60s
  })
}

// ─── Hook WebSocket chat temps réel ───────────────────────────────────────────
export interface WsMessage {
  id: number
  sender_id: string
  sender_name: string
  content: string
  message_type: string
  offer_amount?: string
  created_at: string
  is_mine: boolean
}

export function useChatWebSocket(conversationId: number | string | undefined) {
  const [messages, setMessages] = useState<WsMessage[]>([])
  const [isConnected, setIsConnected]   = useState(false)
  const [isTyping, setIsTyping]         = useState(false)
  const [typingUser, setTypingUser]     = useState('')
  const wsRef = useRef<WebSocket | null>(null)
  const typingTimerRef = useRef<NodeJS.Timeout>()
  const { user } = useAuthStore()

  // Connexion WebSocket
  useEffect(() => {
    if (!conversationId) return

    const token = localStorage.getItem('aes_access_token')
    const wsUrl = `${import.meta.env.VITE_WS_URL || 'ws://localhost:8000/ws'}/chat/${conversationId}/?token=${token}`

    const ws = new WebSocket(wsUrl)
    wsRef.current = ws

    ws.onopen = () => {
      setIsConnected(true)
      // Marquer les messages comme lus à la connexion
      ws.send(JSON.stringify({ action: 'mark_read' }))
    }

    ws.onclose = () => setIsConnected(false)

    ws.onmessage = (event) => {
      const data = JSON.parse(event.data)

      if (data.type === 'message') {
        setMessages((prev) => {
          // Éviter les doublons
          if (prev.find((m) => m.id === data.id)) return prev
          return [...prev, data]
        })
      } else if (data.type === 'typing') {
        if (!data.is_mine) {
          setIsTyping(data.is_typing)
          setTypingUser(data.user_name)
          // Arrêter l'indicateur après 3s
          clearTimeout(typingTimerRef.current)
          if (data.is_typing) {
            typingTimerRef.current = setTimeout(() => setIsTyping(false), 3000)
          }
        }
      }
    }

    return () => {
      ws.close()
      clearTimeout(typingTimerRef.current)
    }
  }, [conversationId])

  // Envoyer un message via WS
  const sendMessage = useCallback((content: string, type = 'text', offerAmount?: number) => {
    if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return false
    wsRef.current.send(JSON.stringify({
      action:       'send_message',
      content,
      message_type: type,
      offer_amount: offerAmount,
    }))
    return true
  }, [])

  // Envoyer indicateur de frappe
  const sendTyping = useCallback((isTypingNow: boolean) => {
    if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return
    wsRef.current.send(JSON.stringify({ action: 'typing', is_typing: isTypingNow }))
  }, [])

  return {
    messages, setMessages,
    isConnected, isTyping, typingUser,
    sendMessage, sendTyping,
  }
}
