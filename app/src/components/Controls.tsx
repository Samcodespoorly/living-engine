import { useStore } from '../store'
import { exportCsv } from './exportCsv'

export function Controls() {
  const { running, pulling, throttle, load, slowMo, pull } = useStore()
  const { toggleRunning, startPull, setThrottle, setLoad, setSlowMo, refreshTrace } = useStore()

  return (
    <div className="flex flex-col gap-4 text-sm">
      <div className="flex gap-2">
        <button
          onClick={toggleRunning}
          className={`px-3 py-1.5 rounded border border-edge font-medium ${running ? 'bg-panel text-ink' : 'bg-ink text-surface'}`}
        >
          {running ? 'Stop' : 'Start engine'}
        </button>
        <button
          onClick={startPull}
          disabled={pulling}
          className="px-3 py-1.5 rounded border border-torque text-torque font-medium disabled:opacity-40"
        >
          {pulling ? 'Pulling…' : 'Dyno pull'}
        </button>
      </div>

      <label className="flex flex-col gap-1">
        <span className="text-ink-2">Throttle {(throttle * 100).toFixed(0)}%</span>
        <input
          type="range"
          min={0}
          max={1}
          step={0.01}
          value={throttle}
          onChange={(e) => setThrottle(Number(e.target.value))}
          onMouseUp={() => refreshTrace()}
        />
      </label>

      <label className="flex flex-col gap-1">
        <span className="text-ink-2">Brake load {load} N·m</span>
        <input type="range" min={0} max={280} step={5} value={load} onChange={(e) => setLoad(Number(e.target.value))} />
      </label>

      <label className="flex flex-col gap-1">
        <span className="text-ink-2">3D speed 1/{slowMo}</span>
        <select
          value={slowMo}
          onChange={(e) => setSlowMo(Number(e.target.value))}
          className="bg-panel border border-edge rounded px-2 py-1"
        >
          <option value={1}>real time</option>
          <option value={10}>1/10</option>
          <option value={100}>1/100</option>
        </select>
      </label>

      <button
        onClick={() => exportCsv(pull)}
        disabled={pull.length === 0}
        className="px-3 py-1.5 rounded border border-edge text-ink-2 disabled:opacity-40 text-left"
      >
        Export pull CSV
      </button>
    </div>
  )
}
