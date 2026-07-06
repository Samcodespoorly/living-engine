import type { EngineDataSource, Snapshot, TraceData } from '@living-engine/engine-core'

export interface PullPoint {
  rpm: number
  torque: number
  power: number
}

export class SimSource implements EngineDataSource {
  private worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' })
  private snapshotCbs = new Set<(s: Snapshot) => void>()
  private pullCbs = new Set<(p: PullPoint | 'start' | 'done') => void>()
  private traceWaiters = new Map<number, (t: TraceData) => void>()
  private traceId = 0

  constructor() {
    this.worker.onmessage = (e) => {
      const msg = e.data
      if (msg.type === 'snapshot') this.snapshotCbs.forEach((cb) => cb(msg.snapshot))
      if (msg.type === 'pullStart') this.pullCbs.forEach((cb) => cb('start'))
      if (msg.type === 'pullPoint') this.pullCbs.forEach((cb) => cb(msg.point))
      if (msg.type === 'pullDone') this.pullCbs.forEach((cb) => cb('done'))
      if (msg.type === 'trace') {
        this.traceWaiters.get(msg.id)?.(msg.trace)
        this.traceWaiters.delete(msg.id)
      }
    }
  }

  start() {
    this.worker.postMessage({ type: 'start' })
  }
  stop() {
    this.worker.postMessage({ type: 'stop' })
  }
  setThrottle(v: number) {
    this.worker.postMessage({ type: 'throttle', value: v })
  }
  setLoad(nm: number) {
    this.worker.postMessage({ type: 'load', value: nm })
  }
  pull() {
    this.worker.postMessage({ type: 'pull' })
  }
  onSnapshot(cb: (s: Snapshot) => void) {
    this.snapshotCbs.add(cb)
    return () => this.snapshotCbs.delete(cb)
  }
  onPull(cb: (p: PullPoint | 'start' | 'done') => void) {
    this.pullCbs.add(cb)
    return () => this.pullCbs.delete(cb)
  }
  getTrace(): Promise<TraceData> {
    const id = ++this.traceId
    this.worker.postMessage({ type: 'trace', id })
    return new Promise((resolve) => this.traceWaiters.set(id, resolve))
  }
}
