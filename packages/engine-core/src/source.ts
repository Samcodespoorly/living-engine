import type { CycleResult } from './cycle'

export interface Snapshot {
  t: number
  rpm: number
  torque: number
  power: number
  map: number
  afr: number
  coolantC: number
  oilC: number
  oilKpa: number
  throttle: number
}

export interface EngineDataSource {
  start(): void
  stop(): void
  setThrottle(v: number): void
  setLoad(nm: number): void
  onSnapshot(cb: (s: Snapshot) => void): () => void
  getTrace(): Promise<CycleResult>
}
