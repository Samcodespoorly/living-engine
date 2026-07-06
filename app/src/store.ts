import { create } from 'zustand'
import type { Snapshot, TraceData } from '@living-engine/engine-core'
import { SimSource, type PullPoint } from './sim/SimSource'

export const source = new SimSource()

interface AppState {
  snapshot: Snapshot | null
  pull: PullPoint[]
  pulling: boolean
  trace: TraceData | null
  running: boolean
  throttle: number
  load: number
  slowMo: number
  setThrottle: (v: number) => void
  setLoad: (v: number) => void
  setSlowMo: (v: number) => void
  toggleRunning: () => void
  startPull: () => void
  refreshTrace: () => void
}

export const useStore = create<AppState>((set, get) => {
  source.onSnapshot((snapshot) => set({ snapshot }))
  source.onPull((p) => {
    if (p === 'start') set({ pull: [], pulling: true })
    else if (p === 'done') {
      set({ pulling: false })
      get().refreshTrace()
    } else set((s) => ({ pull: [...s.pull, p] }))
  })

  return {
    snapshot: null,
    pull: [],
    pulling: false,
    trace: null,
    running: false,
    throttle: 0,
    load: 0,
    slowMo: 100,
    setThrottle: (v) => {
      source.setThrottle(v)
      set({ throttle: v })
    },
    setLoad: (v) => {
      source.setLoad(v)
      set({ load: v })
    },
    setSlowMo: (v) => set({ slowMo: v }),
    toggleRunning: () => {
      const running = !get().running
      if (running) source.start()
      else source.stop()
      set({ running })
      if (running) setTimeout(() => get().refreshTrace(), 300)
    },
    startPull: () => {
      if (!get().running) get().toggleRunning()
      source.pull()
    },
    refreshTrace: async () => set({ trace: await source.getTrace() }),
  }
})
