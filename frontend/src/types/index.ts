/**
 * AES MARKET — Types TypeScript globaux
 */

// ─── Utilisateur ──────────────────────────
export interface User {
  id: string
  email: string
  full_name: string
  first_name: string
  last_name: string
  avatar?: string | null
  phone?: string | null
  bio?: string
  city?: string
  country: string
  address?: string
  account_type: 'personal' | 'professional'
  email_verified: boolean
  phone_verified: boolean
  identity_verified: boolean
  is_premium: boolean
  is_premium_active: boolean
  premium_expires_at?: string | null
  rating: number
  rating_count: number
  total_listings: number
  total_sales: number
  last_seen?: string | null
  status: 'active' | 'suspended' | 'banned'
  created_at: string
  profile?: UserProfile
}

export interface UserProfile {
  company_name?: string
  company_description?: string
  website?: string
  facebook?: string
  whatsapp?: string
  show_phone: boolean
  show_email: boolean
}

// ─── Catégorie ────────────────────────────
export interface Category {
  id: string
  name: string
  slug: string
  icon: string
  image?: string | null
  description?: string
  listing_count: number
  order: number
  full_path: string
  children: CategoryChild[]
}

export interface CategoryChild {
  id: string
  name: string
  slug: string
  icon: string
  listing_count: number
  order: number
}

// ─── Annonce ──────────────────────────────
export type ListingStatus = 'draft' | 'pending' | 'active' | 'paused' | 'sold' | 'expired' | 'rejected'
export type ListingCondition = 'new' | 'like_new' | 'good' | 'fair' | 'poor'
export type TransactionType = 'sell' | 'rent' | 'give' | 'exchange' | 'service'

export interface ListingImage {
  id: string
  image?: string
  cloudinary_url?: string
  is_cover: boolean
  order: number
  alt_text?: string
}

export interface ListingAttribute {
  id: string
  name: string
  value: string
  unit?: string
}

export interface ListingSeller {
  id: string
  full_name: string
  avatar_url?: string | null
  is_premium: boolean
  account_type: string
  city?: string
  rating: number
}

export interface Listing {
  id: string
  title: string
  slug: string
  description?: string
  reference_number: string
  seller: ListingSeller
  category: Category
  category_name?: string
  price?: number | null
  currency: string
  price_negotiable: boolean
  price_on_request: boolean
  formatted_price: string
  transaction_type: TransactionType
  condition: ListingCondition
  city: string
  country: string
  address?: string
  status: ListingStatus
  is_featured: boolean
  is_urgent: boolean
  is_top: boolean
  boost_level: number
  contact_phone?: string
  contact_whatsapp?: string
  show_phone: boolean
  views_count: number
  favorites_count: number
  messages_count: number
  cover_image?: string | null
  images?: ListingImage[]
  attributes?: ListingAttribute[]
  is_favorited?: boolean
  expires_at?: string | null
  created_at: string
  updated_at: string
}

// ─── Pagination ───────────────────────────
export interface PaginatedResponse<T> {
  pagination: {
    count: number
    total_pages: number
    current_page: number
    next: string | null
    previous: string | null
  }
  results: T[]
}

// ─── API Response ─────────────────────────
export interface ApiError {
  success: false
  status_code: number
  message: string
  errors: Record<string, string[]>
}

export interface ApiSuccess<T = void> {
  success: true
  message: string
  data?: T
}

// ─── Filtres recherche ────────────────────
export interface ListingFilters {
  q?: string
  category?: string
  city?: string
  country?: string
  min_price?: number
  max_price?: number
  condition?: ListingCondition
  transaction_type?: TransactionType
  is_featured?: boolean
  is_urgent?: boolean
  ordering?: string
  page?: number
  page_size?: number
}

// ─── Message / Conversation ───────────────
export interface Conversation {
  id: string
  listing: Pick<Listing, 'id' | 'title' | 'slug' | 'cover_image' | 'formatted_price'>
  buyer: Pick<User, 'id' | 'full_name' | 'avatar'>
  seller: Pick<User, 'id' | 'full_name' | 'avatar'>
  last_message_at?: string
  unread_count_buyer: number
  unread_count_seller: number
  created_at: string
}

export interface Message {
  id: string
  conversation: string
  sender: Pick<User, 'id' | 'full_name' | 'avatar'>
  message_type: 'text' | 'image' | 'offer' | 'system'
  content: string
  image?: string
  offer_amount?: number
  is_read: boolean
  created_at: string
}

// ─── Notification ─────────────────────────
export interface Notification {
  id: string
  notif_type: string
  title: string
  body: string
  is_read: boolean
  action_url?: string
  created_at: string
}
