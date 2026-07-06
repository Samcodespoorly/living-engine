import { ENGINE, R_AIR, displacement, displacedVolumePerCyl, interp } from './params'
import { runCycle, type CycleResult } from './cycle'
import { volumetricEfficiency, manifoldPressure, exhaustPressure } from './airpath'
import { frictionTorque } from './friction'

export interface SweepPoint {
  rpm: number
  torque: number
  power: number
  imep: number
  fmep: number
  map: number
  ve: number
  airMass: number
  peakPressure: number
}

export function operatingPoint(rpm: number, throttle: number) {
  const map = manifoldPressure(rpm, throttle)
  const ve = volumetricEfficiency(rpm, throttle)
  const rho = map / (R_AIR * 310)
  const airMassPerCyl = ve * rho * displacedVolumePerCyl(ENGINE)
  const afr = ENGINE.afrCruise + (ENGINE.afrWot - ENGINE.afrCruise) * throttle
  return {
    rpm,
    map,
    exhaustKpa: exhaustPressure(rpm),
    airMassPerCyl,
    fuelMass: airMassPerCyl / afr,
    sparkAdvanceDeg: interp(ENGINE.sparkAdvanceDeg, rpm),
    burnDurationDeg: interp(ENGINE.burnDurationDeg, rpm),
    wallLossCoeff: ENGINE.wallLossCoeff,
    ve,
  }
}

export function brakeTorqueAt(rpm: number, throttle: number): { torque: number; cycle: CycleResult; op: ReturnType<typeof operatingPoint> } {
  const op = operatingPoint(rpm, throttle)
  const cycle = runCycle(op)
  const indicated = (cycle.imepNet * displacement(ENGINE)) / (4 * Math.PI)
  const torque = indicated - frictionTorque(rpm, cycle.peakPressure)
  return { torque, cycle, op }
}

export function dynoSweep(throttle: number, rpmStart = 1000, rpmEnd = 6500, step = 100): SweepPoint[] {
  const points: SweepPoint[] = []
  for (let rpm = rpmStart; rpm <= rpmEnd; rpm += step) {
    const { torque, cycle, op } = brakeTorqueAt(rpm, throttle)
    points.push({
      rpm,
      torque,
      power: (torque * rpm * 2 * Math.PI) / 60,
      imep: cycle.imepNet,
      fmep: cycle.imepNet - (torque * 4 * Math.PI) / displacement(ENGINE),
      map: op.map,
      ve: op.ve,
      airMass: op.airMassPerCyl,
      peakPressure: cycle.peakPressure,
    })
  }
  return points
}

export function exportCsv(points: SweepPoint[]): string {
  const header = 'rpm,torque_Nm,power_kW,imep_kPa,map_kPa,ve,air_mg,peak_bar'
  const rows = points.map((p) =>
    [p.rpm, p.torque.toFixed(1), (p.power / 1000).toFixed(1), (p.imep / 1000).toFixed(0),
     (p.map / 1000).toFixed(1), p.ve.toFixed(3), (p.airMass * 1e6).toFixed(0),
     (p.peakPressure / 1e5).toFixed(1)].join(','))
  return [header, ...rows].join('\n')
}
