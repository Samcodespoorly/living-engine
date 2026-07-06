import { Dyno } from './pages/Dyno'

export default function App() {
  return (
    <div className="min-h-screen">
      <header className="flex items-baseline gap-4 px-6 py-3 border-b border-edge">
        <h1 className="text-lg font-semibold tracking-tight">The Living Engine</h1>
        <span className="text-xs text-ink-2">
          first-principles digital twin · stock 2JZ-GE · validated ±5% against the published curve
        </span>
      </header>
      <Dyno />
    </div>
  )
}
