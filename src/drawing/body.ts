import type { Build } from '../domain/look'
import { CX, at, lerp, pt, type Pt } from './geometry'

// The figure's proportions: a fashion croquis about eight heads tall, facing front, arms relaxed.

export interface Proportions {
  neck: number // half widths from the centre line
  shoulder: number
  chest: number
  waist: number
  hip: number
  thigh: number // half width of one leg
  knee: number
  calf: number
  ankle: number
  upperArm: number // full width of the arm
  forearm: number
}

export const PROPORTIONS: Record<Build, Proportions> = {
  slim: { neck: 8.5, shoulder: 40, chest: 33, waist: 26, hip: 34, thigh: 16.5, knee: 10.5, calf: 11, ankle: 6.5, upperArm: 12, forearm: 10 },
  regular: { neck: 9.5, shoulder: 44, chest: 37, waist: 30, hip: 37, thigh: 18, knee: 11.5, calf: 12, ankle: 7, upperArm: 13.5, forearm: 11 },
  broad: { neck: 11, shoulder: 50, chest: 43, waist: 37, hip: 41, thigh: 20.5, knee: 13, calf: 13.5, ankle: 8, upperArm: 16, forearm: 12.5 },
}

/** Heights in the viewBox, top to bottom. */
export const Y = {
  headTop: 28,
  headCentre: 58,
  chin: 88,
  neckBase: 110,
  shoulder: 118,
  armpit: 152,
  waist: 222,
  hip: 262,
  crotch: 294,
  knee: 392,
  calf: 436,
  ankle: 496,
  ground: 526,
} as const

export interface Arm {
  shoulder: Pt
  elbow: Pt
  wrist: Pt
  fingertips: Pt
}

/** The left arm (on the left of the picture); mirror it for the right. */
export function leftArm(p: Proportions): Arm {
  return {
    shoulder: pt(CX - p.shoulder + 6, Y.shoulder + 11),
    elbow: pt(CX - p.shoulder - 5, Y.waist - 4),
    wrist: pt(CX - p.shoulder - 10, 312),
    fingertips: pt(CX - p.shoulder - 11, 340),
  }
}

export interface LegSlice {
  y: number
  centre: number // x of the leg's centre line
  half: number // half the leg's width
}

/** Slices down the left leg, hip to ankle. */
export function leftLeg(p: Proportions): LegSlice[] {
  return [
    { y: Y.hip, centre: CX - p.hip / 2, half: p.hip / 2 },
    { y: Y.crotch, centre: CX - p.thigh - 0.5, half: p.thigh },
    { y: Y.knee, centre: CX - 15, half: p.knee },
    { y: Y.calf, centre: CX - 16, half: p.calf },
    { y: Y.ankle, centre: CX - 17, half: p.ankle },
  ]
}

/** The leg slice at any height, read between the nearest two. */
export function legAt(slices: readonly LegSlice[], y: number): LegSlice {
  const below = slices.findIndex((slice) => slice.y >= y)
  if (below <= 0) return at(slices, below === 0 ? 0 : slices.length - 1)
  const a = at(slices, below - 1)
  const b = at(slices, below)
  const t = (y - a.y) / (b.y - a.y)
  return { y, centre: a.centre + (b.centre - a.centre) * t, half: a.half + (b.half - a.half) * t }
}

export const forearmPoint = (arm: Arm, t: number) => lerp(arm.elbow, arm.wrist, t)
export const upperArmPoint = (arm: Arm, t: number) => lerp(arm.shoulder, arm.elbow, t)
