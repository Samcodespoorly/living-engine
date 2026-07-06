import { useEffect, useState } from 'react'
import { Dyno } from './pages/Dyno'
import { Drag } from './pages/Drag'

const TABS = [
  { hash: '#dyno', label: 'Dyno', page: Dyno },
  { hash: '#drag', label: 'Quarter mile', page: Drag },
]

export default function App() {
  const [hash, setHash] = useState(window.location.hash || '#dyno')
  useEffect(() => {
    const onHash = () => setHash(window.location.hash || '#dyno')
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])
  const tab = TABS.find((t) => t.hash === hash) ?? TABS[0]
  const Page = tab.page

  return (
    <div className="min-h-screen">
      <header className="flex items-baseline gap-4 px-6 py-3 border-b border-edge">
        <h1 className="text-lg font-semibold tracking-tight">The Living Engine</h1>
        <nav className="flex gap-3 text-sm">
          {TABS.map((t) => (
            <a key={t.hash} href={t.hash} className={t.hash === tab.hash ? 'text-ink' : 'text-ink-2'}>
              {t.label}
            </a>
          ))}
        </nav>
        <span className="text-xs text-ink-2 ml-auto">
          first-principles digital twin · stock 2JZ-GE · validated ±5% against the published curve
        </span>
      </header>
      <Page />
    </div>
  )
}
