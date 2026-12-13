import { Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { useEffect } from 'react'
import MainLayout from './components/layout/MainLayout'
import HomePage from './pages/HomePage'
import OgCardPage from './pages/OgCardPage'

// Styles: the embedded app's CSS first (in its own cascade layer), then the
// Vulpes design tokens, then the site's own styles
import './styles/app-embed.css'
import '@vulpes/tokens/index.css'
import './styles/global.css'
import './styles/hero.css'
import './styles/mac-window.css'
import './styles/feature-tour.css'
import './styles/open-source.css'
import './styles/faq.css'

function ScrollToTop() {
  const { pathname, hash } = useLocation()

  useEffect(() => {
    if (hash) {
      const el = document.getElementById(hash.slice(1))
      if (el) {
        el.scrollIntoView({ behavior: 'smooth' })
        return
      }
    }
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [pathname, hash])

  return null
}

export default function App() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route element={<MainLayout />}>
          <Route path="/" element={<HomePage />} />
        </Route>
        <Route path="/og-card" element={<OgCardPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  )
}
