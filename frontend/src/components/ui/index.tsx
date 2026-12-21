/**
 * AES MARKET — Composants UI utilitaires
 */

// ─── Spinner ──────────────────────────────
interface SpinnerProps {
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

export function Spinner({ size = 'md', className = '' }: SpinnerProps) {
  const sizes = { sm: 'w-4 h-4', md: 'w-6 h-6', lg: 'w-10 h-10' }
  return (
    <div className={`${sizes[size]} border-2 border-gray-200 border-t-primary-500 rounded-full animate-spin ${className}`} />
  )
}

export function PageSpinner() {
  return (
    <div className='flex flex-col items-center justify-center min-h-[50vh] gap-3'>
      <Spinner size='lg' />
      <p className='text-sm text-gray-400'>Chargement...</p>
    </div>
  )
}

// ─── Skeleton loader ──────────────────────
export function ListingCardSkeleton() {
  return (
    <div className='bg-white rounded-2xl overflow-hidden border border-gray-100 animate-pulse'>
      <div className='aspect-[4/3] bg-gray-200' />
      <div className='p-3 space-y-2'>
        <div className='h-4 bg-gray-200 rounded-lg w-3/4' />
        <div className='h-4 bg-gray-200 rounded-lg w-1/2' />
        <div className='h-3 bg-gray-100 rounded-lg w-2/3' />
      </div>
    </div>
  )
}

export function ListingDetailSkeleton() {
  return (
    <div className='max-w-6xl mx-auto px-4 py-6 animate-pulse'>
      <div className='grid grid-cols-1 lg:grid-cols-3 gap-6'>
        <div className='lg:col-span-2 space-y-4'>
          <div className='aspect-video bg-gray-200 rounded-2xl' />
          <div className='h-8 bg-gray-200 rounded-lg w-3/4' />
          <div className='h-6 bg-gray-200 rounded-lg w-1/3' />
          <div className='space-y-2'>
            <div className='h-4 bg-gray-100 rounded w-full' />
            <div className='h-4 bg-gray-100 rounded w-full' />
            <div className='h-4 bg-gray-100 rounded w-2/3' />
          </div>
        </div>
        <div className='space-y-4'>
          <div className='h-48 bg-gray-200 rounded-2xl' />
          <div className='h-24 bg-gray-200 rounded-2xl' />
        </div>
      </div>
    </div>
  )
}

// ─── État vide ────────────────────────────
interface EmptyStateProps {
  icon?: string
  title: string
  description?: string
  actionLabel?: string
  onAction?: () => void
  actionHref?: string
}

export function EmptyState({
  icon = '📭',
  title,
  description,
  actionLabel,
  onAction,
  actionHref,
}: EmptyStateProps) {
  return (
    <div className='flex flex-col items-center justify-center text-center py-16 px-4'>
      <div className='text-6xl mb-4'>{icon}</div>
      <h3 className='text-xl font-semibold text-gray-800 mb-2'>{title}</h3>
      {description && (
        <p className='text-gray-500 text-sm max-w-sm mb-6'>{description}</p>
      )}
      {actionLabel && (onAction || actionHref) && (
        actionHref ? (
          <a href={actionHref} className='btn-primary'>
            {actionLabel}
          </a>
        ) : (
          <button onClick={onAction} className='btn-primary'>
            {actionLabel}
          </button>
        )
      )}
    </div>
  )
}

// ─── Badge statut annonce ─────────────────
const STATUS_CONFIG: Record<string, { label: string; className: string }> = {
  draft:    { label: 'Brouillon',  className: 'bg-gray-100 text-gray-600' },
  pending:  { label: 'En attente', className: 'bg-yellow-100 text-yellow-700' },
  active:   { label: 'Active',     className: 'bg-green-100 text-green-700' },
  paused:   { label: 'En pause',   className: 'bg-blue-100 text-blue-600' },
  sold:     { label: 'Vendu',      className: 'bg-purple-100 text-purple-700' },
  expired:  { label: 'Expirée',    className: 'bg-red-100 text-red-500' },
  rejected: { label: 'Rejetée',    className: 'bg-red-100 text-red-700' },
}

export function StatusBadge({ status }: { status: string }) {
  const config = STATUS_CONFIG[status] || { label: status, className: 'bg-gray-100 text-gray-600' }
  return (
    <span className={`badge ${config.className}`}>
      {config.label}
    </span>
  )
}
