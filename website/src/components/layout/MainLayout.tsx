import { Outlet } from 'react-router-dom'
import Navbar from './Navbar'
import Footer from './Footer'
import AnimatedBackground from './AnimatedBackground'

export default function MainLayout() {
  return (
    <div data-mode="dark">
      <Navbar />
      <AnimatedBackground />
      <main>
        <Outlet />
      </main>
      <Footer />
    </div>
  )
}
