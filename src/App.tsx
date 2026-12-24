import { lazy, Suspense, useEffect } from 'react'
import { Route, Routes, useLocation } from 'react-router'
import { LazyMotion, MotionConfig } from 'motion/react'
import Nav from './components/Nav'
import Footer from './components/Footer'
import PwaPrompt from './components/PwaPrompt'
import DevNotice from './components/DevNotice'
import Home from './pages/Home'

const Technology = lazy(() => import('./pages/Technology'))
const Pilot = lazy(() => import('./pages/Pilot'))
const Privacy = lazy(() => import('./pages/Privacy'))
const Terms = lazy(() => import('./pages/Terms'))
const NotFound = lazy(() => import('./pages/NotFound'))
const motionFeatures = () => import('./lib/motionFeatures').then((m) => m.default)

const titles: Record<string, string> = {
  '/': 'ThermaCache AI · Cache-aware, power-aware LLM routing',
  '/technology': 'Technology · ThermaCache AI',
  '/pilot': 'Request a pilot · ThermaCache AI',
  '/privacy': 'Privacy Policy · ThermaCache AI',
  '/terms': 'Terms of Use · ThermaCache AI',
}

function useRouteEffects() {
  const { pathname, hash } = useLocation()
  useEffect(() => {
    document.title = titles[pathname] ?? 'Page not found · ThermaCache AI'
    if (hash) {
      const el = document.getElementById(hash.slice(1))
      if (el) { requestAnimationFrame(() => el.scrollIntoView()); return }
    }
    window.scrollTo(0, 0)
  }, [pathname, hash])
}

export default function App() {
  useRouteEffects()
  return (
    <MotionConfig reducedMotion="user">
    <LazyMotion features={motionFeatures} strict>
      <a className="skip" href="#main">Skip to content</a>
      <Nav />
      <DevNotice />
      <main id="main" tabIndex={-1}>
        <Suspense fallback={<div style={{ minHeight: '100vh' }} aria-busy="true" />}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/technology" element={<Technology />} />
            <Route path="/pilot" element={<Pilot />} />
            <Route path="/privacy" element={<Privacy />} />
            <Route path="/terms" element={<Terms />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </main>
      <Footer />
      <PwaPrompt />
    </LazyMotion>
    </MotionConfig>
  )
}
