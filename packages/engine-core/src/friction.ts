import { ENGINE, displacement } from './params'

export function frictionTorque(rpm: number, peakPressure: number): number {
  const { a, b, c, d } = ENGINE.chenFlynn
  const meanPistonSpeed = (2 * ENGINE.stroke * rpm) / 60
  const fmep = a + b * peakPressure + c * meanPistonSpeed + d * meanPistonSpeed ** 2
  return (fmep * displacement(ENGINE)) / (4 * Math.PI) + ENGINE.accessoryTorque
}
