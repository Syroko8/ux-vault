import { useState, type CSSProperties } from 'react'
import type { AccentPreference, Theme } from '../schemas/vaultSchema'
import type { NotifyFn } from '../utils/clipboard'
import { accentTokens, orange } from '../utils/color'
import { readAccent } from '../utils/hydration'
import { accentKey, readLocal, themeKey, writeLocal } from '../utils/storage'

interface AppearanceOptions {
  /** The landing is an always-dark stage: it overrides the saved theme without changing it. */
  isLanding: boolean
  notify: NotifyFn
}

interface AppearanceApi {
  /** The user's saved theme preference (what the theme toggle and accent dialog show). */
  theme: Theme
  /** The theme actually rendered: forced to `dark` on the landing, otherwise {@link theme}. */
  activeTheme: Theme
  accent: AccentPreference
  /** The resolved accent hex; the default orange adapts to {@link activeTheme}. */
  rawAccent: string
  /** Accent CSS custom properties for the app root, derived for {@link activeTheme}. */
  accentStyle: CSSProperties
  toggleTheme: () => void
  updateAccent: (next: AccentPreference) => void
}

/** Theme and accent preferences: hydration, persistence with session-only fallback, tokens. */
export function useAppearance({ isLanding, notify }: AppearanceOptions): AppearanceApi {
  const [theme, setTheme] = useState<Theme>(() =>
    readLocal(themeKey) === 'dark' ? 'dark' : 'light',
  )
  const [accent, setAccent] = useState(readAccent)

  const activeTheme: Theme = isLanding ? 'dark' : theme
  const rawAccent = accent.selected === 'orange' ? orange(activeTheme) : accent.selected
  const accentStyle = accentTokens(rawAccent, activeTheme) as CSSProperties

  function toggleTheme() {
    const nextTheme: Theme = theme === 'light' ? 'dark' : 'light'
    setTheme(nextTheme)
    if (!writeLocal(themeKey, nextTheme)) {
      notify('Theme changed for this session only.')
    }
  }

  function updateAccent(next: AccentPreference) {
    setAccent(next)
    if (!writeLocal(accentKey, JSON.stringify(next))) {
      notify('Accent changed for this session only. Browser storage is unavailable.')
    }
  }

  return { theme, activeTheme, accent, rawAccent, accentStyle, toggleTheme, updateAccent }
}
