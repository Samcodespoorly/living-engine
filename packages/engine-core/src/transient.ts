import { ENGINE } from './params'
import { brakeTorqueAt } from './sweep'

export interface EngineState {
  rpm: number
  coolantC: number
  oilC: number
  t: number
}

export function initialState(): EngineState {
  return { rpm: ENGINE.idleRpm, coolantC: 20, oilC: 20, t: 0 }
}

const cache = new Map<string, number>()

export function quasiSteadyTorque(rpm: number, throttle: number): number {
  const r = Math.round(rpm / 50) * 50
  const th = Math.round(throttle * 20) / 20
  const key = `${r}:${th}`
  let torque = cache.get(key)
  if (torque === undefined) {
    torque = brakeTorqueAt(Math.max(r, 500), th).torque
    cache.set(key, torque)
  }
  return torque
}

export function stepTransient(
  state: EngineState,
  throttle: number,
  loadTorque: number,
  dt: number,
): EngineState {
  const idleFloor = state.rpm < ENGINE.idleRpm * 1.3 ? 0.12 : 0
  const t = Math.max(throttle, idleFloor)
  const fuelCut = state.rpm >= ENGINE.redlineRpm
  const engineTorque = fuelCut ? 0 : quasiSteadyTorque(state.rpm, t)
  const omega = (state.rpm * 2 * Math.PI) / 60
  const domega = (engineTorque - loadTorque) / ENGINE.inertia
  const rpm = Math.max(0, state.rpm + ((domega * 60) / (2 * Math.PI)) * dt)

  const heat = 0.4 + 0.6 * Math.min(1, state.rpm / 3000)
  const coolantC = state.coolantC + ((ENGINE.coolantTargetC - state.coolantC) / ENGINE.coolantTauS) * heat * dt
  const oilC = state.oilC + ((ENGINE.oilTargetC - state.oilC) / ENGINE.oilTauS) * heat * dt

  return { rpm, coolantC, oilC, t: state.t + dt }
}

export function oilPressureKpa(rpm: number, oilC: number): number {
  return Math.max(60, 80 + 0.062 * rpm - 0.9 * (oilC - 20))
}
