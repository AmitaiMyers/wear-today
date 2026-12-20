import type { BottomKind, DressKind, Garment, OuterKind, ShoeKind, TopKind } from '../domain/garment'
import { CX, at, lerp, mirror, mirrorAll, pt, shape, symmetric, tube, tubeEdge, type Pt } from './geometry'
import { Y, forearmPoint, leftLeg, legAt, upperArmPoint, type Arm, type Proportions } from './body'
import { arms } from './person'
import { dot, last, line, pairOfLines, sag, shapeEl, stroke, type Art, type Paint } from './svg'

// One drawing per kind of garment, built on the body's proportions so it fits every build.

interface Cut {
  ease: number // how far the garment stands off the body
  hemY: number
  flare: number // extra width at the hem
}

const SEAM = 0.55 // opacity of seams and folds

function shoulderRun(p: Proportions, cut: Cut, neckY: number): Pt[] {
  return [pt(CX - p.neck - 3, neckY), pt(CX - p.shoulder * 0.62, Y.shoulder - 6), pt(CX - p.shoulder - cut.ease * 0.4 - 2, Y.shoulder + 2)]
}

function sideRun(p: Proportions, cut: Cut): Pt[] {
  const waist = ((p.chest + p.hip) / 2) * 0.97
  return [
    pt(CX - p.chest - cut.ease, Y.armpit + 2),
    pt(CX - waist - cut.ease, Y.waist),
    pt(CX - Math.max(p.hip, p.chest - 2) - cut.ease - cut.flare, cut.hemY),
  ]
}

interface Sleeve {
  points: Pt[]
  widths: number[]
}

function sleeveFor(arm: Arm, p: Proportions, length: 'short' | 'long', ease: number): Sleeve {
  const top = pt(arm.shoulder.x + Math.sign(CX - arm.shoulder.x) * 2, arm.shoulder.y - 9)
  if (length === 'short') return { points: [top, upperArmPoint(arm, 0.5)], widths: [p.upperArm + ease + 9, p.upperArm + ease + 3] }
  return {
    points: [top, arm.elbow, forearmPoint(arm, 0.97)],
    widths: [p.upperArm + ease + 9, p.upperArm * 0.9 + ease + 1.5, p.forearm + ease * 0.6 + 1.5],
  }
}

/** Points across the sleeve a little above its end, for a cuff or hem line. */
function cuffLine(sleeve: Sleeve, back: number): Pt[] {
  const [a, b] = [at(sleeve.points, sleeve.points.length - 2), last(sleeve.points)]
  const t = 1 - back / Math.hypot(b.x - a.x, b.y - a.y)
  const centre = lerp(a, b, t)
  const width = last(sleeve.widths) - 1
  return tubeEdge([a, centre], [width, width], 1).slice(1).concat(tubeEdge([a, centre], [width, width], -1).slice(1))
}

function sleeves(p: Proportions, length: 'short' | 'long', ease: number, paint: Paint, cuff: number): Art {
  const both = arms(p).map((arm) => sleeveFor(arm, p, length, ease))
  const details = both
    .map((sleeve, side) => {
      // The seam where the sleeve meets the body, on the side facing the torso.
      const inner = tubeEdge(sleeve.points, sleeve.widths, side === 0 ? -1 : 1)
      const hem = cuff > 0 ? line(cuffLine(sleeve, cuff), paint.line, 1.2, SEAM) : ''
      return line(inner, paint.line, 1, 0.45) + hem
    })
    .join('')
  return { shapes: both.map((s) => shapeEl(tube(s.points, s.widths, 'flat'))), details }
}

const join = (...parts: Art[]): Art => ({ shapes: parts.flatMap((a) => a.shapes), details: parts.map((a) => a.details).join('') })

const TOP_CUTS: Record<TopKind, Cut> = {
  tee: { ease: 3, hemY: Y.hip + 4, flare: 0 },
  shirt: { ease: 4, hemY: Y.hip + 12, flare: 1 },
  sweater: { ease: 5, hemY: Y.hip + 4, flare: 0 },
  hoodie: { ease: 6.5, hemY: Y.hip + 6, flare: 0 },
}

export function drawTop(garment: Garment<TopKind>, p: Proportions, paint: Paint): Art {
  const cut = TOP_CUTS[garment.kind]
  const neckY = garment.kind === 'shirt' ? 102 : 106
  const neckDip = garment.kind === 'shirt' ? 118 : 124
  const hemDip = garment.kind === 'shirt' ? cut.hemY + 9 : cut.hemY + 3
  const body: Art = { shapes: [shapeEl(symmetric([shoulderRun(p, cut, neckY), sideRun(p, cut)], { top: neckDip, bottom: hemDip }))], details: '' }
  const neckL = pt(CX - p.neck - 3, neckY)
  const hemL = last(sideRun(p, cut))
  const hemBand = (up: number) => sag(pt(hemL.x + 1, hemL.y - up), pt(2 * CX - hemL.x - 1, hemL.y - up), hemDip - up)

  switch (garment.kind) {
    case 'tee':
      return join(body, sleeves(p, 'short', cut.ease, paint, 3.5), { shapes: [], details: stroke(sag(neckL, mirror(neckL), neckDip), paint.line, 2.4, SEAM) + stroke(hemBand(3.5), paint.line, 1, 0.35) })
    case 'sweater':
      return join(body, sleeves(p, 'long', cut.ease, paint, 7), {
        shapes: [],
        details:
          stroke(sag(neckL, mirror(neckL), neckDip), paint.line, 4, 0.5) +
          stroke(hemBand(8), paint.line, 1.2, SEAM) +
          // Folds where the knit bunches above the hem band.
          pairOfLines([pt(CX - 20, Y.waist + 18), pt(CX - 16, Y.hip - 6)], paint.line, 1, 0.25),
      })
    case 'hoodie': {
      const hood = shapeEl(shape([[pt(CX - 31, Y.shoulder), pt(CX - 31, 98), pt(CX - 15, 87)], [pt(CX + 15, 87), pt(CX + 31, 98), pt(CX + 31, Y.shoulder)]]))
      const pocket = shape([[pt(CX - 28, Y.waist - 8), pt(CX + 28, Y.waist - 8)], [pt(CX + 36, Y.hip - 14), pt(CX - 36, Y.hip - 14)]])
      return join({ shapes: [hood], details: '' }, body, sleeves(p, 'long', cut.ease, paint, 8), {
        shapes: [],
        details:
          stroke(sag(neckL, mirror(neckL), neckDip), paint.line, 3, SEAM) +
          pairOfLines([pt(CX - 6, 118), pt(CX - 6.5, 150)], paint.line, 1.6, 0.8) +
          stroke(pocket, paint.line, 1.2, SEAM) +
          stroke(hemBand(9), paint.line, 1.2, SEAM),
      })
    }
    case 'shirt': {
      const collar = [pt(CX - p.neck - 3.5, 101), pt(CX - 1, 119), pt(CX - 17, 124)]
      const buttons = [140, 168, 196, 224, 252].map((y) => dot(pt(CX + 2.5, y), 1.7, paint.line, 0.9)).join('')
      return join(body, sleeves(p, 'long', cut.ease, paint, 9), {
        shapes: [shapeEl(shape([collar])), shapeEl(shape([mirrorAll(collar)]))],
        details:
          // Collar band around the neck, collar edges, placket and buttons.
          stroke(`M ${CX - p.neck - 2} 104 Q ${CX} 95 ${CX + p.neck + 2} 104`, paint.fill, 5) +
          stroke(shape([collar]), paint.line, 1, SEAM) +
          stroke(shape([mirrorAll(collar)]), paint.line, 1, SEAM) +
          line([pt(CX, 121), pt(CX, hemDip - 4)], paint.line, 1, SEAM) +
          buttons,
      })
    }
  }
}

const OUTER_CUTS: Record<OuterKind, Cut & { gap: number; lapelY: number }> = {
  jacket: { ease: 8, hemY: Y.hip + 20, flare: 1, gap: 8, lapelY: 176 },
  blazer: { ease: 7, hemY: Y.hip + 30, flare: 2, gap: 3, lapelY: 246 },
  coat: { ease: 10, hemY: Y.knee + 16, flare: 13, gap: -4, lapelY: 212 },
}

export function drawOuter(garment: Garment<OuterKind>, p: Proportions, paint: Paint): Art {
  const cut = OUTER_CUTS[garment.kind]
  const edge = CX - cut.gap
  const neck = pt(CX - p.neck - 4, 104)
  const side = sideRun(p, cut)
  const hemOuter = last(side)
  const panel = [
    shoulderRun(p, cut, 104),
    side,
    [pt(edge, cut.hemY + 2), pt(edge, cut.lapelY)],
    [pt(edge, cut.lapelY), pt(CX - 19, 158), neck],
  ]
  const lapel = [neck, pt(CX - 31, 146), pt(CX - 25, 152), pt(edge - 1, cut.lapelY), pt(CX - 19, 158)]
  const lapels = garment.kind === 'jacket' ? '' : stroke(shape([lapel]), paint.line, 1, 0.7) + stroke(shape([mirrorAll(lapel)]), paint.line, 1, 0.7)
  const frontEdge = line([pt(edge, cut.lapelY), pt(edge, cut.hemY + 2)], paint.line, 1.2, 0.7)
  const pocketY = garment.kind === 'coat' ? Y.hip + 22 : cut.hemY - 26
  const pockets = pairOfLines([pt(hemOuter.x + cut.ease + 6, pocketY), pt(hemOuter.x + cut.ease + 24, pocketY + 2)], paint.line, 1.4, SEAM)
  const buttons =
    garment.kind === 'coat'
      ? [cut.lapelY + 22, cut.lapelY + 62, cut.lapelY + 102].map((y) => dot(pt(edge - 4, y), 2.6, paint.line)).join('')
      : garment.kind === 'blazer'
        ? dot(pt(edge - 3, cut.lapelY + 6), 2.4, paint.line)
        : ''
  const collar = garment.kind === 'jacket' ? pairOfLines([neck, pt(CX - 24, 150), pt(edge - 1, cut.lapelY)], paint.line, 1.2, SEAM) : ''
  return join(
    { shapes: [shapeEl(shape(panel.map(mirrorAll))), shapeEl(shape(panel))], details: '' },
    sleeves(p, 'long', cut.ease, paint, 0),
    { shapes: [], details: frontEdge + lapels + collar + pockets + buttons },
  )
}

const LEG_CUTS: Record<Exclude<BottomKind, 'skirt'>, { ease: number; minHalf: number; hemY: number }> = {
  trousers: { ease: 4, minHalf: 12.5, hemY: Y.ankle + 6 },
  jeans: { ease: 2.5, minHalf: 10, hemY: Y.ankle + 4 },
  cropped: { ease: 3.5, minHalf: 11.5, hemY: Y.ankle - 14 },
  wide: { ease: 7, minHalf: 18, hemY: Y.ankle + 10 },
  shorts: { ease: 5, minHalf: 0, hemY: 352 },
}

const DENIM_STITCH = '#c99a3f'

export function drawBottom(garment: Garment<BottomKind>, p: Proportions, paint: Paint): Art {
  const waistband = pairOfLines([pt(CX - p.waist - 2.5, Y.waist + 14), pt(CX, Y.waist + 15)], paint.line, 1.1, SEAM)
  if (garment.kind === 'skirt') {
    const hemY = 404
    const outline = symmetric([[pt(CX - p.waist - 2, Y.waist + 4), pt(CX - p.hip - 4, Y.hip + 4), pt(CX - p.hip - 17, hemY)]], { bottom: hemY + 5 })
    const folds = pairOfLines([pt(CX - 16, Y.hip + 10), pt(CX - 22, hemY - 2)], paint.line, 1, 0.3) + line([pt(CX + 2, Y.hip + 20), pt(CX + 3, hemY + 2)], paint.line, 1, 0.25)
    return { shapes: [shapeEl(outline)], details: waistband + folds }
  }
  const cut = LEG_CUTS[garment.kind]
  const slices = leftLeg(p)
  const legSlice = (y: number) => {
    const slice = legAt(slices, y)
    return { centre: slice.centre, half: Math.max(slice.half + cut.ease, cut.minHalf) }
  }
  const outerYs = [Y.crotch, Y.knee, Y.calf, cut.hemY].filter((y) => y <= cut.hemY)
  const outer = [pt(CX - p.waist - 3, Y.waist + 4), pt(CX - p.hip - cut.ease * 0.6, Y.hip), ...outerYs.map((y) => pt(legSlice(y).centre - legSlice(y).half, y))]
  const innerYs = [cut.hemY, Y.calf, Y.knee].filter((y) => y <= cut.hemY && y > Y.crotch + 10)
  // Legs overlap slightly at the centre so no skin shows between them where they touch.
  const inner = [...new Set(innerYs)].map((y) => pt(Math.min(legSlice(y).centre + legSlice(y).half, CX + 0.8), y))
  const outline = symmetric([outer, [...inner, pt(CX, Y.crotch + 4)]])

  const hem = legSlice(cut.hemY)
  const hemLine = (colour: string, dash = '') => pairOfLines([pt(hem.centre - hem.half + 1, cut.hemY - 4), pt(hem.centre + hem.half - 1, cut.hemY - 4)], colour, 1.1, SEAM, dash)
  const fly = line([pt(CX + 3, Y.waist + 15), pt(CX + 4, Y.crotch - 16), pt(CX, Y.crotch - 4)], paint.line, 1, 0.45)
  const pockets = pairOfLines([pt(CX - p.waist - 1, Y.waist + 15), pt(CX - p.hip + 5, Y.hip - 8)], paint.line, 1.1, SEAM)
  const knee = legSlice(Y.knee)
  const knees = cut.hemY > Y.knee ? pairOfLines([pt(knee.centre - 3, Y.knee - 6), pt(knee.centre + 4, Y.knee - 2)], paint.line, 1, 0.22) : ''
  const crease = (from: number) => pairOfLines([pt(legSlice(from).centre, from), pt(knee.centre, Y.knee), pt(hem.centre, cut.hemY - 6)], paint.line, 0.9, 0.2)

  switch (garment.kind) {
    case 'jeans': {
      const stitch = (points: Pt[]) => pairOfLines(points, DENIM_STITCH, 0.9, 0.85, '2.5 2')
      return {
        shapes: [shapeEl(outline)],
        details:
          waistband +
          line([pt(CX + 3, Y.waist + 15), pt(CX + 6, Y.crotch - 18), pt(CX, Y.crotch - 6)], DENIM_STITCH, 0.9, 0.85, '2.5 2') +
          stitch([pt(CX - p.waist - 1, Y.waist + 15), pt(CX - p.waist + 8, Y.waist + 28), pt(CX - p.waist + 16, Y.waist + 15)]) +
          hemLine(DENIM_STITCH, '2.5 2') +
          knees,
      }
    }
    case 'shorts':
      return { shapes: [shapeEl(outline)], details: waistband + fly + pockets + hemLine(paint.line) }
    case 'trousers':
    case 'cropped':
    case 'wide':
      return { shapes: [shapeEl(outline)], details: waistband + fly + pockets + crease(Y.hip + 16) + knees }
  }
}

export function drawDress(_garment: Garment<DressKind>, p: Proportions, paint: Paint): Art {
  const cut: Cut = { ease: 2, hemY: 420, flare: 0 }
  const neckL = pt(CX - p.neck - 3, 106)
  const outline = symmetric(
    [shoulderRun(p, cut, 106), [pt(CX - p.chest - 2, Y.armpit + 2), pt(CX - p.waist - 3, Y.waist), pt(CX - p.hip - 6, Y.hip + 8), pt(CX - p.hip - 19, cut.hemY)]],
    { top: 132, bottom: cut.hemY + 5 },
  )
  return join({ shapes: [shapeEl(outline)], details: '' }, sleeves(p, 'short', cut.ease, paint, 3.5), {
    shapes: [],
    details:
      stroke(sag(neckL, mirror(neckL), 132), paint.line, 1.6, SEAM) +
      stroke(sag(pt(CX - p.waist - 3, Y.waist), pt(CX + p.waist + 3, Y.waist), Y.waist + 3), paint.line, 1.2, SEAM) +
      pairOfLines([pt(CX - 12, Y.hip), pt(CX - 18, cut.hemY - 4)], paint.line, 1, 0.28),
  })
}

export function drawShoes(garment: Garment<ShoeKind>, p: Proportions, paint: Paint): Art {
  const ankle = at(leftLeg(p), 4)
  const c = ankle.centre
  const a = ankle.half
  const sole = Y.ground - 3
  const outlines: Record<ShoeKind, Pt[][]> = {
    sneakers: [[pt(c - a - 2, Y.ankle - 8), pt(c + a + 2, Y.ankle - 8)], [pt(c + a + 3, Y.ankle - 1), pt(c + 9, Y.ankle + 16), pt(c + 6, sole)], [pt(c - 13, sole), pt(c - 15.5, Y.ankle + 18), pt(c - a - 3, Y.ankle)]],
    boots: [[pt(c - 11, 446), pt(c + 11, 446)], [pt(c + 11, Y.ankle - 6), pt(c + 10, Y.ankle + 14), pt(c + 6, sole)], [pt(c - 14, sole), pt(c - 16, Y.ankle + 16), pt(c - 12, Y.ankle - 4)]],
    smart: [[pt(c - a - 1, Y.ankle - 4), pt(c + a + 1, Y.ankle - 4)], [pt(c + a + 2, Y.ankle + 4), pt(c + 7, Y.ankle + 18), pt(c + 4, sole)], [pt(c - 11, sole), pt(c - 15, Y.ankle + 20), pt(c - a - 3, Y.ankle + 4)]],
    sandals: [[pt(c - 14, sole - 1), pt(c + 6, sole - 1)], [pt(c + 6, sole + 2)], [pt(c - 14, sole + 2)]],
  }
  const shoe = outlines[garment.kind]
  const soleColour = garment.kind === 'sneakers' ? '#f4f2ee' : paint.line
  const soleLine = (y: number, width: number) => pairOfLines([pt(c - 13.5, y), pt(c + 6, y)], soleColour, width, 1)
  const extras: Record<ShoeKind, string> = {
    sneakers: soleLine(sole - 1.5, 4.5) + [Y.ankle - 1, Y.ankle + 4, Y.ankle + 9].map((y) => pairOfLines([pt(c - 4, y), pt(c + 3, y)], paint.line, 1, 0.7)).join(''),
    boots: soleLine(sole - 1, 3.5) + pairOfLines([pt(c - 10, 452), pt(c - 10.5, 482)], paint.line, 3, 0.35),
    smart: soleLine(sole - 0.5, 2) + pairOfLines([pt(c - 7, Y.ankle + 16), pt(c - 3, Y.ankle + 19)], '#ffffff', 2, 0.35),
    sandals: pairOfLines([pt(c - a - 3, Y.ankle + 6), pt(c + a + 2, Y.ankle + 4)], paint.fill, 3, 1) + pairOfLines([pt(c - 12, Y.ankle + 18), pt(c + 6, Y.ankle + 16)], paint.fill, 3, 1),
  }
  return { shapes: [shapeEl(shape(shoe)), shapeEl(shape(shoe.map(mirrorAll)))], details: extras[garment.kind] }
}

