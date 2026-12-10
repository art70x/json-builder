import { useSyncExternalStore } from 'react'

/** Subscribes to a CSS media query; used to mount one layout instead of hiding a duplicate. */
export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (notify) => {
      const list = globalThis.matchMedia(query)
      list.addEventListener('change', notify)
      return () => list.removeEventListener('change', notify)
    },
    () => globalThis.matchMedia(query).matches,
    () => false,
  )
}
