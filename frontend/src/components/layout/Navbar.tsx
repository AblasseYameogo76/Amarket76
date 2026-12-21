/**
 * AES MARKET — Navbar principale
 */
import React, { useState } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { Search, Heart, MessageCircle, User, Plus, Menu, X, MapPin, ChevronDown } from 'lucide-react'
import NotificationBell from '@components/ui/NotificationBell'
import { useAuthStore } from '@store/index'

const CATEGORIES_NAV = [
  { slug: 'vehicles',    name: 'Véhicules',    icon: '🚗' },
  { slug: 'real_estate', name: 'Immobilier',   icon: '🏠' },
  { slug: 'jobs',        name: 'Emplois',      icon: '💼' },
  { slug: 'electronics', name: 'Électronique', icon: '📱' },
  { slug: 'fashion',     name: 'Mode',         icon: '👕' },
  { slug: 'furniture',   name: 'Maison',       icon: '🪑' },
  { slug: 'agriculture', name: 'Agriculture',  icon: '🐄' },
  { slug: 'services',    name: 'Services',     icon: '🛠️' },
]

export default function Navbar() {
  const [searchQuery, setSearchQuery] = useState('')
  const [mobileOpen, setMobileOpen] = useState(false)
  const [catOpen, setCatOpen] = useState(false)
  const navigate = useNavigate()
  const location = useLocation()
  const { isAuthenticated, user, logout } = useAuthStore()

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    if (searchQuery.trim()) {
      navigate(`/annonces?q=${encodeURIComponent(searchQuery.trim())}`)
      setMobileOpen(false)
    }
  }

  return (
    <header className='sticky top-0 z-50 bg-white border-b border-gray-100 shadow-sm'>
      {/* ── Barre principale ─────────────── */}
      <div className='max-w-6xl mx-auto px-4'>
        <div className='flex items-center gap-4 h-16'>

          {/* Logo */}
          <Link to='/' className='shrink-0 flex items-center gap-2'>
            <div className='w-8 h-8 bg-primary-500 rounded-lg flex items-center justify-center text-white font-bold text-sm'>
              A
            </div>
            <span className='font-display font-bold text-gray-900 text-lg hidden sm:block'>
              AES<span className='text-primary-500'>Market</span>
            </span>
          </Link>

          {/* Barre de recherche (desktop) */}
          <form onSubmit={handleSearch} className='flex-1 hidden md:flex items-center'>
            <div className='relative w-full max-w-2xl'>
              <Search size={18} className='absolute left-3 top-1/2 -translate-y-1/2 text-gray-400' />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                type='text'
                placeholder='Rechercher une annonce...'
                className='form-input pl-10 pr-4 py-2.5 text-sm'
              />
            </div>
          </form>

          {/* Actions droite */}
          <div className='flex items-center gap-2 ml-auto md:ml-0'>

            {/* Bouton publier */}
            <Link to='/annonces/publier'
              className='hidden sm:inline-flex btn-primary py-2 px-4 text-sm'>
              <Plus size={16} />
              Publier
            </Link>

            {isAuthenticated ? (
              <>
                {/* Favoris */}
                <Link to='/favoris' className='btn-ghost p-2 relative'>
                  <Heart size={20} />
                </Link>

                {/* Messages */}
                <Link to='/messages' className='btn-ghost p-2 relative'>
                  <MessageCircle size={20} />
                </Link>

                {/* Notifications */}
                <NotificationBell />

                {/* Profil dropdown */}
                <div className='relative group'>
                  <button className='flex items-center gap-2 hover:bg-gray-50 rounded-xl px-3 py-2 transition-colors'>
                    {user?.avatar ? (
                      <img src={user.avatar} alt={user.full_name}
                        className='w-8 h-8 rounded-full object-cover ring-2 ring-primary-200' />
                    ) : (
                      <div className='w-8 h-8 rounded-full bg-primary-100 text-primary-600 flex items-center justify-center font-bold text-sm'>
                        {user?.first_name?.[0]?.toUpperCase() || 'U'}
                      </div>
                    )}
                    <ChevronDown size={14} className='text-gray-400 hidden sm:block' />
                  </button>

                  {/* Dropdown menu */}
                  <div className='absolute right-0 mt-1 w-48 bg-white rounded-xl shadow-lg border border-gray-100 py-1
                                  opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-150'>
                    <Link to='/profil' className='flex items-center gap-2 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50'>
                      <User size={16} /> Mon profil
                    </Link>
                    <Link to='/mes-annonces' className='flex items-center gap-2 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50'>
                      📋 Mes annonces
                    </Link>
                    <Link to='/favoris' className='flex items-center gap-2 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50'>
                      <Heart size={16} /> Favoris
                    </Link>
                    <hr className='my-1 border-gray-100' />
                    <button onClick={() => logout()} className='w-full flex items-center gap-2 px-4 py-2.5 text-sm text-red-500 hover:bg-red-50 text-left'>
                      🚪 Déconnexion
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <div className='flex items-center gap-2'>
                <Link to='/login' className='btn-ghost py-2 px-3 text-sm'>
                  Connexion
                </Link>
                <Link to='/register' className='btn-primary py-2 px-4 text-sm hidden sm:inline-flex'>
                  Inscription
                </Link>
              </div>
            )}

            {/* Menu mobile */}
            <button onClick={() => setMobileOpen(!mobileOpen)}
              className='btn-ghost p-2 md:hidden'>
              {mobileOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>

        {/* ── Barre catégories (desktop) ──── */}
        <nav className='hidden md:flex items-center gap-1 pb-2 overflow-x-auto'>
          {CATEGORIES_NAV.map((cat) => (
            <Link key={cat.slug} to={`/categorie/${cat.slug}`}
              className='flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm text-gray-600 hover:bg-primary-50 hover:text-primary-600 whitespace-nowrap transition-colors font-medium'>
              <span>{cat.icon}</span>
              {cat.name}
            </Link>
          ))}
        </nav>
      </div>

      {/* ── Menu mobile ──────────────────── */}
      {mobileOpen && (
        <div className='md:hidden border-t border-gray-100 bg-white px-4 py-4 space-y-4 animate-slide-up'>
          {/* Recherche mobile */}
          <form onSubmit={handleSearch}>
            <div className='relative'>
              <Search size={18} className='absolute left-3 top-1/2 -translate-y-1/2 text-gray-400' />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                type='text'
                placeholder='Rechercher...'
                className='form-input pl-10 py-3'
              />
            </div>
          </form>

          {/* Catégories mobile */}
          <div className='grid grid-cols-4 gap-2'>
            {CATEGORIES_NAV.map((cat) => (
              <Link key={cat.slug} to={`/categorie/${cat.slug}`}
                onClick={() => setMobileOpen(false)}
                className='flex flex-col items-center gap-1 p-2 rounded-xl hover:bg-gray-50 text-center'>
                <span className='text-2xl'>{cat.icon}</span>
                <span className='text-xs text-gray-600 leading-tight'>{cat.name}</span>
              </Link>
            ))}
          </div>

          {/* Bouton publier mobile */}
          <Link to='/annonces/publier' onClick={() => setMobileOpen(false)}
            className='btn-primary w-full justify-center'>
            <Plus size={18} /> Publier une annonce
          </Link>

          {!isAuthenticated && (
            <div className='flex gap-2'>
              <Link to='/login' onClick={() => setMobileOpen(false)}
                className='btn-secondary flex-1 justify-center'>
                Connexion
              </Link>
              <Link to='/register' onClick={() => setMobileOpen(false)}
                className='btn-primary flex-1 justify-center'>
                Inscription
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  )
}
