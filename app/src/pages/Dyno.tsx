import { useStore } from '../store'
import { EngineScene } from '../three/EngineScene'
import { Gauge } from '../components/Gauge'
import { DynoChart } from '../components/DynoChart'
import { PVDiagram } from '../components/PVDiagram'
import { Controls } from '../components/Controls'

export function Dyno() {
  const snapshot = useStore((s) => s.snapshot)
  const pull = useStore((s) => s.pull)
  const trace = useStore((s) => s.trace)

  return (
    <div className="grid grid-cols-[460px_1fr_240px] gap-6 p-6 h-[calc(100vh-57px)]">
      <div className="flex flex-col gap-4 overflow-y-auto">
        <div className="bg-panel border border-edge rounded-lg p-4">
          <DynoChart pull={pull} />
        </div>
        <div className="bg-panel border border-edge rounded-lg p-4">
          <PVDiagram trace={trace} />
        </div>
      </div>

      <div className="bg-panel border border-edge rounded-lg overflow-hidden">
        <EngineScene />
      </div>

      <div className="flex flex-col gap-6">
        <div className="bg-panel border border-edge rounded-lg p-4 flex flex-col items-center gap-3">
          <Gauge label="rpm" unit="" value={snapshot?.rpm ?? 0} min={0} max={7000} redFrom={6500} size={150} />
          <div className="flex gap-2">
            <Gauge label="coolant" unit="°C" value={snapshot?.coolantC ?? 20} min={0} max={120} redFrom={105} size={90} />
            <Gauge label="oil" unit="kPa" value={snapshot?.oilKpa ?? 0} min={0} max={600} size={90} />
          </div>
          <div className="font-mono text-xs text-ink-2">
            {snapshot ? `${snapshot.torque.toFixed(0)} N·m · ${(snapshot.power / 1000).toFixed(0)} kW · AFR ${snapshot.afr.toFixed(1)}` : '—'}
          </div>
        </div>
        <div className="bg-panel border border-edge rounded-lg p-4">
          <Controls />
        </div>
      </div>
    </div>
  )
}
