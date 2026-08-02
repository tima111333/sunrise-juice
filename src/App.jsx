import { Suspense, lazy, useEffect } from 'react'
import { Route, Routes } from 'react-router-dom'

import Navbar from './components/Navbar'
import Footer from './components/Footer'
import Preloader from './components/Preloader'
import PageFallback from './components/PageFallback'
import Home from './pages/Home'

import { useSmoothScroll, useScrollReset } from './lib/useSmoothScroll'
import { usePointerTracking } from './lib/usePointer'
import { initSound } from './lib/sound'
import { ROUTE_LOADERS } from './lib/routes'

/* Главная грузится сразу, остальные страницы — отдельными чанками.
   Загрузчики вынесены в routes.js, чтобы меню могло их предзагружать. */
const Products = lazy(ROUTE_LOADERS['/products'])
const Benefits = lazy(ROUTE_LOADERS['/benefits'])
const About = lazy(ROUTE_LOADERS['/about'])
const Delivery = lazy(ROUTE_LOADERS['/delivery'])
const NotFound = lazy(() => import('./pages/NotFound'))

/* Волна перехода тоже лениво: она рисуется на three.js, а на первом экране
   не нужна — статический импорт затаскивал весь движок в стартовый чанк. */
const RippleTransition = lazy(() => import('./components/RippleTransition'))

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

      <Suspense fallback={null}>
        <RippleTransition />
      </Suspense>
    </>
  )
}
