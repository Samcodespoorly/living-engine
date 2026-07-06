import { describe, it, expect } from 'vitest'
import { dynoSweep, exportCsv } from '../src/sweep'

describe('dyno sweep', () => {
  const wot = dynoSweep(1.0)

  it('torque is positive across the range', () => {
    for (const p of wot) expect(p.torque).toBeGreaterThan(0)
  })

  it('torque peaks once, between 4000 and 5200 rpm', () => {
    const peak = wot.reduce((a, b) => (b.torque > a.torque ? b : a))
    expect(peak.rpm).toBeGreaterThanOrEqual(4000)
    expect(peak.rpm).toBeLessThanOrEqual(5200)
    const iPeak = wot.indexOf(peak)
    for (let i = 1; i <= iPeak; i++) expect(wot[i].torque).toBeGreaterThanOrEqual(wot[i - 1].torque - 3)
    for (let i = iPeak + 1; i < wot.length; i++) expect(wot[i].torque).toBeLessThanOrEqual(wot[i - 1].torque + 3)
  })

  it('power rises to its peak then falls', () => {
    const peak = wot.reduce((a, b) => (b.power > a.power ? b : a))
    expect(wot.indexOf(peak)).toBeGreaterThan(wot.length / 2)
    expect(wot[wot.length - 1].power).toBeLessThan(peak.power)
  })

  it('is deterministic', () => {
    const again = dynoSweep(1.0)
    for (let i = 0; i < wot.length; i++) expect(again[i].torque).toBe(wot[i].torque)
  })

  it('part throttle makes less torque everywhere', () => {
    const part = dynoSweep(0.3)
    for (let i = 0; i < wot.length; i++) expect(part[i].torque).toBeLessThan(wot[i].torque)
  })

  it('csv round-trips row count', () => {
    const csv = exportCsv(wot)
    expect(csv.trim().split('\n').length).toBe(wot.length + 1)
  })
})
