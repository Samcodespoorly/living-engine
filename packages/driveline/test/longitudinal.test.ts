import { describe, it, expect } from 'vitest'
import { simQuarterMile } from '../src/longitudinal'

describe('quarter mile — stock SC300, R154', () => {
  const result = simQuarterMile(6200)

  it('runs a plausible stock ET', () => {
    expect(result.timeS).toBeGreaterThan(14.5)
    expect(result.timeS).toBeLessThan(16.5)
  })

  it('traps a plausible speed', () => {
    expect(result.trapKmh).toBeGreaterThan(145)
    expect(result.trapKmh).toBeLessThan(165)
  })

  it('is traction-limited at launch', () => {
    const early = result.trace.filter((p) => p.t < 0.5)
    expect(early.some((p) => p.tractionLimited)).toBe(true)
  })

  it('reaches the quarter in a higher gear', () => {
    expect(result.trace[result.trace.length - 1].gear).toBeGreaterThanOrEqual(3)
  })

  it('short-shifting at 5000 is not faster', () => {
    expect(simQuarterMile(5000).timeS).toBeGreaterThanOrEqual(result.timeS - 0.05)
  })
})
