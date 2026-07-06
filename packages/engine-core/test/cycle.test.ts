import { describe, it, expect } from 'vitest'
import { ENGINE, displacedVolumePerCyl, R_AIR } from '../src/params'
import { runCycle, type CycleOp } from '../src/cycle'

const Vd = displacedVolumePerCyl(ENGINE)

function wotOp(rpm: number, overrides: Partial<CycleOp> = {}): CycleOp {
  const map = 98e3
  const rho = map / (R_AIR * 310)
  const airMass = 0.9 * rho * Vd
  return {
    rpm,
    map,
    exhaustKpa: 105e3,
    airMassPerCyl: airMass,
    fuelMass: airMass / 12.8,
    sparkAdvanceDeg: 26,
    burnDurationDeg: 45,
    wallLossCoeff: ENGINE.wallLossCoeff,
    ...overrides,
  }
}

describe('single-zone cycle', () => {
  it('near-instant burn with no losses approaches Otto efficiency, monotonic in CR', () => {
    const op = wotOp(3000, {
      burnDurationDeg: 0.5,
      sparkAdvanceDeg: 0.25,
      wallLossCoeff: 0,
      map: 101.325e3,
      exhaustKpa: 101.325e3,
    })
    const etas: number[] = []
    for (const cr of [8, 9, 10, 11]) {
      const res = runCycle(op, { compressionRatio: cr })
      const eta = res.work / (op.fuelMass * ENGINE.lhv * ENGINE.combustionEfficiency)
      etas.push(eta)
    }
    for (const eta of etas) {
      expect(eta).toBeGreaterThan(0.35)
      expect(eta).toBeLessThan(0.62)
    }
    for (let i = 1; i < etas.length; i++) expect(etas[i]).toBeGreaterThan(etas[i - 1])
  })

  it('motored engine produces near-zero net work', () => {
    const op = wotOp(3000, {
      fuelMass: 0,
      wallLossCoeff: 0,
      map: 101.325e3,
      exhaustKpa: 101.325e3,
    })
    const res = runCycle(op)
    const compressionWork = op.airMassPerCyl * R_AIR * 310 * Math.log(ENGINE.compressionRatio)
    expect(Math.abs(res.work)).toBeLessThan(0.01 * compressionWork)
  })

  it('peak pressure lands 5-25 degrees after firing TDC', () => {
    const res = runCycle(wotOp(3000))
    let iMax = 0
    for (let i = 1; i < res.pressure.length; i++) if (res.pressure[i] > res.pressure[iMax]) iMax = i
    const degAtMax = res.theta[iMax] * (180 / Math.PI)
    expect(degAtMax).toBeGreaterThan(360 + 5)
    expect(degAtMax).toBeLessThan(360 + 25)
  })

  it('fired cycle produces positive net work and sane IMEP', () => {
    const res = runCycle(wotOp(4000))
    expect(res.work).toBeGreaterThan(0)
    expect(res.imepNet).toBeGreaterThan(6e5)
    expect(res.imepNet).toBeLessThan(18e5)
  })
})
