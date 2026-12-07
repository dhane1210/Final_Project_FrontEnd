import { createContext } from 'react'

export const themePreferences = ['light', 'dark', 'system'] as const
export type ThemePreference = (typeof themePreferences)[number]
export const themeStorageKey = 'mindful-theme'
export const ThemeContext = createContext<{
  preference: ThemePreference
  setPreference: (value: ThemePreference) => void
}>({ preference: 'system', setPreference: () => {} })
