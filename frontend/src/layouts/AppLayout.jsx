import { Outlet } from 'react-router-dom'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'

export default function AppLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-cream">
      <Navbar />
      <main className="mx-auto w-full max-w-[1280px] flex-1 px-4 py-5 sm:px-6">
        <Outlet />
      </main>
      <Footer />
    </div>
  )
}
