import { useEffect, useState } from 'react'

/**
 * useState that is mirrored to localStorage.
 * If `merge` is set and the stored value is an object, it is spread over the default,
 * so settings added in a later version get their default instead of `undefined`.
 */
export function useLocalStorage(key, initialValue, { merge = false } = {}) {
  const [value, setValue] = useState(() => {
    try {
      const raw = localStorage.getItem(key)
      if (raw === null) return initialValue
      const parsed = JSON.parse(raw)
      return merge ? { ...initialValue, ...parsed } : parsed
    } catch {
      return initialValue
    }
  })

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value))
    } catch {
      // Storage full or disabled (e.g. private mode): the app keeps working in memory.
    }
  }, [key, value])

  return [value, setValue]
}
