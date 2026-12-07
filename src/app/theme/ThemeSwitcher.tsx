import { useContext } from 'react'
import { ThemeContext, themePreferences } from './theme'

export function ThemeSwitcher() {
  const { preference, setPreference } = useContext(ThemeContext)

  return (
    <label className="inline-flex items-center gap-2 text-sm">
      Theme
      <select
        className="min-h-10 rounded-md border border-input bg-card px-2 text-card-foreground"
        value={preference}
        onChange={(event) => {
          const value = themePreferences.find((option) => option === event.target.value)
          if (value) setPreference(value)
        }}
      >
        <option value="light">Light</option>
        <option value="dark">Dark</option>
        <option value="system">System</option>
      </select>
    </label>
  )
}
