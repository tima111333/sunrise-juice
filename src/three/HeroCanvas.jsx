import SceneCanvas from './SceneCanvas'
import HeroScene from './HeroScene'

/**
 * Точка входа в 3D главной страницы, вынесенная в отдельный модуль,
 * чтобы её можно было подгрузить лениво.
 *
 * Без этого three.js, r3f и postprocessing попадали в стартовый чанк, и
 * браузер не показывал ни строчки текста, пока не скачает ~1.4 МБ скриптов.
 * Теперь заголовок и стеклянный блок рисуются сразу, а сцена догружается
 * параллельно и появляется под ними.
 */
export default function HeroCanvas() {
  return <SceneCanvas>{(preset) => <HeroScene preset={preset} />}</SceneCanvas>
}
