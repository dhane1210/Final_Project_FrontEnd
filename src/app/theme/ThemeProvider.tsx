import { useLayoutEffect, useState, type ReactNode } from 'react'
import { ThemeContext, themeStorageKey, type ThemePreference } from './theme'

function readPreference(): ThemePreference {
  try {
    const value = localStorage.getItem(themeStorageKey)
    return value === 'light' || value === 'dark' ? value : 'system'
  } catch {
    return 'system'
  }
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [preference, setPreference] = useState(readPreference)

  useLayoutEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const apply = () => {
      document.documentElement.dataset.theme =
        preference === 'system' ? (media.matches ? 'dark' : 'light') : preference
    }
    apply()
    if (preference === 'system') {
      media.addEventListener('change', apply)
      return () => media.removeEventListener('change', apply)
    }
  }, [preference])

  function savePreference(value: ThemePreference) {
    setPreference(value)
    try {
      localStorage.setItem(themeStorageKey, value)
    } catch {
      // The current page can still use the selected preference.
    }
  }

  return (
    <ThemeContext.Provider value={{ preference, setPreference: savePreference }}>
      {children}
    </ThemeContext.Provider>
  )
}
