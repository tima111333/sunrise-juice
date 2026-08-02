/**
 * Единый список ленивых загрузчиков страниц.
 *
 * Тот же самый import() используется и в App для React.lazy, и для
 * предзагрузки при наведении на пункт меню: бандлер отдаёт один и тот же
 * промис, поэтому чанк скачивается ровно один раз. Пока курсор идёт от
 * ссылки до клика, страница обычно успевает догрузиться целиком.
 */
export const ROUTE_LOADERS = {
  '/products': () => import('../pages/Products'),
  '/benefits': () => import('../pages/Benefits'),
  '/about': () => import('../pages/About'),
  '/delivery': () => import('../pages/Delivery'),
}

export function prefetchRoute(path) {
  ROUTE_LOADERS[path]?.()
}
