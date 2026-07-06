import { dynoSweep, ENGINE, type SweepPoint } from '@living-engine/engine-core'
import { DRIVELINE as D, AIR_DENSITY, G, QUARTER_MILE_M } from './params'

export interface DragPoint {
  t: number
  v: number
  x: number
  rpm: number
  gear: number
  tractionLimited: boolean
}

export interface DragResult {
  timeS: number
  trapKmh: number
  trace: DragPoint[]
}

let curve: SweepPoint[] | null = null
function engineTorque(rpm: number): number {
  curve ??= dynoSweep(1.0, 1000, ENGINE.redlineRpm, 50)
  const clamped = Math.max(1000, Math.min(rpm, ENGINE.redlineRpm))
  const i = Math.min(curve.length - 2, Math.floor((clamped - 1000) / 50))
  const a = curve[i]
  const b = curve[i + 1]
  const f = (clamped - a.rpm) / (b.rpm - a.rpm)
  return a.torque + (b.torque - a.torque) * f
}

function rpmAt(v: number, gear: number): number {
  return (v / D.tireRadius) * D.gearRatios[gear] * D.finalDrive * (60 / (2 * Math.PI))
}

export function simQuarterMile(shiftRpm: number): DragResult {
  const dt = 0.005
  let t = 0
  let v = 0.1
  let x = 0
  let gear = 0
  let shiftTimer = 0
  const trace: DragPoint[] = []
  const maxTraction = D.mu * D.massKg * G * D.rearWeightFraction

  while (x < QUARTER_MILE_M && t < 30) {
    const rpm = rpmAt(v, gear)
    let force = 0
    let tractionLimited = false

    if (shiftTimer > 0) {
      shiftTimer -= dt
    } else {
      if (rpm >= Math.min(shiftRpm, ENGINE.redlineRpm) && gear < D.gearRatios.length - 1) {
        gear++
        shiftTimer = D.shiftTimeS
      } else {
        // slipping clutch off the line holds the engine at launch rpm
        const effRpm = Math.max(rpm, D.launchRpm)
        const wheelTorque = engineTorque(effRpm) * D.gearRatios[gear] * D.finalDrive * D.drivetrainEff
        force = wheelTorque / D.tireRadius
        if (force > maxTraction) {
          force = maxTraction
          tractionLimited = true
        }
      }
    }

    const drag = 0.5 * AIR_DENSITY * D.cd * D.frontalArea * v * v
    const rolling = D.crr * D.massKg * G
    const a = (force - drag - rolling) / D.massKg
    v = Math.max(0, v + a * dt)
    x += v * dt
    t += dt
    if (trace.length === 0 || t - trace[trace.length - 1].t >= 0.05) {
      trace.push({ t, v, x, rpm: rpmAt(v, gear), gear: gear + 1, tractionLimited })
    }
  }

  return { timeS: t, trapKmh: v * 3.6, trace }
}
