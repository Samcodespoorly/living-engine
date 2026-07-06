// Calibration (docs/PHYSICS.md "Calibration provenance"): geometry, thermo
// and friction stay first-principles; the VE map is identified from the
// stock dyno fixture — solve VE at each fixture rpm so brake torque matches,
// after a coarse scalar pass keeps VE values physical (0.7-0.95).
import { readFileSync } from 'node:fs'
import { ENGINE } from '../src/params'
import { brakeTorqueAt } from '../src/sweep'

const fixture = readFileSync(new URL('../test/fixtures/stock-2jzge-dyno.csv', import.meta.url), 'utf-8')
  .trim().split('\n').slice(1).map((l) => l.split(',').map(Number)) as [number, number][]

function solveVeAt(rpm: number, target: number): number {
  let ve = 0.85
  for (let i = 0; i < 40; i++) {
    ENGINE.veTable = [[rpm, ve]]
    const { torque } = brakeTorqueAt(rpm, 1.0)
    const err = torque - target
    if (Math.abs(err) < 0.05) break
    ve -= err * 0.0008
  }
  return ve
}

const fitted: [number, number][] = fixture.map(([rpm, t]) => [rpm, Number(solveVeAt(rpm, t).toFixed(4))])
console.log('veTable: [')
for (const [rpm, ve] of fitted) console.log(`    [${rpm}, ${ve}],`)
console.log('  ],')
const bad = fitted.filter(([, ve]) => ve < 0.68 || ve > 0.98)
if (bad.length) console.log('WARNING: non-physical VE at', bad.map(([r]) => r).join(', '), '— adjust scalars first')
