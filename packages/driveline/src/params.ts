export interface DrivelineParams {
  gearRatios: number[]
  finalDrive: number
  tireRadius: number
  massKg: number
  cd: number
  frontalArea: number
  crr: number
  drivetrainEff: number
  mu: number
  rearWeightFraction: number
  shiftTimeS: number
  launchRpm: number
}

// JZZ31 Soarer / SC300 manual: R154 gearbox, stock open diff. Mass includes
// driver. mu is a street tire on a prepped strip.
export const DRIVELINE: DrivelineParams = {
  gearRatios: [3.251, 1.955, 1.31, 1.0, 0.753],
  finalDrive: 4.083,
  tireRadius: 0.301,
  massKg: 1620,
  cd: 0.32,
  frontalArea: 1.98,
  crr: 0.012,
  drivetrainEff: 0.85,
  mu: 0.95,
  rearWeightFraction: 0.53,
  shiftTimeS: 0.25,
  launchRpm: 3500,
}

export const AIR_DENSITY = 1.2
export const G = 9.81
export const QUARTER_MILE_M = 402.336
