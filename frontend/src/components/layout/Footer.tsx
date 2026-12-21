/**
 * AES MARKET — Footer
 */
import { Link } from 'react-router-dom'
import { Facebook, Twitter, Instagram, Youtube, Mail, Phone } from 'lucide-react'

const LINKS = {
  annonces: [
    { label: 'Véhicules',       href: '/categorie/vehicles' },
    { label: 'Immobilier',      href: '/categorie/real_estate' },
    { label: 'Téléphones',      href: '/categorie/electronics' },
    { label: 'Mode',            href: '/categorie/fashion' },
    { label: 'Agriculture',     href: '/categorie/agriculture' },
    { label: 'Emplois',         href: '/categorie/jobs' },
  ],
  compte: [
    { label: 'Inscription',       href: '/register' },
    { label: 'Connexion',         href: '/login' },
    { label: 'Mon profil',        href: '/profil' },
    { label: 'Mes annonces',      href: '/mes-annonces' },
    { label: 'Favoris',           href: '/favoris' },
    { label: 'Messages',          href: '/messages' },
  ],
  aide: [
    { label: 'Centre d\'aide',       href: '/aide' },
    { label: 'Sécurité & conseils',  href: '/securite' },
    { label: 'Conditions d\'utilisation', href: '/cgu' },
    { label: 'Politique de confidentialité', href: '/confidentialite' },
    { label: 'Nous contacter',       href: '/contact' },
  ],
}

const COUNTRIES = [
  { flag: '🇨🇮', name: "Côte d'Ivoire" },
  { flag: '🇸🇳', name: 'Sénégal' },
  { flag: '🇧🇯', name: 'Bénin' },
  { flag: '🇹🇬', name: 'Togo' },
  { flag: '🇧🇫', name: 'Burkina Faso' },
  { flag: '🇨🇲', name: 'Cameroun' },
  { flag: '🇬🇭', name: 'Ghana' },
  { flag: '🇳🇬', name: 'Nigeria' },
]

export default function Footer() {
  return (
    <footer className='bg-dark-900 text-gray-400 mt-auto'>

      {/* ── Corps principal ──────────────── */}
      <div className='max-w-6xl mx-auto px-4 py-12'>
        <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8'>

          {/* Colonne 1 — Marque */}
          <div className='lg:col-span-1'>
            <Link to='/' className='flex items-center gap-2 mb-4'>
              <div className='w-9 h-9 bg-primary-500 rounded-xl flex items-center justify-center text-white font-bold'>
                A
              </div>
              <span className='font-display font-bold text-white text-xl'>
                AES<span className='text-primary-400'>Market</span>
              </span>
            </Link>
            <p className='text-sm leading-relaxed mb-5'>
              La plateforme de petites annonces N°1 en Afrique. Achetez, vendez, échangez facilement et en toute sécurité.
            </p>
            {/* Réseaux sociaux */}
            <div className='flex items-center gap-3'>
              {[
                { icon: <Facebook size={18} />, href: '#', label: 'Facebook' },
                { icon: <Instagram size={18} />, href: '#', label: 'Instagram' },
                { icon: <Twitter size={18} />, href: '#', label: 'Twitter' },
                { icon: <Youtube size={18} />, href: '#', label: 'YouTube' },
              ].map(({ icon, href, label }) => (
                <a key={label} href={href} aria-label={label}
                  className='w-9 h-9 rounded-lg bg-dark-700 hover:bg-primary-500 text-gray-400 hover:text-white flex items-center justify-center transition-all duration-200'>
                  {icon}
                </a>
              ))}
            </div>
            {/* Contact */}
            <div className='mt-5 space-y-2 text-sm'>
              <a href='mailto:support@aesmarket.com' className='flex items-center gap-2 hover:text-white transition-colors'>
                <Mail size={14} /> support@aesmarket.com
              </a>
              <a href='tel:+2250700000000' className='flex items-center gap-2 hover:text-white transition-colors'>
                <Phone size={14} /> +225 07 00 00 00 00
              </a>
            </div>
          </div>

          {/* Colonne 2 — Catégories */}
          <div>
            <h4 className='text-white font-semibold mb-4 text-sm uppercase tracking-wider'>Catégories</h4>
            <ul className='space-y-2.5'>
              {LINKS.annonces.map(({ label, href }) => (
                <li key={label}>
                  <Link to={href} className='text-sm hover:text-white hover:translate-x-1 inline-block transition-all duration-150'>
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Colonne 3 — Mon compte */}
          <div>
            <h4 className='text-white font-semibold mb-4 text-sm uppercase tracking-wider'>Mon compte</h4>
            <ul className='space-y-2.5'>
              {LINKS.compte.map(({ label, href }) => (
                <li key={label}>
                  <Link to={href} className='text-sm hover:text-white hover:translate-x-1 inline-block transition-all duration-150'>
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Colonne 4 — Aide */}
          <div>
            <h4 className='text-white font-semibold mb-4 text-sm uppercase tracking-wider'>Aide & Support</h4>
            <ul className='space-y-2.5'>
              {LINKS.aide.map(({ label, href }) => (
                <li key={label}>
                  <Link to={href} className='text-sm hover:text-white hover:translate-x-1 inline-block transition-all duration-150'>
                    {label}
                  </Link>
                </li>
              ))}
            </ul>

            {/* Paiements acceptés */}
            <div className='mt-6'>
              <h5 className='text-white text-xs font-semibold uppercase tracking-wider mb-3'>Paiements acceptés</h5>
              <div className='flex flex-wrap gap-2'>
                {['Orange Money', 'Moov Money', 'Visa', 'MasterCard'].map((p) => (
                  <span key={p} className='text-xs bg-dark-700 text-gray-300 px-2.5 py-1 rounded-lg font-medium'>
                    {p}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* ── Pays couverts ─────────────── */}
        <div className='border-t border-dark-700 mt-10 pt-8'>
          <p className='text-xs text-center text-gray-500 mb-4 uppercase tracking-wider'>Disponible dans ces pays</p>
          <div className='flex flex-wrap justify-center gap-4'>
            {COUNTRIES.map(({ flag, name }) => (
              <span key={name} className='flex items-center gap-1.5 text-sm'>
                <span className='text-lg'>{flag}</span>
                <span className='hidden sm:inline'>{name}</span>
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* ── Bas de page ──────────────────── */}
      <div className='border-t border-dark-700'>
        <div className='max-w-6xl mx-auto px-4 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-gray-500'>
          <p>© {new Date().getFullYear()} AES Market. Tous droits réservés.</p>
          <div className='flex items-center gap-4'>
            <Link to='/cgu' className='hover:text-white transition-colors'>CGU</Link>
            <Link to='/confidentialite' className='hover:text-white transition-colors'>Confidentialité</Link>
            <Link to='/cookies' className='hover:text-white transition-colors'>Cookies</Link>
          </div>
        </div>
      </div>
    </footer>
  )
}
