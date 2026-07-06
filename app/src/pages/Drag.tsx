import { useEffect, useRef, useState } from 'react'
import { simQuarterMile, type DragResult } from '@living-engine/driveline'

export function Drag() {
  const [shiftRpm, setShiftRpm] = useState(6200)
  const [result, setResult] = useState<DragResult | null>(null)
  const [playT, setPlayT] = useState<number | null>(null)
  const raf = useRef(0)

  const run = () => {
    const r = simQuarterMile(shiftRpm)
    setResult(r)
    const t0 = performance.now()
    cancelAnimationFrame(raf.current)
    const tick = () => {
      const t = (performance.now() - t0) / 1000
      if (t >= r.timeS) {
        setPlayT(null)
        return
      }
      setPlayT(t)
      raf.current = requestAnimationFrame(tick)
    }
    raf.current = requestAnimationFrame(tick)
  }

  useEffect(() => () => cancelAnimationFrame(raf.current), [])

  const now = result && playT !== null
    ? result.trace.reduce((a, b) => (Math.abs(b.t - playT) < Math.abs(a.t - playT) ? b : a))
    : result?.trace[result.trace.length - 1]

  const frac = now && result ? Math.min(1, now.x / 402.336) : 0

  return (
    <div className="max-w-3xl mx-auto p-8 flex flex-col gap-6">
      <p className="text-sm text-ink-2">
        The same engine model driving the actual car — R154 gearing, stock diff, 1620 kg, street tires.
        Launch is clutch-slipped at 3500; traction-limited until the tires hook.
      </p>

      <div className="flex items-end gap-6">
        <label className="flex flex-col gap-1 text-sm flex-1">
          <span className="text-ink-2">Shift point {shiftRpm} rpm</span>
          <input type="range" min={4500} max={6500} step={100} value={shiftRpm} onChange={(e) => setShiftRpm(Number(e.target.value))} />
        </label>
        <button onClick={run} className="px-4 py-2 rounded bg-ink text-surface font-medium">
          Launch
        </button>
      </div>

      <div className="bg-panel border border-edge rounded-lg p-4">
        <div className="h-8 relative bg-surface rounded overflow-hidden border border-edge">
          <div className="absolute inset-y-0 left-0 bg-torque/30 border-r-2 border-torque" style={{ width: `${frac * 100}%` }} />
          <div className="absolute right-2 top-1.5 text-xs text-ink-2 font-mono">402 m</div>
        </div>
        {now && result && (
          <div className="grid grid-cols-4 gap-4 mt-4 font-mono text-center">
            <div>
              <div className="text-2xl">{(playT ?? result.timeS).toFixed(2)}s</div>
              <div className="text-xs text-ink-2">elapsed</div>
            </div>
            <div>
              <div className="text-2xl">{(now.v * 3.6).toFixed(0)}</div>
              <div className="text-xs text-ink-2">km/h</div>
            </div>
            <div>
              <div className="text-2xl">{now.gear}</div>
              <div className="text-xs text-ink-2">gear</div>
            </div>
            <div>
              <div className="text-2xl">{now.rpm.toFixed(0)}</div>
              <div className="text-xs text-ink-2">rpm</div>
            </div>
          </div>
        )}
        {result && playT === null && (
          <div className="mt-4 text-center font-mono text-torque">
            {result.timeS.toFixed(2)} s @ {result.trapKmh.toFixed(0)} km/h
          </div>
        )}
      </div>
    </div>
  )
}
