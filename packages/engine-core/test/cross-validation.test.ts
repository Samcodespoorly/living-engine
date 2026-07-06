import { readFileSync, existsSync } from 'node:fs'
import { describe, it, expect } from 'vitest'
import { brakeTorqueAt } from '../src/sweep'

// The MATLAB twin (matlab/) implements the same model independently; its
// committed sweep output must agree with the TS implementation. Divergence
// means one port drifted — see docs/MANUAL.md "The mirror rule".
const CSV = new URL('../../../matlab/output/matlab-sweep.csv', import.meta.url)

describe('TS vs MATLAB cross-validation', () => {
  it('torque agrees within 2% at every shared rpm', () => {
    expect(existsSync(CSV), 'matlab/output/matlab-sweep.csv missing — run matlab -batch run_sweep').toBe(true)
    const rows = readFileSync(CSV, 'utf-8').trim().split('\n').slice(1)
    expect(rows.length).toBeGreaterThan(50)
    for (const row of rows) {
      const [rpm, matlabTorque] = row.split(',').map(Number)
      const { torque } = brakeTorqueAt(rpm, 1.0)
      expect(Math.abs(torque - matlabTorque) / matlabTorque, `at ${rpm} rpm`).toBeLessThan(0.02)
    }
  })
})
