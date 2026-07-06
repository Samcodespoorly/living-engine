import { describe, it, expect } from 'vitest'
import { ENGINE } from '../src/params'
import { initialState, stepTransient, quasiSteadyTorque } from '../src/transient'

describe('transient engine state', () => {
  it('free rev at WOT reaches the limiter and holds near redline', () => {
    let s = initialState()
    for (let i = 0; i < 8 * 100; i++) s = stepTransient(s, 1.0, 0, 0.01)
    expect(s.rpm).toBeGreaterThan(ENGINE.redlineRpm - 300)
    expect(s.rpm).toBeLessThan(ENGINE.redlineRpm + 200)
  })

  it('converges to the stable equilibrium past the torque peak', () => {
    // constant-torque load equilibria are only stable where dT/drpm < 0,
    // and a brake can only be applied to an engine already spun up
    const load = quasiSteadyTorque(5800, 0.8)
    let s = initialState()
    const history: number[] = []
    for (let i = 0; i < 20 * 100; i++) {
      s = stepTransient(s, 0.8, i < 400 ? 0 : load, 0.01)
      if (i > 18 * 100) history.push(s.rpm)
    }
    const spread = Math.max(...history) - Math.min(...history)
    expect(spread).toBeLessThan(120)
    expect(Math.abs(s.rpm - 5800)).toBeLessThan(300)
  })

  it('coolant warms toward the target', () => {
    let s = initialState()
    for (let i = 0; i < 600 * 10; i++) s = stepTransient(s, 0.2, 20, 0.1)
    expect(s.coolantC).toBeGreaterThan(ENGINE.coolantTargetC - 5)
    expect(s.coolantC).toBeLessThanOrEqual(ENGINE.coolantTargetC + 1)
  })
})
