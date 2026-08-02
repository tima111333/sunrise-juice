import { useSyncExternalStore } from 'react'
import { isSoundEnabled, subscribeSound } from './sound'

/** Подписка на глобальный переключатель звука без лишних ре-рендеров. */
export function useSoundEnabled() {
  return useSyncExternalStore(subscribeSound, isSoundEnabled, () => true)
}
