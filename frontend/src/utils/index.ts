/**
 * AES MARKET — Utilitaires frontend
 */

/**
 * Formate un prix avec sa devise
 * Ex: formatPrice(15000, 'XOF') → '15 000 XOF'
 */
export function formatPrice(amount: number | null | undefined, currency = 'XOF'): string {
  if (amount === null || amount === undefined) return 'Gratuit'
  return `${amount.toLocaleString('fr-FR')} ${currency}`
}

/**
 * Tronque un texte avec des points de suspension
 * Ex: truncate('Bonjour tout le monde', 10) → 'Bonjour...'
 */
export function truncate(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text
  return text.slice(0, maxLength).trimEnd() + '...'
}

/**
 * Génère les initiales d'un nom complet
 * Ex: getInitials('Kouassi Ake') → 'KA'
 */
export function getInitials(fullName: string): string {
  return fullName
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2)
}

/**
 * Retourne une couleur de badge selon le statut d'une annonce
 */
export function getStatusColor(status: string): string {
  const map: Record<string, string> = {
    active:   'bg-green-100 text-green-700',
    pending:  'bg-yellow-100 text-yellow-700',
    paused:   'bg-blue-100 text-blue-600',
    draft:    'bg-gray-100 text-gray-500',
    sold:     'bg-purple-100 text-purple-600',
    expired:  'bg-red-100 text-red-500',
    rejected: 'bg-red-100 text-red-600',
  }
  return map[status] ?? 'bg-gray-100 text-gray-500'
}

/**
 * Retourne le libellé français d'un statut
 */
export function getStatusLabel(status: string): string {
  const map: Record<string, string> = {
    active:   'Active',
    pending:  'En attente',
    paused:   'En pause',
    draft:    'Brouillon',
    sold:     'Vendu',
    expired:  'Expirée',
    rejected: 'Rejetée',
  }
  return map[status] ?? status
}

/**
 * Construit une URL de query string à partir d'un objet de filtres
 * Ex: buildQueryString({ q: 'voiture', city: 'Abidjan' }) → '?q=voiture&city=Abidjan'
 */
export function buildQueryString(params: Record<string, string | number | boolean | undefined>): string {
  const filtered = Object.entries(params).filter(
    ([, v]) => v !== undefined && v !== null && v !== ''
  )
  if (filtered.length === 0) return ''
  return '?' + filtered.map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`).join('&')
}

/**
 * Valide un numéro de téléphone africain basique
 */
export function isValidPhone(phone: string): boolean {
  const cleaned = phone.replace(/[\s\-().]/g, '')
  return /^\+?[0-9]{8,15}$/.test(cleaned)
}

/**
 * Valide une adresse email
 */
export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
}

/**
 * Retourne le nombre d'octets formaté en lisible
 * Ex: formatBytes(1048576) → '1 Mo'
 */
export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} o`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} Ko`
  return `${(bytes / (1024 * 1024)).toFixed(1)} Mo`
}

/**
 * Capitalise la première lettre d'une chaîne
 */
export function capitalize(str: string): string {
  if (!str) return ''
  return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase()
}
