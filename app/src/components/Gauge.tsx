interface GaugeProps {
  label: string
  unit: string
  value: number
  min: number
  max: number
  redFrom?: number
  size?: number
}

export function Gauge({ label, unit, value, min, max, redFrom, size = 120 }: GaugeProps) {
  const start = -210
  const end = 30
  const frac = Math.max(0, Math.min(1, (value - min) / (max - min)))
  const angle = start + (end - start) * frac
  const r = size / 2 - 10
  const cx = size / 2
  const cy = size / 2

  const arc = (fromDeg: number, toDeg: number, color: string, width: number) => {
    const a0 = (fromDeg * Math.PI) / 180
    const a1 = (toDeg * Math.PI) / 180
    const large = toDeg - fromDeg > 180 ? 1 : 0
    return (
      <path
        d={`M ${cx + r * Math.cos(a0)} ${cy + r * Math.sin(a0)} A ${r} ${r} 0 ${large} 1 ${cx + r * Math.cos(a1)} ${cy + r * Math.sin(a1)}`}
        fill="none"
        stroke={color}
        strokeWidth={width}
        strokeLinecap="round"
      />
    )
  }

  const redStart = redFrom !== undefined ? start + (end - start) * ((redFrom - min) / (max - min)) : null

  return (
    <div className="flex flex-col items-center">
      <svg width={size} height={size * 0.82}>
        {arc(start, end, 'var(--color-edge)', 6)}
        {redStart !== null && arc(redStart, end, 'var(--color-redline)', 6)}
        {arc(start, Math.max(angle, start + 0.1), 'var(--color-ink)', 3)}
        <line
          x1={cx}
          y1={cy}
          x2={cx + (r - 8) * Math.cos((angle * Math.PI) / 180)}
          y2={cy + (r - 8) * Math.sin((angle * Math.PI) / 180)}
          stroke="var(--color-ink)"
          strokeWidth={2}
        />
        <circle cx={cx} cy={cy} r={3} fill="var(--color-ink)" />
      </svg>
      <div className="font-mono text-lg leading-none -mt-3">{Math.round(value)}</div>
      <div className="text-xs text-ink-2">
        {label} {unit}
      </div>
    </div>
  )
}
