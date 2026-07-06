import type { PullPoint } from '../sim/SimSource'

export function exportCsv(pull: PullPoint[]) {
  const rows = ['rpm,torque_Nm,power_kW', ...pull.map((p) => `${p.rpm},${p.torque.toFixed(1)},${(p.power / 1000).toFixed(1)}`)]
  const blob = new Blob([rows.join('\n')], { type: 'text/csv' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = 'living-engine-pull.csv'
  a.click()
  URL.revokeObjectURL(a.href)
}
