// Small path helpers for the figure drawing. All shapes live in a 240 × 560 viewBox centred on CX.

export const VIEW = { width: 240, height: 560 } as const
export const CX = VIEW.width / 2

export interface Pt {
  x: number
  y: number
}

export const pt = (x: number, y: number): Pt => ({ x, y })
export const lerp = (a: Pt, b: Pt, t: number): Pt => pt(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t)
/** The same point on the other side of the figure. */
export const mirror = (p: Pt): Pt => pt(2 * CX - p.x, p.y)
export const mirrorAll = (points: readonly Pt[]): Pt[] => points.map(mirror)

const num = (n: number) => String(Math.round(n * 10) / 10)
export const xy = (p: Pt) => `${num(p.x)} ${num(p.y)}`

export function at<T>(list: readonly T[], index: number): T {
  const value = list[index]
  if (value === undefined) throw new Error(`No entry ${index} in a list of ${list.length}`)
  return value
}

/** A smooth curve through the points (Catmull-Rom), continuing a path that is already at the first one. */
export function curveThrough(points: readonly Pt[]): string {
  let d = ''
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = at(points, Math.max(0, i - 1))
    const p1 = at(points, i)
    const p2 = at(points, i + 1)
    const p3 = at(points, Math.min(points.length - 1, i + 2))
    const c1 = pt(p1.x + (p2.x - p0.x) / 6, p1.y + (p2.y - p0.y) / 6)
    const c2 = pt(p2.x - (p3.x - p1.x) / 6, p2.y - (p3.y - p1.y) / 6)
    d += ` C ${xy(c1)} ${xy(c2)} ${xy(p2)}`
  }
  return d
}

/** A closed shape from runs of points: smooth inside a run, a sharp corner between runs. */
export function shape(runs: readonly (readonly Pt[])[]): string {
  let d = ''
  runs.forEach((run, i) => {
    d += i === 0 ? `M ${xy(at(run, 0))}` : ` L ${xy(at(run, 0))}`
    d += curveThrough(run)
  })
  return `${d} Z`
}

/**
 * A left-right symmetric shape from the runs of its left half, top to bottom.
 * The halves meet at the bottom and top in a straight line, or in a curve through the centre at the given y.
 */
export function symmetric(runs: readonly (readonly Pt[])[], join: { top?: number; bottom?: number } = {}): string {
  const first = at(at(runs, 0), 0)
  const lastRun = at(runs, runs.length - 1)
  const last = at(lastRun, lastRun.length - 1)
  let d = ''
  runs.forEach((run, i) => {
    d += i === 0 ? `M ${xy(at(run, 0))}` : ` L ${xy(at(run, 0))}`
    d += curveThrough(run)
  })
  d += join.bottom === undefined ? ` L ${xy(mirror(last))}` : ` Q ${xy(pt(CX, join.bottom))} ${xy(mirror(last))}`
  const right = [...runs].reverse().map((run) => mirrorAll([...run].reverse()))
  right.forEach((run, i) => {
    if (i > 0) d += ` L ${xy(at(run, 0))}`
    d += curveThrough(run)
  })
  d += join.top === undefined ? ' Z' : ` Q ${xy(pt(CX, join.top))} ${xy(first)} Z`
  return d
}

/** A limb-like band along the points, with the given full width at each point. */
export function tube(points: readonly Pt[], widths: readonly number[], end: 'flat' | 'round'): string {
  if (points.length < 2 || widths.length !== points.length) throw new Error('A tube needs 2+ points and one width per point')
  const normals = points.map((_, i) => {
    const a = at(points, Math.max(0, i - 1))
    const b = at(points, Math.min(points.length - 1, i + 1))
    const length = Math.hypot(b.x - a.x, b.y - a.y)
    return pt(-(b.y - a.y) / length, (b.x - a.x) / length)
  })
  const side = (sign: 1 | -1) =>
    points.map((p, i) => {
      const n = at(normals, i)
      const half = (at(widths, i) / 2) * sign
      return pt(p.x + n.x * half, p.y + n.y * half)
    })
  const left = side(1)
  const right = side(-1).reverse()
  const radius = num(at(widths, widths.length - 1) / 2)
  const cap = end === 'round' ? ` A ${radius} ${radius} 0 0 0 ${xy(at(right, 0))}` : ` L ${xy(at(right, 0))}`
  return `M ${xy(at(left, 0))}${curveThrough(left)}${cap}${curveThrough(right)} Z`
}

/** Points of a tube's edge, for drawing seams along a sleeve or leg. */
export function tubeEdge(points: readonly Pt[], widths: readonly number[], sign: 1 | -1): Pt[] {
  return points.map((p, i) => {
    const a = at(points, Math.max(0, i - 1))
    const b = at(points, Math.min(points.length - 1, i + 1))
    const length = Math.hypot(b.x - a.x, b.y - a.y)
    const half = (at(widths, i) / 2) * sign
    return pt(p.x - ((b.y - a.y) / length) * half, p.y + ((b.x - a.x) / length) * half)
  })
}

export const path = (points: readonly Pt[]) => `M ${xy(at(points, 0))}${curveThrough(points)}`
