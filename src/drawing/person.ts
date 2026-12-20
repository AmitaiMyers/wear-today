import { mixHex } from '../domain/colour'
import type { HairStyle, Look } from '../domain/look'
import { CX, at, mirror, mirrorAll, pt, shape, symmetric, tube, type Pt } from './geometry'
import { PROPORTIONS, Y, leftArm, leftLeg, type Arm, type Proportions } from './body'
import { shapeEl, stroke, type Art } from './svg'

// The person under the clothes: skin, head and hair.

const armShape = (arm: Arm, p: Proportions) =>
  tube([arm.shoulder, arm.elbow, arm.wrist], [p.upperArm, p.upperArm * 0.82, p.forearm * 0.78], 'round')

const mirrorArm = (arm: Arm): Arm => ({
  shoulder: mirror(arm.shoulder),
  elbow: mirror(arm.elbow),
  wrist: mirror(arm.wrist),
  fingertips: mirror(arm.fingertips),
})

export const arms = (p: Proportions): [Arm, Arm] => [leftArm(p), mirrorArm(leftArm(p))]

function legShape(p: Proportions): Pt[][] {
  const slices = leftLeg(p)
  const outer = slices.map((s) => pt(s.centre - s.half, s.y))
  const inner = slices
    .slice(1)
    .reverse()
    .map((s) => pt(Math.min(s.centre + s.half, CX - 0.5), s.y))
  return [outer, [...inner, pt(CX, Y.hip)]]
}

/** Torso, legs, arms and neck in skin. */
export function skin(look: Look): Art {
  const p = PROPORTIONS[look.build]
  const torso = symmetric([
    [pt(CX - p.neck, 78), pt(CX - p.neck, 106)],
    [pt(CX - p.shoulder + 9, Y.shoulder + 3), pt(CX - p.shoulder + 3, Y.shoulder + 12)],
    [pt(CX - p.chest + 1, Y.armpit), pt(CX - p.waist, Y.waist), pt(CX - p.hip, Y.hip), pt(CX - p.hip + 4, Y.crotch - 6)],
  ])
  const leg = legShape(p)
  const shadow = mixHex(look.skin, '#000000', 0.3)
  return {
    shapes: [torso, shape(leg), shape(leg.map(mirrorAll)), ...arms(p).map((arm) => armShape(arm, p))].map(shapeEl),
    // A soft shadow under the chin keeps the head from floating.
    details: stroke(`M ${CX - p.neck + 1} 92 Q ${CX} 100 ${CX + p.neck - 1} 92`, shadow, 5, 0.25),
  }
}

/** Hands, drawn over the sleeves. */
export function hands(look: Look): Art {
  const p = PROPORTIONS[look.build]
  return {
    shapes: arms(p).map((arm) => shapeEl(tube([arm.wrist, arm.fingertips], [p.forearm * 0.8, p.forearm * 0.7], 'round'))),
    details: '',
  }
}

/** Bare feet, when no shoes are worn (and under sandals). */
export function feet(look: Look): Art {
  const p = PROPORTIONS[look.build]
  const ankle = at(leftLeg(p), 4)
  const foot = [
    [pt(ankle.centre - ankle.half, Y.ankle - 4), pt(ankle.centre + ankle.half, Y.ankle - 4)],
    [pt(ankle.centre + ankle.half + 1, Y.ankle + 6), pt(ankle.centre + 6, Y.ground - 6), pt(ankle.centre + 2, Y.ground - 3)],
    [pt(ankle.centre - 10, Y.ground - 3), pt(ankle.centre - 13, Y.ground - 9), pt(ankle.centre - ankle.half - 2, Y.ankle + 6)],
  ]
  return { shapes: [shape(foot), shape(foot.map(mirrorAll))].map(shapeEl), details: '' }
}

const HEAD = `M ${CX} 29 C ${CX + 15} 29 ${CX + 23} 42 ${CX + 22} 59 C ${CX + 21} 76 ${CX + 11} 88 ${CX} 89 C ${CX - 11} 88 ${CX - 21} 76 ${CX - 22} 59 C ${CX - 23} 42 ${CX - 15} 29 ${CX} 29 Z`

export function head(): Art {
  const ears = [-1, 1].map((side) => `<ellipse cx="${CX + side * 21.5}" cy="62" rx="3.6" ry="6.5"/>`)
  return { shapes: [...ears, shapeEl(HEAD)], details: '' }
}

const at2 = (x: number, y: number) => `${CX + x} ${y}`

// Each style: hair behind the body (long hair only) and hair over the head.
const HAIR: Record<HairStyle, { behind: string[]; over: string[] }> = {
  buzz: {
    behind: [],
    over: [shapeEl(`M ${at2(-22.6, 57)} C ${at2(-24, 36)} ${at2(-14, 27.5)} ${at2(0, 27.5)} C ${at2(14, 27.5)} ${at2(24, 36)} ${at2(22.6, 57)} C ${at2(19, 46)} ${at2(12, 40)} ${at2(0, 39.5)} C ${at2(-12, 40)} ${at2(-19, 46)} ${at2(-22.6, 57)} Z`)],
  },
  short: {
    behind: [],
    over: [shapeEl(`M ${at2(-23.6, 61)} C ${at2(-27.5, 34)} ${at2(-12, 21)} ${at2(4, 22.5)} C ${at2(20, 23.5)} ${at2(27.5, 36)} ${at2(23.6, 59)} C ${at2(21.5, 47)} ${at2(14, 42)} ${at2(4, 41)} C ${at2(-5, 40)} ${at2(-13, 44)} ${at2(-17, 49)} C ${at2(-20, 53)} ${at2(-22, 57)} ${at2(-23.6, 61)} Z`)],
  },
  curly: {
    behind: [],
    over: [
      shapeEl(`M ${at2(-24, 62)} C ${at2(-27, 32)} ${at2(-14, 24)} ${at2(0, 24)} C ${at2(14, 24)} ${at2(27, 32)} ${at2(24, 62)} C ${at2(20, 47)} ${at2(12, 42)} ${at2(0, 42)} C ${at2(-12, 42)} ${at2(-20, 47)} ${at2(-24, 62)} Z`),
      ...Array.from({ length: 11 }, (_, i) => {
        const angle = Math.PI * (0.92 + (i / 10) * 1.16)
        return `<circle cx="${(CX + Math.cos(angle) * 22.5).toFixed(1)}" cy="${(52 + Math.sin(angle) * 24).toFixed(1)}" r="${i % 2 === 0 ? 8.5 : 7.5}"/>`
      }),
    ],
  },
  medium: {
    behind: [],
    over: [shapeEl(`M ${at2(-25, 95)} C ${at2(-31, 52)} ${at2(-25, 23)} ${at2(0, 22.5)} C ${at2(25, 23)} ${at2(31, 52)} ${at2(25, 95)} L ${at2(18.5, 95)} C ${at2(21, 68)} ${at2(18, 47)} ${at2(8, 42)} C ${at2(-4, 38)} ${at2(-16, 46)} ${at2(-19, 58)} C ${at2(-20.5, 70)} ${at2(-19.5, 84)} ${at2(-18.5, 95)} Z`)],
  },
  long: {
    behind: [shapeEl(`M ${at2(-27, 58)} C ${at2(-32, 100)} ${at2(-34, 150)} ${at2(-29, 180)} L ${at2(29, 180)} C ${at2(34, 150)} ${at2(32, 100)} ${at2(27, 58)} Z`)],
    over: [shapeEl(`M ${at2(-25.5, 132)} C ${at2(-32, 70)} ${at2(-26, 23)} ${at2(0, 22.5)} C ${at2(26, 23)} ${at2(32, 70)} ${at2(25.5, 132)} L ${at2(19, 129)} C ${at2(21.5, 90)} ${at2(19, 50)} ${at2(6, 42)} C ${at2(-6, 39)} ${at2(-17, 48)} ${at2(-19, 62)} C ${at2(-20.5, 84)} ${at2(-19.5, 110)} ${at2(-19, 129)} Z`)],
  },
  bun: {
    behind: [],
    over: [
      `<circle cx="${CX}" cy="24" r="11.5"/>`,
      shapeEl(`M ${at2(-22.8, 60)} C ${at2(-25, 36)} ${at2(-14, 27)} ${at2(0, 27)} C ${at2(14, 27)} ${at2(25, 36)} ${at2(22.8, 60)} C ${at2(20, 47)} ${at2(12, 40)} ${at2(0, 40)} C ${at2(-12, 40)} ${at2(-20, 47)} ${at2(-22.8, 60)} Z`),
    ],
  },
}

export function hairBehind(look: Look): Art {
  return { shapes: HAIR[look.hairStyle].behind, details: '' }
}

export function hairOver(look: Look): Art {
  const shine = mixHex(look.hair, '#ffffff', 0.4)
  const gloss = look.hairStyle === 'buzz' ? '' : stroke(`M ${at2(-11, 33)} Q ${at2(0, 27)} ${at2(11, 33)}`, shine, 2.2, 0.45)
  return { shapes: HAIR[look.hairStyle].over, details: gloss }
}
