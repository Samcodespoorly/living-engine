const A = 6.9
const M = 2

export function wiebe(theta: number, thetaSpark: number, burnDuration: number): number {
  if (theta <= thetaSpark) return 0
  const x = (theta - thetaSpark) / burnDuration
  if (x >= 1) return 1
  return 1 - Math.exp(-A * Math.pow(x, M + 1))
}
