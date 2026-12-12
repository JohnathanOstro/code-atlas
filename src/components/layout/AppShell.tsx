import { useEffect, useState } from 'react'
import { Outlet } from 'react-router-dom'
import { Header } from './Header'
import { SearchPalette } from './SearchPalette'
import { Sidebar } from './Sidebar'

export function AppShell() {
  const [searching, setSearching] = useState(false)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setSearching(true)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  return (
    <div className="app">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <Header onSearch={() => setSearching(true)} />
        <main className="min-h-0 flex-1 overflow-auto" id="main">
          <Outlet />
        </main>
      </div>
      <SearchPalette open={searching} onClose={() => setSearching(false)} />
    </div>
  )
}
