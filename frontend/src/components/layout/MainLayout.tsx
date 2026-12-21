/**
 * AES MARKET — Layout principal (Navbar + bannière + contenu + Footer)
 */
import { Outlet, useLocation } from 'react-router-dom'
import Navbar from './Navbar'
import Footer from './Footer'
import VerifyEmailBanner from '@components/ui/VerifyEmailBanner'

export default function MainLayout() {
  const { pathname } = useLocation()

  // Pas de footer sur certaines pages (messagerie plein écran)
  const noFooter = pathname.startsWith('/messages')

  return (
    <div className='min-h-screen flex flex-col bg-gray-50'>
      <Navbar />
      <VerifyEmailBanner />
      <main className='flex-1'>
        <Outlet />
      </main>
      {!noFooter && <Footer />}
    </div>
  )
}
