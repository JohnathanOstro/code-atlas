import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'

export type Theme = 'dark' | 'light'
export type Motion = 'system' | 'reduce' | 'full'

interface Prefs {
  theme: Theme
  setTheme: (t: Theme) => void
  motion: Motion
  setMotion: (m: Motion) => void
  collapsed: boolean
  toggleSidebar: () => void
}

const read = (k: string, d: string): string => {
  try {
    return localStorage.getItem(k) ?? d
  } catch {
    return d
  }
}
const write = (k: string, v: string) => {
  try {
    localStorage.setItem(k, v)
  } catch {
    /* small preferences only; failing to persist them is not fatal */
  }
}

const Ctx = createContext<Prefs | null>(null)

export function PrefsProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<Theme>(read('ca.theme', 'dark') === 'light' ? 'light' : 'dark')
  const [motion, setMotionState] = useState<Motion>(() => {
    const m = read('ca.motion', 'system')
    return m === 'reduce' || m === 'full' ? m : 'system'
  })
  const [collapsed, setCollapsed] = useState(read('ca.sidebar', '0') === '1')

  useEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])
  useEffect(() => {
    document.documentElement.dataset.motion = motion
  }, [motion])

  const setTheme = useCallback((t: Theme) => {
    write('ca.theme', t)
    setThemeState(t)
  }, [])
  const setMotion = useCallback((m: Motion) => {
    write('ca.motion', m)
    setMotionState(m)
  }, [])
  const toggleSidebar = useCallback(() => {
    setCollapsed((c) => {
      write('ca.sidebar', c ? '0' : '1')
      return !c
    })
  }, [])

  const value = useMemo(() => ({ theme, setTheme, motion, setMotion, collapsed, toggleSidebar }), [theme, setTheme, motion, setMotion, collapsed, toggleSidebar])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function usePrefs(): Prefs {
  const v = useContext(Ctx)
  if (!v) throw new Error('usePrefs must be used inside PrefsProvider')
  return v
}
