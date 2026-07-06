import { readFileSync } from 'node:fs'
import { describe, it, expect } from 'vitest'
import { dynoSweep, brakeTorqueAt } from '../src/sweep'

// The accuracy claim: stock 2JZ-GE, SAE-net US spec — 164 kW (220 hp) @ 5800,
// 285 N·m (210 lb·ft) @ 4800, both ±5%. This test is the merge gate.
const fixture = readFileSync(new URL('./fixtures/stock-2jzge-dyno.csv', import.meta.url), 'utf-8')
  .trim().split('\n').slice(1).map((l) => l.split(',').map(Number)) as [number, number][]

describe('validation against published stock curve', () => {
  const sweep = dynoSweep(1.0, 1500, 6500, 50)

  it('peak power within ±5% of 164 kW, within 300 rpm of 5800', () => {
    const peak = sweep.reduce((a, b) => (b.power > a.power ? b : a))
    expect(peak.power / 1000).toBeGreaterThan(164 * 0.95)
    expect(peak.power / 1000).toBeLessThan(164 * 1.05)
    expect(Math.abs(peak.rpm - 5800)).toBeLessThanOrEqual(300)
  })

  it('peak torque within ±5% of 285 Nm, within 300 rpm of 4800', () => {
    const peak = sweep.reduce((a, b) => (b.torque > a.torque ? b : a))
    expect(peak.torque).toBeGreaterThan(285 * 0.95)
    expect(peak.torque).toBeLessThan(285 * 1.05)
    expect(Math.abs(peak.rpm - 4800)).toBeLessThanOrEqual(300)
  })

  it('RMS relative error vs fixture ≤ 6% over 2000-6500', () => {
    let sq = 0
    let n = 0
    for (const [rpm, target] of fixture) {
      if (rpm < 2000) continue
      const { torque } = brakeTorqueAt(rpm, 1.0)
      sq += ((torque - target) / target) ** 2
      n++
    }
    expect(Math.sqrt(sq / n)).toBeLessThanOrEqual(0.06)
  })
})
