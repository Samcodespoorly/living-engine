export interface EngineParams {
  bore: number
  stroke: number
  rod: number
  compressionRatio: number
  cylinders: number
  firingOrderOffsets: number[]
  inertia: number
  idleRpm: number
  redlineRpm: number
  ambientKpa: number
  ambientK: number
  lhv: number
  afrWot: number
  afrCruise: number
  combustionEfficiency: number
  wallLossCoeff: number
  wallTempK: number
  gammaCompression: number
  gammaCombustion: number
  sparkAdvanceDeg: [number, number][]
  burnDurationDeg: [number, number][]
  veTable: [number, number][]
  veScale: number
  mapWotKpa: number
  exhaustBackKpaPer1000Rpm: number
  chenFlynn: { a: number; b: number; c: number; d: number }
  accessoryTorque: number
  coolantTargetC: number
  coolantTauS: number
  oilTargetC: number
  oilTauS: number
}

// Stock 2JZ-GE (JZZ31 Soarer / SC300). Geometry and rated outputs from
// Toyota published specs; starred constants are calibration outputs from
// scripts/calibrate.ts against the stock dyno fixture — see docs/PHYSICS.md.
export const ENGINE: EngineParams = {
  bore: 0.086,
  stroke: 0.086,
  rod: 0.142,
  compressionRatio: 10.0,
  cylinders: 6,
  firingOrderOffsets: [0, 120, 240, 360, 480, 600].map((d) => (d * Math.PI) / 180),
  inertia: 0.28,
  idleRpm: 700,
  redlineRpm: 6500,
  ambientKpa: 101.325,
  ambientK: 298,
  lhv: 44.0e6,
  afrWot: 12.8, // *
  afrCruise: 14.7,
  combustionEfficiency: 0.96, // *
  wallLossCoeff: 0.8, // *
  wallTempK: 450,
  gammaCompression: 1.33,
  gammaCombustion: 1.28,
  sparkAdvanceDeg: [
    [1000, 12],
    [2000, 20],
    [3000, 26],
    [4000, 30],
    [5000, 32],
    [6500, 34],
  ],
  burnDurationDeg: [
    [1000, 32],
    [2000, 38],
    [3000, 44],
    [4000, 50],
    [5000, 56],
    [6500, 66],
  ],
  // Identified from the stock dyno fixture by scripts/calibrate.ts — the one
  // fitted table in the model; everything else is first-principles or
  // literature. Low-rpm plateau is consistent with ACIS long runners.
  veTable: [
    [1500, 0.9162],
    [2000, 0.8909],
    [2500, 0.8813],
    [3000, 0.8841],
    [3500, 0.885],
    [4000, 0.889],
    [4400, 0.8879],
    [4800, 0.8814],
    [5200, 0.86],
    [5800, 0.8179],
    [6200, 0.7638],
    [6500, 0.7153],
  ],
  veScale: 1.0, // *
  mapWotKpa: 98,
  exhaustBackKpaPer1000Rpm: 1.2,
  chenFlynn: { a: 0.35e5, b: 0.004, c: 900, d: 9 }, // * Pa, -, Pa·s/m, Pa·s²/m²
  accessoryTorque: 6,
  coolantTargetC: 88,
  coolantTauS: 180,
  oilTargetC: 95,
  oilTauS: 300,
}

export const R_AIR = 287.05
export const CV_AIR = 718

export const pistonArea = (p: EngineParams) => (Math.PI * p.bore * p.bore) / 4
export const displacedVolumePerCyl = (p: EngineParams) => pistonArea(p) * p.stroke
export const clearanceVolume = (p: EngineParams) =>
  displacedVolumePerCyl(p) / (p.compressionRatio - 1)
export const displacement = (p: EngineParams) => displacedVolumePerCyl(p) * p.cylinders

export function interp(table: [number, number][], x: number): number {
  if (x <= table[0][0]) return table[0][1]
  const last = table[table.length - 1]
  if (x >= last[0]) return last[1]
  for (let i = 1; i < table.length; i++) {
    if (x <= table[i][0]) {
      const [x0, y0] = table[i - 1]
      const [x1, y1] = table[i]
      return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0)
    }
  }
  return last[1]
}
