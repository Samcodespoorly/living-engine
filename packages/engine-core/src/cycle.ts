import { ENGINE, R_AIR, clearanceVolume, pistonArea, displacedVolumePerCyl } from './params'
import { wiebe } from './wiebe'

export interface CycleOp {
  rpm: number
  map: number
  exhaustKpa: number
  airMassPerCyl: number
  fuelMass: number
  sparkAdvanceDeg: number
  burnDurationDeg: number
  wallLossCoeff: number
}

export interface CycleResult {
  theta: Float64Array
  pressure: Float64Array
  volume: Float64Array
  temperature: Float64Array
  imepGross: number
  imepNet: number
  work: number
  peakPressure: number
}

const DEG = Math.PI / 180
const STEP = 0.5 * DEG
const STEPS = Math.round((4 * Math.PI) / STEP)

const cvUnburned = R_AIR / (ENGINE.gammaCompression - 1)
const cvBurned = R_AIR / (ENGINE.gammaCombustion - 1)

export function runCycle(op: CycleOp, geomOverride?: { compressionRatio: number }): CycleResult {
  const cr = geomOverride?.compressionRatio ?? ENGINE.compressionRatio
  const A_p = pistonArea(ENGINE)
  const Vd = displacedVolumePerCyl(ENGINE)
  const Vc = Vd / (cr - 1)
  const r = ENGINE.stroke / 2
  const l = ENGINE.rod
  const volume = (th: number) => {
    const s = (r * Math.sin(th)) / l
    return Vc + A_p * (r * (1 - Math.cos(th)) + l * (1 - Math.sqrt(1 - s * s)))
  }

  const omega = (op.rpm * 2 * Math.PI) / 60
  const m = op.airMassPerCyl + op.fuelMass
  const thetaSpark = 2 * Math.PI - op.sparkAdvanceDeg * DEG
  const burnDur = op.burnDurationDeg * DEG
  const qTotal = op.fuelMass * ENGINE.lhv * ENGINE.combustionEfficiency

  const theta = new Float64Array(STEPS)
  const pressure = new Float64Array(STEPS)
  const vol = new Float64Array(STEPS)
  const temp = new Float64Array(STEPS)

  const ivc = Math.PI
  const evo = 3 * Math.PI
  let T = 0
  let p = 0
  let workNet = 0
  let workClosed = 0
  let peak = 0

  for (let i = 0; i < STEPS; i++) {
    const th = i * STEP
    const V = volume(th)
    const Vnext = volume(th + STEP)
    const dV = Vnext - V

    if (th < ivc) {
      p = op.map
      T = 310
      workNet += p * dV
    } else if (th < evo) {
      if (th - STEP < ivc) {
        T = (op.map * V) / (m * R_AIR)
        p = op.map
      }
      const xb = qTotal > 0 ? wiebe(th, thetaSpark, burnDur) : 0
      const xbNext = qTotal > 0 ? wiebe(th + STEP, thetaSpark, burnDur) : 0
      const cv = cvUnburned + (cvBurned - cvUnburned) * xb
      const dQc = qTotal * (xbNext - xb)
      const dQw = op.wallLossCoeff * m * cv * (T - ENGINE.wallTempK) * (STEP / omega) * 100
      const p0 = p
      const dT1 = (dQc - dQw - p0 * dV) / (m * cv)
      const p1 = (m * R_AIR * (T + dT1)) / Vnext
      const dT = (dQc - dQw - ((p0 + p1) / 2) * dV) / (m * cv)
      T += dT
      p = (m * R_AIR * T) / Vnext
      const dW = ((p0 + p) / 2) * dV
      workClosed += dW
      workNet += dW
    } else {
      p = op.exhaustKpa
      workNet += p * dV
    }

    theta[i] = th
    vol[i] = V
    pressure[i] = p
    temp[i] = T
    if (p > peak) peak = p
  }

  return {
    theta,
    pressure,
    volume: vol,
    temperature: temp,
    imepGross: workClosed / Vd,
    imepNet: workNet / Vd,
    work: workNet,
    peakPressure: peak,
  }
}
