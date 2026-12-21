/**
 * AES MARKET — Page Messagerie complète (Étape 5)
 * Liste des conversations + Chat temps réel
 */
import React, { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { Send, ArrowLeft, MessageCircle, Package, Clock, Check, CheckCheck } from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'
import { fr } from 'date-fns/locale'
import { useConversations, useMessages, useChatWebSocket, useSendMessage } from '@hooks/useMessages'
import { useAuthStore } from '@store/index'
import { PageSpinner } from '@components/ui/index'

export default function MessagesPage() {
  const { conversationId } = useParams<{ conversationId?: string }>()
  const navigate = useNavigate()
  const { user }  = useAuthStore()
  const bottomRef = useRef<HTMLDivElement>(null)
  const [input, setInput]     = useState('')
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768)
  const showList = !conversationId || !isMobile
  const showChat = !!conversationId

  const { data: conversationsData, isLoading: loadingConvs } = useConversations()
  const { data: historyData }  = useMessages(conversationId)
  const { messages: wsMessages, sendMessage: wsSend, isConnected, isTyping, typingUser, setMessages } = useChatWebSocket(conversationId)
  const sendREST = useSendMessage(conversationId)

  const conversations = conversationsData?.results || []

  // Fusionner historique DB + messages WS
  const allMessages = React.useMemo(() => {
    const history = historyData?.results || []
    const wsIds   = new Set(wsMessages.map((m) => m.id))
    const filtered = history.filter((m: any) => !wsIds.has(m.id))
    return [...filtered, ...wsMessages]
  }, [historyData, wsMessages])

  // Scroll vers le bas à chaque nouveau message
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [allMessages])

  // Détecter mobile
  useEffect(() => {
    const handler = () => setIsMobile(window.innerWidth < 768)
    window.addEventListener('resize', handler)
    return () => window.removeEventListener('resize', handler)
  }, [])

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault()
    if (!input.trim()) return
    const content = input.trim()
    setInput('')
    // Préférer WS, fallback REST
    const sent = wsSend(content)
    if (!sent) sendREST.mutate({ content })
  }

  const activeConv = conversations.find((c: any) => String(c.id) === conversationId)

  if (loadingConvs) return <PageSpinner />

  return (
    <div className='h-[calc(100vh-64px)] flex overflow-hidden bg-gray-50'>

      {/* ── Liste des conversations ─────────────────────── */}
      {showList && (
        <div className={`${isMobile ? 'w-full' : 'w-80'} bg-white border-r border-gray-100 flex flex-col shrink-0`}>
          <div className='p-4 border-b border-gray-100'>
            <h1 className='text-lg font-display font-bold text-gray-900 flex items-center gap-2'>
              <MessageCircle size={20} className='text-primary-500' /> Messages
            </h1>
          </div>

          {conversations.length === 0 ? (
            <div className='flex-1 flex flex-col items-center justify-center p-8 text-center'>
              <MessageCircle size={40} className='text-gray-200 mb-3' />
              <p className='text-gray-500 text-sm font-medium'>Aucune conversation</p>
              <p className='text-gray-400 text-xs mt-1'>
                Contactez un vendeur depuis une annonce
              </p>
            </div>
          ) : (
            <div className='flex-1 overflow-y-auto'>
              {conversations.map((conv: any) => {
                const isActive  = String(conv.id) === conversationId
                const unread    = conv.unread_count
                const lastMsg   = conv.last_message
                const otherUser = conv.other_user

                return (
                  <button key={conv.id}
                    onClick={() => navigate(`/messages/${conv.id}`)}
                    className={`w-full flex items-start gap-3 px-4 py-3 border-b border-gray-50 transition-colors text-left
                      ${isActive ? 'bg-primary-50' : 'hover:bg-gray-50'}`}>
                    {/* Avatar */}
                    <div className='w-11 h-11 rounded-full overflow-hidden bg-primary-100 shrink-0 flex items-center justify-center'>
                      {otherUser?.avatar_url
                        ? <img src={otherUser.avatar_url} alt='' className='w-full h-full object-cover' />
                        : <span className='text-primary-600 font-bold'>{otherUser?.full_name?.[0]}</span>
                      }
                    </div>
                    {/* Infos */}
                    <div className='flex-1 min-w-0'>
                      <div className='flex items-center justify-between mb-0.5'>
                        <span className={`text-sm font-semibold truncate ${isActive ? 'text-primary-700' : 'text-gray-900'}`}>
                          {otherUser?.full_name}
                        </span>
                        {conv.last_message_at && (
                          <span className='text-xs text-gray-400 shrink-0 ml-2'>
                            {formatDistanceToNow(new Date(conv.last_message_at), { locale: fr, addSuffix: false })}
                          </span>
                        )}
                      </div>
                      <p className='text-xs text-gray-500 truncate mb-0.5'>
                        📦 {conv.listing_info?.title}
                      </p>
                      {lastMsg && (
                        <p className={`text-xs truncate ${unread > 0 ? 'font-semibold text-gray-800' : 'text-gray-400'}`}>
                          {lastMsg.is_mine ? '→ ' : ''}{lastMsg.content || (lastMsg.message_type === 'image' ? '📷 Image' : '💰 Offre')}
                        </p>
                      )}
                    </div>
                    {unread > 0 && (
                      <span className='shrink-0 w-5 h-5 bg-primary-500 text-white text-xs rounded-full flex items-center justify-center font-bold'>
                        {unread}
                      </span>
                    )}
                  </button>
                )
              })}
            </div>
          )}
        </div>
      )}

      {/* ── Zone de chat ────────────────────────────────── */}
      {showChat && (
        <div className='flex-1 flex flex-col min-w-0'>
          {/* Header */}
          <div className='bg-white border-b border-gray-100 px-4 py-3 flex items-center gap-3 shrink-0'>
            {isMobile && (
              <button onClick={() => navigate('/messages')} className='text-gray-500 hover:text-gray-700'>
                <ArrowLeft size={20} />
              </button>
            )}
            {activeConv && (
              <>
                <div className='w-9 h-9 rounded-full overflow-hidden bg-primary-100 shrink-0 flex items-center justify-center'>
                  {activeConv.other_user?.avatar_url
                    ? <img src={activeConv.other_user.avatar_url} alt='' className='w-full h-full object-cover' />
                    : <span className='text-primary-600 font-bold text-sm'>
                        {activeConv.other_user?.full_name?.[0]}
                      </span>
                  }
                </div>
                <div className='flex-1 min-w-0'>
                  <p className='font-semibold text-gray-900 text-sm truncate'>
                    {activeConv.other_user?.full_name}
                  </p>
                  <p className='text-xs text-gray-400 truncate flex items-center gap-1'>
                    <Package size={10} /> {activeConv.listing_info?.title}
                  </p>
                </div>
                <div className={`w-2 h-2 rounded-full shrink-0 ${isConnected ? 'bg-green-400' : 'bg-gray-300'}`}
                  title={isConnected ? 'Connecté' : 'Hors ligne'} />
              </>
            )}
          </div>

          {/* Messages */}
          <div className='flex-1 overflow-y-auto px-4 py-4 space-y-3'>
            {allMessages.length === 0 && (
              <div className='flex flex-col items-center justify-center h-full text-center py-10'>
                <MessageCircle size={36} className='text-gray-200 mb-3' />
                <p className='text-gray-400 text-sm'>Démarrez la conversation</p>
              </div>
            )}
            {allMessages.map((msg: any, i) => {
              const isMine = msg.is_mine ?? (msg.sender?.id === user?.id || msg.sender_id === user?.id)
              return (
                <div key={msg.id || i} className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[75%] rounded-2xl px-4 py-2.5 ${
                    isMine
                      ? 'bg-primary-500 text-white rounded-br-sm'
                      : 'bg-white text-gray-800 rounded-bl-sm shadow-card'
                  }`}>
                    {msg.message_type === 'offer' ? (
                      <div>
                        <p className='text-xs font-semibold mb-1 opacity-80'>💰 Offre de prix</p>
                        <p className='text-lg font-bold'>
                          {Number(msg.offer_amount).toLocaleString('fr-FR')} XOF
                        </p>
                      </div>
                    ) : (
                      <p className='text-sm leading-relaxed'>{msg.content}</p>
                    )}
                    <div className={`flex items-center gap-1 mt-1 ${isMine ? 'justify-end' : 'justify-start'}`}>
                      <span className={`text-xs ${isMine ? 'text-white/60' : 'text-gray-400'}`}>
                        {msg.created_at
                          ? new Date(msg.created_at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
                          : ''}
                      </span>
                      {isMine && (
                        msg.is_read
                          ? <CheckCheck size={12} className='text-white/70' />
                          : <Check size={12} className='text-white/50' />
                      )}
                    </div>
                  </div>
                </div>
              )
            })}
            {isTyping && (
              <div className='flex justify-start'>
                <div className='bg-white rounded-2xl rounded-bl-sm px-4 py-2.5 shadow-card'>
                  <div className='flex items-center gap-1'>
                    <span className='text-xs text-gray-400'>{typingUser} écrit</span>
                    <div className='flex gap-0.5 ml-1'>
                      {[0, 1, 2].map((i) => (
                        <div key={i} className='w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce'
                          style={{ animationDelay: `${i * 0.15}s` }} />
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {/* Input */}
          <form onSubmit={handleSend}
            className='bg-white border-t border-gray-100 px-4 py-3 flex items-end gap-2 shrink-0'>
            <input
              type='text'
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder='Votre message...'
              className='form-input flex-1 py-2.5 resize-none text-sm'
            />
            <button type='submit'
              disabled={!input.trim()}
              className='btn-primary py-2.5 px-4 shrink-0 disabled:opacity-50'>
              <Send size={18} />
            </button>
          </form>
        </div>
      )}

      {/* Placeholder si aucune conversation sélectionnée (desktop) */}
      {!isMobile && !conversationId && conversations.length > 0 && (
        <div className='flex-1 flex flex-col items-center justify-center text-center bg-gray-50'>
          <MessageCircle size={48} className='text-gray-200 mb-4' />
          <p className='text-gray-500 font-medium'>Sélectionnez une conversation</p>
        </div>
      )}
    </div>
  )
}
