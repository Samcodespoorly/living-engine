import { useEffect, useRef, useState } from 'react'
import { STOCK_CURVE } from '../fixture'
import type { PullPoint } from '../sim/SimSource'

const TORQUE_COLOR = '#e8632c'
const POWER_COLOR = '#3f8fd2'
const REF_COLOR = '#8b949e'
const GRID = '#21262d'
const RPM_MIN = 1000
const RPM_MAX = 6800

interface Panel {
  key: 'torque' | 'power'
  label: string
  color: string
  max: number
  value: (p: PullPoint) => number
}

const PANELS: Panel[] = [
  { key: 'torque', label: 'Torque N·m', color: TORQUE_COLOR, max: 320, value: (p) => p.torque },
  { key: 'power', label: 'Power kW', color: POWER_COLOR, max: 190, value: (p) => p.power / 1000 },
]

export function DynoChart({ pull }: { pull: PullPoint[] }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [hover, setHover] = useState<{ x: number; point: PullPoint } | null>(null)
  const W = 460
  const H = 380
  const PAD = { l: 44, r: 12, t: 18, gap: 30, b: 26 }
  const panelH = (H - PAD.t - PAD.b - PAD.gap) / 2

  const xOf = (rpm: number) => PAD.l + ((rpm - RPM_MIN) / (RPM_MAX - RPM_MIN)) * (W - PAD.l - PAD.r)

  useEffect(() => {
    const canvas = canvasRef.current!
    const dpr = window.devicePixelRatio || 1
    canvas.width = W * dpr
    canvas.height = H * dpr
    const ctx = canvas.getContext('2d')!
    ctx.scale(dpr, dpr)
    ctx.clearRect(0, 0, W, H)

    PANELS.forEach((panel, pi) => {
      const top = PAD.t + pi * (panelH + PAD.gap)
      const yOf = (v: number) => top + panelH - (v / panel.max) * panelH

      ctx.strokeStyle = GRID
      ctx.lineWidth = 1
      ctx.font = '10px SF Mono, ui-monospace, monospace'
      ctx.fillStyle = REF_COLOR
      for (let rpm = 2000; rpm <= 6000; rpm += 1000) {
        ctx.beginPath()
        ctx.moveTo(xOf(rpm), top)
        ctx.lineTo(xOf(rpm), top + panelH)
        ctx.stroke()
        if (pi === 1) ctx.fillText(String(rpm), xOf(rpm) - 12, H - 10)
      }
      const gridStep = panel.key === 'torque' ? 100 : 50
      for (let v = gridStep; v < panel.max; v += gridStep) {
        ctx.beginPath()
        ctx.moveTo(PAD.l, yOf(v))
        ctx.lineTo(W - PAD.r, yOf(v))
        ctx.stroke()
        ctx.fillText(String(v), 8, yOf(v) + 3)
      }
      ctx.fillText(panel.label, PAD.l, top - 6)

      if (panel.key === 'torque') {
        ctx.strokeStyle = REF_COLOR
        ctx.setLineDash([4, 4])
        ctx.beginPath()
        STOCK_CURVE.forEach(([rpm, t], i) => {
          if (i === 0) ctx.moveTo(xOf(rpm), yOf(t))
          else ctx.lineTo(xOf(rpm), yOf(t))
        })
        ctx.stroke()
        ctx.setLineDash([])
      }

      if (pull.length > 1) {
        ctx.strokeStyle = panel.color
        ctx.lineWidth = 2
        ctx.beginPath()
        pull.forEach((p, i) => {
          const x = xOf(p.rpm)
          const y = yOf(panel.value(p))
          if (i === 0) ctx.moveTo(x, y)
          else ctx.lineTo(x, y)
        })
        ctx.stroke()
        const last = pull[pull.length - 1]
        ctx.fillStyle = panel.color
        ctx.beginPath()
        ctx.arc(xOf(last.rpm), yOf(panel.value(last)), 3, 0, 2 * Math.PI)
        ctx.fill()
        const peak = pull.reduce((a, b) => (panel.value(b) > panel.value(a) ? b : a))
        ctx.fillStyle = '#e6edf3'
        ctx.fillText(
          `${panel.value(peak).toFixed(0)} @ ${peak.rpm}`,
          Math.min(xOf(peak.rpm) + 6, W - 80),
          yOf(panel.value(peak)) - 6,
        )
      }

      if (hover) {
        ctx.strokeStyle = '#484f58'
        ctx.beginPath()
        ctx.moveTo(hover.x, top)
        ctx.lineTo(hover.x, top + panelH)
        ctx.stroke()
      }
    })
  }, [pull, hover])

  const onMove = (e: React.MouseEvent) => {
    if (pull.length === 0) return
    const rect = canvasRef.current!.getBoundingClientRect()
    const x = e.clientX - rect.left
    const rpm = RPM_MIN + ((x - PAD.l) / (W - PAD.l - PAD.r)) * (RPM_MAX - RPM_MIN)
    const point = pull.reduce((a, b) => (Math.abs(b.rpm - rpm) < Math.abs(a.rpm - rpm) ? b : a))
    setHover({ x: xOf(point.rpm), point })
  }

  return (
    <div className="relative">
      <div className="flex gap-4 text-xs text-ink-2 mb-1">
        <span>
          <span className="inline-block w-3 h-0.5 align-middle mr-1" style={{ background: TORQUE_COLOR }} />
          sim torque
        </span>
        <span>
          <span className="inline-block w-3 h-0.5 align-middle mr-1" style={{ background: POWER_COLOR }} />
          sim power
        </span>
        <span>
          <span className="inline-block w-3 h-0 align-middle mr-1 border-t border-dashed" style={{ borderColor: REF_COLOR }} />
          published stock curve
        </span>
      </div>
      <canvas
        ref={canvasRef}
        style={{ width: W, height: H }}
        onMouseMove={onMove}
        onMouseLeave={() => setHover(null)}
      />
      {hover && (
        <div
          className="absolute bg-panel border border-edge rounded px-2 py-1 text-xs font-mono pointer-events-none"
          style={{ left: Math.min(hover.x + 10, W - 130), top: 30 }}
        >
          <div>{hover.point.rpm} rpm</div>
          <div style={{ color: TORQUE_COLOR }}>{hover.point.torque.toFixed(1)} N·m</div>
          <div style={{ color: POWER_COLOR }}>{(hover.point.power / 1000).toFixed(1)} kW</div>
        </div>
      )}
    </div>
  )
}
