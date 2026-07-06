import { ENGINE, pistonArea, clearanceVolume } from './params'

const r = ENGINE.stroke / 2
const l = ENGINE.rod
const A = pistonArea(ENGINE)
const Vc = clearanceVolume(ENGINE)

export function pistonPosition(theta: number): number {
  const s = (r * Math.sin(theta)) / l
  return r * (1 - Math.cos(theta)) + l * (1 - Math.sqrt(1 - s * s))
}

export function cylinderVolume(theta: number): number {
  return Vc + A * pistonPosition(theta)
}

export function dVdTheta(theta: number): number {
  const sin = Math.sin(theta)
  const cos = Math.cos(theta)
  const root = Math.sqrt(1 - ((r * sin) / l) ** 2)
  return A * r * sin * (1 + (r * cos) / (l * root))
}
