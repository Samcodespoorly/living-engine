import { useEffect, useRef } from 'react'
import type { TraceData } from '@living-engine/engine-core'

export function PVDiagram({ trace }: { trace: TraceData | null }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const W = 300
  const H = 220
  const PAD = { l: 40, r: 10, t: 16, b: 26 }

  useEffect(() => {
    const canvas = canvasRef.current!
    const dpr = window.devicePixelRatio || 1
    canvas.width = W * dpr
    canvas.height = H * dpr
    const ctx = canvas.getContext('2d')!
    ctx.scale(dpr, dpr)
    ctx.clearRect(0, 0, W, H)
    ctx.font = '10px SF Mono, ui-monospace, monospace'
    ctx.fillStyle = '#8b949e'
    ctx.fillText('cylinder pressure vs volume', PAD.l, 10)
    if (!trace) {
      ctx.fillText('start the engine for a live trace', PAD.l, H / 2)
      return
    }
    const vMax = Math.max(...trace.volume)
    const pMax = Math.max(...trace.pressure)
    const x = (v: number) => PAD.l + (v / vMax) * (W - PAD.l - PAD.r)
    const y = (p: number) => H - PAD.b - (p / pMax) * (H - PAD.t - PAD.b)

    ctx.strokeStyle = '#21262d'
    ctx.lineWidth = 1
    for (const f of [0.25, 0.5, 0.75]) {
      ctx.beginPath()
      ctx.moveTo(PAD.l, y(pMax * f))
      ctx.lineTo(W - PAD.r, y(pMax * f))
      ctx.stroke()
      ctx.fillText(`${((pMax * f) / 1e5).toFixed(0)} bar`, 4, y(pMax * f) + 3)
    }
    ctx.strokeStyle = '#e8632c'
    ctx.lineWidth = 1.5
    ctx.beginPath()
    trace.volume.forEach((v, i) => {
      if (i === 0) ctx.moveTo(x(v), y(trace.pressure[i]))
      else ctx.lineTo(x(v), y(trace.pressure[i]))
    })
    ctx.stroke()
    ctx.fillText(`peak ${(trace.peakPressure / 1e5).toFixed(0)} bar · imep ${(trace.imepNet / 1e5).toFixed(1)} bar`, PAD.l, H - 8)
  }, [trace])

  return <canvas ref={canvasRef} style={{ width: W, height: H }} />
}
