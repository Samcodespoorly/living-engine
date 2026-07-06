import { ENGINE, interp } from './params'

export function volumetricEfficiency(rpm: number, _throttle: number): number {
  return interp(ENGINE.veTable, rpm) * ENGINE.veScale
}

export function manifoldPressure(rpm: number, throttle: number): number {
  const wot = (ENGINE.mapWotKpa - rpm * 0.0004) * 1e3
  const idle = 35e3
  const t = Math.max(0, Math.min(1, throttle))
  return idle + (wot - idle) * Math.sqrt(t)
}

export function exhaustPressure(rpm: number): number {
  return (101.325 + ENGINE.exhaustBackKpaPer1000Rpm * (rpm / 1000)) * 1e3
}
