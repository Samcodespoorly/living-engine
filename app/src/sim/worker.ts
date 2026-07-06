import {
  initialState,
  stepTransient,
  quasiSteadyTorque,
  oilPressureKpa,
  operatingPoint,
  brakeTorqueAt,
  runCycle,
  ENGINE,
  type EngineState,
} from '@living-engine/engine-core'

let state: EngineState = initialState()
let throttle = 0
let load = 0
let running = false
let pulling = false

const PHYSICS_HZ = 100
const SNAPSHOT_HZ = 30

function snapshot() {
  const t = pulling ? 1 : throttle
  const torque = state.rpm >= ENGINE.redlineRpm ? 0 : quasiSteadyTorque(state.rpm, Math.max(t, 0.12))
  const op = operatingPoint(state.rpm, Math.max(t, 0.12))
  postMessage({
    type: 'snapshot',
    snapshot: {
      t: state.t,
      rpm: state.rpm,
      torque,
      power: (torque * state.rpm * 2 * Math.PI) / 60,
      map: op.map,
      afr: op.airMassPerCyl / op.fuelMass,
      coolantC: state.coolantC,
      oilC: state.oilC,
      oilKpa: oilPressureKpa(state.rpm, state.oilC),
      throttle: t,
    },
  })
}

setInterval(() => {
  if (!running || pulling) return
  const dt = 1 / PHYSICS_HZ
  for (let i = 0; i < 1; i++) state = stepTransient(state, throttle, load, dt)
}, 1000 / PHYSICS_HZ)

setInterval(() => {
  if (running) snapshot()
}, 1000 / SNAPSHOT_HZ)

async function dynoPull() {
  pulling = true
  postMessage({ type: 'pullStart' })
  const step = 50
  for (let rpm = 1500; rpm <= ENGINE.redlineRpm; rpm += step) {
    const { torque } = brakeTorqueAt(rpm, 1.0)
    state = { ...state, rpm }
    postMessage({
      type: 'pullPoint',
      point: { rpm, torque, power: (torque * rpm * 2 * Math.PI) / 60 },
    })
    await new Promise((r) => setTimeout(r, 3500 / ((ENGINE.redlineRpm - 1500) / step)))
  }
  postMessage({ type: 'pullDone' })
  state = { ...state, rpm: 1500 }
  pulling = false
}

onmessage = (e: MessageEvent) => {
  const msg = e.data
  if (msg.type === 'start') running = true
  if (msg.type === 'stop') running = false
  if (msg.type === 'throttle') throttle = msg.value
  if (msg.type === 'load') load = msg.value
  if (msg.type === 'pull' && !pulling) dynoPull()
  if (msg.type === 'trace') {
    const res = runCycle(operatingPoint(Math.max(state.rpm, 800), Math.max(throttle, 0.12)))
    postMessage({
      type: 'trace',
      trace: {
        theta: Array.from(res.theta),
        pressure: Array.from(res.pressure),
        volume: Array.from(res.volume),
        imepNet: res.imepNet,
        peakPressure: res.peakPressure,
      },
      id: msg.id,
    })
  }
}
