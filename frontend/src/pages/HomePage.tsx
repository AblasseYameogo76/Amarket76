/**
 * AES MARKET — Page d'accueil (Étape 4 : SearchBar intégrée)
 */
import React from 'react'
import { Link } from 'react-router-dom'
import SearchBar from '@components/ui/SearchBar'
import { Search, MapPin, TrendingUp, Star, ChevronRight, Shield, Smartphone, Zap } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { categoriesAPI, listingsAPI } from '@api/client'

const CATEGORIES = [
  { slug: 'vehicles',    name: 'Véhicules',       icon: '🚗', color: 'bg-blue-50 text-blue-700' },
  { slug: 'real_estate', name: 'Immobilier',       icon: '🏠', color: 'bg-green-50 text-green-700' },
  { slug: 'jobs',        name: 'Emplois',          icon: '💼', color: 'bg-purple-50 text-purple-700' },
  { slug: 'electronics', name: 'Électronique',     icon: '📱', color: 'bg-yellow-50 text-yellow-700' },
  { slug: 'fashion',     name: 'Mode',             icon: '👕', color: 'bg-pink-50 text-pink-700' },
  { slug: 'furniture',   name: 'Maison',           icon: '🪑', color: 'bg-orange-50 text-orange-700' },
  { slug: 'agriculture', name: 'Agriculture',      icon: '🐄', color: 'bg-lime-50 text-lime-700' },
  { slug: 'services',    name: 'Services',         icon: '🛠️', color: 'bg-teal-50 text-teal-700' },
]

export default function HomePage() {
  const [searchQuery, setSearchQuery] = React.useState('')
  const [city, setCity] = React.useState('')

  const { data: featuredListings } = useQuery({
    queryKey: ['listings', 'featured'],
    queryFn: () => listingsAPI.list({ is_featured: true, page_size: 8 }),
    select: (res) => res.data.results,
  })

  const { data: recentListings } = useQuery({
    queryKey: ['listings', 'recent'],
    queryFn: () => listingsAPI.list({ ordering: '-created_at', page_size: 12 }),
    select: (res) => res.data.results,
  })

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    const params = new URLSearchParams()
    if (searchQuery) params.set('q', searchQuery)
    if (city) params.set('city', city)
    window.location.href = `/annonces?${params.toString()}`
  }

  return (
    <div className='min-h-screen'>

      {/* ── Hero ───────────────────────────── */}
      <section className='relative bg-gradient-to-br from-primary-500 via-primary-600 to-orange-700 text-white overflow-hidden'>
        {/* Motif décoratif */}
        <div className='absolute inset-0 opacity-10'>
          <div className='absolute top-10 left-10 w-64 h-64 rounded-full bg-white blur-3xl' />
          <div className='absolute bottom-10 right-20 w-96 h-96 rounded-full bg-yellow-300 blur-3xl' />
        </div>

        <div className='relative max-w-6xl mx-auto px-4 py-16 md:py-24 text-center'>
          <div className='inline-flex items-center gap-2 bg-white/20 backdrop-blur rounded-full px-4 py-2 text-sm font-medium mb-6'>
            <Zap size={14} className='text-yellow-300' />
            <span>N°1 des petites annonces en Afrique de l'Ouest</span>
          </div>

          <h1 className='text-4xl md:text-6xl font-display font-bold mb-4 leading-tight'>
            Achetez & Vendez<br />
            <span className='text-yellow-300'>partout en Afrique</span>
          </h1>
          <p className='text-lg md:text-xl text-white/80 mb-10 max-w-2xl mx-auto'>
            Des millions d'annonces dans toutes les catégories. Gratuit, rapide et sécurisé.
          </p>

          {/* Barre de recherche */}
          <form onSubmit={handleSearch}
            className='flex flex-col sm:flex-row gap-3 max-w-2xl mx-auto bg-white rounded-2xl p-3 shadow-2xl'>
            <div className='flex-1 flex items-center gap-2 px-3'>
              <Search size={18} className='text-gray-400 shrink-0' />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                type='text'
                placeholder='Que cherchez-vous ?'
                className='w-full outline-none text-gray-800 placeholder-gray-400 text-sm'
              />
            </div>
            <div className='flex items-center gap-2 px-3 border-l border-gray-100 hidden sm:flex'>
              <MapPin size={18} className='text-gray-400 shrink-0' />
              <input
                value={city}
                onChange={(e) => setCity(e.target.value)}
                type='text'
                placeholder='Ville'
                className='w-32 outline-none text-gray-800 placeholder-gray-400 text-sm'
              />
            </div>
            <button type='submit'
              className='bg-primary-500 hover:bg-primary-600 text-white font-semibold px-6 py-3 rounded-xl transition-colors shrink-0'>
              Rechercher
            </button>
          </form>

          {/* Stats */}
          <div className='flex flex-wrap justify-center gap-8 mt-10 text-white/80'>
            {[
              { label: 'Annonces actives', value: '2M+' },
              { label: 'Utilisateurs', value: '500K+' },
              { label: 'Pays couverts', value: '10' },
              { label: 'Ventes réussies', value: '1M+' },
            ].map(({ label, value }) => (
              <div key={label} className='text-center'>
                <div className='text-2xl font-bold text-white'>{value}</div>
                <div className='text-xs'>{label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Catégories ─────────────────────── */}
      <section className='max-w-6xl mx-auto px-4 py-12'>
        <div className='flex items-center justify-between mb-6'>
          <h2 className='text-2xl font-display font-bold text-gray-900'>Catégories</h2>
          <Link to='/annonces' className='text-primary-500 text-sm font-medium flex items-center gap-1 hover:gap-2 transition-all'>
            Tout voir <ChevronRight size={16} />
          </Link>
        </div>

        <div className='grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3'>
          {CATEGORIES.map((cat) => (
            <Link key={cat.slug} to={`/categorie/${cat.slug}`}
              className='flex flex-col items-center gap-2 p-4 rounded-2xl hover:shadow-card-hover transition-all group border border-gray-100 hover:border-primary-200 bg-white'>
              <span className='text-3xl group-hover:scale-110 transition-transform'>{cat.icon}</span>
              <span className='text-xs font-medium text-gray-700 text-center leading-tight'>{cat.name}</span>
            </Link>
          ))}
        </div>
      </section>

      {/* ── Annonces à la une ──────────────── */}
      {featuredListings && featuredListings.length > 0 && (
        <section className='max-w-6xl mx-auto px-4 py-8'>
          <div className='flex items-center justify-between mb-6'>
            <div className='flex items-center gap-2'>
              <Star size={20} className='text-yellow-500 fill-yellow-500' />
              <h2 className='text-2xl font-display font-bold text-gray-900'>À la une</h2>
            </div>
            <Link to='/annonces?is_featured=true' className='text-primary-500 text-sm font-medium flex items-center gap-1 hover:gap-2 transition-all'>
              Voir tout <ChevronRight size={16} />
            </Link>
          </div>
          <ListingGrid listings={featuredListings} />
        </section>
      )}

      {/* ── Dernières annonces ─────────────── */}
      {recentListings && (
        <section className='max-w-6xl mx-auto px-4 py-8 pb-16'>
          <div className='flex items-center justify-between mb-6'>
            <div className='flex items-center gap-2'>
              <TrendingUp size={20} className='text-primary-500' />
              <h2 className='text-2xl font-display font-bold text-gray-900'>Dernières annonces</h2>
            </div>
            <Link to='/annonces' className='text-primary-500 text-sm font-medium flex items-center gap-1 hover:gap-2 transition-all'>
              Voir tout <ChevronRight size={16} />
            </Link>
          </div>
          <ListingGrid listings={recentListings} />
          <div className='text-center mt-8'>
            <Link to='/annonces'
              className='inline-flex items-center gap-2 bg-primary-500 hover:bg-primary-600 text-white font-semibold px-8 py-3 rounded-xl transition-colors shadow-primary'>
              Voir toutes les annonces
            </Link>
          </div>
        </section>
      )}

      {/* ── Pourquoi AES Market ────────────── */}
      <section className='bg-gray-50 py-16'>
        <div className='max-w-6xl mx-auto px-4 text-center'>
          <h2 className='text-3xl font-display font-bold text-gray-900 mb-3'>
            Pourquoi choisir AES Market ?
          </h2>
          <p className='text-gray-500 mb-12 max-w-xl mx-auto'>
            La plateforme conçue pour l'Afrique, avec les modes de paiement locaux et une expérience mobile-first.
          </p>
          <div className='grid grid-cols-1 md:grid-cols-3 gap-8'>
            {[
              {
                icon: <Smartphone className='text-primary-500' size={32} />,
                title: 'Application Mobile PWA',
                desc: 'Installez sur votre téléphone et utilisez même sans connexion internet.',
              },
              {
                icon: <Shield className='text-green-500' size={32} />,
                title: 'Paiements Sécurisés',
                desc: 'Orange Money, Moov Money, et cartes bancaires. Paiements 100% sécurisés.',
              },
              {
                icon: <Zap className='text-yellow-500' size={32} />,
                title: 'Vente Ultra Rapide',
                desc: 'Publiez une annonce en moins de 2 minutes et touchez des milliers d'acheteurs.',
              },
            ].map(({ icon, title, desc }) => (
              <div key={title} className='bg-white p-8 rounded-2xl shadow-card text-left'>
                <div className='mb-4'>{icon}</div>
                <h3 className='font-bold text-gray-900 text-lg mb-2'>{title}</h3>
                <p className='text-gray-500 text-sm leading-relaxed'>{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA Publier ───────────────────── */}
      <section className='bg-primary-500 py-16 text-white text-center'>
        <div className='max-w-2xl mx-auto px-4'>
          <h2 className='text-3xl font-display font-bold mb-3'>Vous avez quelque chose à vendre ?</h2>
          <p className='text-white/80 mb-8'>Publiez votre annonce gratuitement en quelques secondes.</p>
          <Link to='/annonces/publier'
            className='inline-flex items-center gap-2 bg-white text-primary-500 font-bold px-8 py-4 rounded-xl hover:bg-primary-50 transition-colors shadow-lg text-lg'>
            + Publier une annonce gratuite
          </Link>
        </div>
      </section>
    </div>
  )
}

// ── Composant grille d'annonces ─────────────
function ListingGrid({ listings }: { listings: any[] }) {
  return (
    <div className='grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4'>
      {listings.map((listing) => (
        <ListingCard key={listing.id} listing={listing} />
      ))}
    </div>
  )
}

function ListingCard({ listing }: { listing: any }) {
  return (
    <Link to={`/annonces/${listing.slug}`}
      className='group bg-white rounded-2xl overflow-hidden shadow-card hover:shadow-card-hover transition-all duration-200 border border-gray-100'>
      {/* Image */}
      <div className='aspect-[4/3] bg-gray-100 overflow-hidden relative'>
        {listing.cover_image ? (
          <img
            src={listing.cover_image}
            alt={listing.title}
            className='w-full h-full object-cover group-hover:scale-105 transition-transform duration-300'
          />
        ) : (
          <div className='w-full h-full flex items-center justify-center text-4xl'>
            📦
          </div>
        )}
        {listing.is_featured && (
          <span className='absolute top-2 left-2 bg-yellow-400 text-yellow-900 text-xs font-bold px-2 py-0.5 rounded-full'>
            À la une
          </span>
        )}
        {listing.is_urgent && (
          <span className='absolute top-2 right-2 bg-red-500 text-white text-xs font-bold px-2 py-0.5 rounded-full'>
            Urgent
          </span>
        )}
      </div>

      {/* Infos */}
      <div className='p-3'>
        <h3 className='font-semibold text-gray-900 text-sm line-clamp-2 mb-1 group-hover:text-primary-600 transition-colors'>
          {listing.title}
        </h3>
        <p className='text-primary-500 font-bold text-base'>{listing.formatted_price}</p>
        <div className='flex items-center gap-1 mt-1 text-xs text-gray-400'>
          <MapPin size={11} />
          <span className='truncate'>{listing.city}</span>
          <span className='ml-auto'>{new Date(listing.created_at).toLocaleDateString('fr-FR')}</span>
        </div>
      </div>
    </Link>
  )
}
