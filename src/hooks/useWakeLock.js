import { useEffect } from 'react'

/** Keeps the phone screen awake while `active` is true (where the browser supports it). */
export function useWakeLock(active) {
  useEffect(() => {
    if (!active || !('wakeLock' in navigator)) return
    let lock = null
    let cancelled = false

    const acquire = async () => {
      try {
        lock = await navigator.wakeLock.request('screen')
        if (cancelled) lock.release()
      } catch {
        // Denied (battery saver, unsupported context): the timer still works.
      }
    }
    // The lock is dropped when the tab is hidden, so take it again on return.
    const onVisible = () => document.visibilityState === 'visible' && acquire()

    acquire()
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      cancelled = true
      document.removeEventListener('visibilitychange', onVisible)
      lock?.release().catch(() => {})
    }
  }, [active])
}
