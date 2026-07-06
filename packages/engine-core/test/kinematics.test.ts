import { describe, it, expect } from 'vitest'
import { ENGINE, clearanceVolume, displacedVolumePerCyl } from '../src/params'
import { pistonPosition, cylinderVolume, dVdTheta } from '../src/kinematics'

const Vc = clearanceVolume(ENGINE)
const Vd = displacedVolumePerCyl(ENGINE)

describe('crank-slider kinematics', () => {
  it('TDC volume is the clearance volume', () => {
    expect(cylinderVolume(0)).toBeCloseTo(Vc, 9)
  })

  it('BDC volume is clearance + displaced', () => {
    expect(cylinderVolume(Math.PI)).toBeCloseTo(Vc + Vd, 9)
  })

  it('volume is symmetric about BDC', () => {
    for (const t of [0.3, 1.1, 2.4]) {
      expect(cylinderVolume(Math.PI - t)).toBeCloseTo(cylinderVolume(Math.PI + t), 12)
    }
  })

  it('piston is stationary at TDC and BDC', () => {
    expect(dVdTheta(0)).toBeCloseTo(0, 10)
    expect(dVdTheta(Math.PI)).toBeCloseTo(0, 10)
  })

  it('analytic dV/dθ matches numeric derivative', () => {
    const h = 1e-6
    for (let t = 0.1; t < 2 * Math.PI; t += 0.37) {
      const numeric = (cylinderVolume(t + h) - cylinderVolume(t - h)) / (2 * h)
      expect(dVdTheta(t)).toBeCloseTo(numeric, 9)
    }
  })

  it('piston travel equals the stroke', () => {
    expect(pistonPosition(Math.PI) - pistonPosition(0)).toBeCloseTo(ENGINE.stroke, 12)
  })
})
