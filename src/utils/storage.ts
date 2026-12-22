/** localStorage keys and access wrappers that never throw (private mode, quota, disabled storage). */

export const accentKey = 'forma_ux_accent_v1'
export const themeKey = 'forma_ux_theme_v2'
export const libraryKey = 'forma_ux_library_v2'

export function readLocal(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

export function writeLocal(key: string, value: string): boolean {
  try {
    localStorage.setItem(key, value)
    return true
  } catch {
    return false
  }
}
