import { Suspense, lazy, useEffect } from 'react'
import { Route, Routes } from 'react-router-dom'

import Navbar from './components/Navbar'
import Footer from './components/Footer'
import Preloader from './components/Preloader'
import RippleTransition from './components/RippleTransition'
import PageFallback from './components/PageFallback'
import Home from './pages/Home'

import { useSmoothScroll, useScrollReset } from './lib/useSmoothScroll'
import { usePointerTracking } from './lib/usePointer'
import { initSound } from './lib/sound'

/* Главная грузится сразу, остальные страницы — отдельными чанками. */
const Products = lazy(() => import('./pages/Products'))
const Benefits = lazy(() => import('./pages/Benefits'))
const About = lazy(() => import('./pages/About'))
const Delivery = lazy(() => import('./pages/Delivery'))
const NotFound = lazy(() => import('./pages/NotFound'))

export default function App() {
  useSmoothScroll()
  useScrollReset()
  usePointerTracking()

  /* Звук ждёт первого клика или нажатия клавиши — до этого браузер его
     всё равно не пропустит, а «спящий» AudioContext потом даёт щелчки. */
  useEffect(() => initSound(), [])

  return (
    <>
      <Preloader />
      <Navbar />

      <main>
        <Suspense fallback={<PageFallback />}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/products" element={<Products />} />
            <Route path="/benefits" element={<Benefits />} />
            <Route path="/about" element={<About />} />
            <Route path="/delivery" element={<Delivery />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </main>

      <Footer />
      <RippleTransition />
    </>
  )
}
