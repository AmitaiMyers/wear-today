import { colourDistance, nearestColourName, rgbToHex, type Rgb } from '../domain/colour'
import type { ItemColour } from '../domain/item'

const MAX_SIDE = 1280
const JPEG_QUALITY = 0.85

function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Could not encode the photo'))), 'image/jpeg', JPEG_QUALITY)
  })
}

function drawScaled(bitmap: ImageBitmap, maxSide: number): HTMLCanvasElement {
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Canvas 2D is not available')
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  return canvas
}

/** Shrinks a camera photo to at most 1280px, upright, as JPEG. */
export async function compressPhoto(file: Blob): Promise<Blob> {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
  const blob = await canvasToBlob(drawScaled(bitmap, MAX_SIDE))
  bitmap.close()
  return blob
}

const SAMPLE_SIDE = 64
const BUCKET_BITS = 4 // 16 levels per channel
const MERGE_DISTANCE = 2500 // redmean² under this counts as the same colour
const MIN_SHARE = 0.12

/**
 * Main colours of the garment, read on the phone. Only the centre of the photo is sampled,
 * since the item is usually framed there and the edges are background.
 */
export async function dominantColours(photo: Blob, max = 3): Promise<ItemColour[]> {
  const bitmap = await createImageBitmap(photo)
  const canvas = drawScaled(bitmap, SAMPLE_SIDE)
  bitmap.close()
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Canvas 2D is not available')
  const x0 = Math.floor(canvas.width * 0.2)
  const y0 = Math.floor(canvas.height * 0.2)
  const { data } = context.getImageData(x0, y0, canvas.width - 2 * x0, canvas.height - 2 * y0)

  const buckets = new Map<number, { sum: Rgb; count: number }>()
  const shift = 8 - BUCKET_BITS
  for (let i = 0; i < data.length; i += 4) {
    const rgb = { r: data[i]!, g: data[i + 1]!, b: data[i + 2]! }
    const key = ((rgb.r >> shift) << (2 * BUCKET_BITS)) | ((rgb.g >> shift) << BUCKET_BITS) | (rgb.b >> shift)
    const bucket = buckets.get(key) ?? { sum: { r: 0, g: 0, b: 0 }, count: 0 }
    bucket.sum.r += rgb.r
    bucket.sum.g += rgb.g
    bucket.sum.b += rgb.b
    bucket.count += 1
    buckets.set(key, bucket)
  }

  const total = data.length / 4
  const clusters: { rgb: Rgb; count: number }[] = []
  const ranked = [...buckets.values()].sort((a, b) => b.count - a.count)
  for (const { sum, count } of ranked) {
    const rgb = { r: sum.r / count, g: sum.g / count, b: sum.b / count }
    const near = clusters.find((c) => colourDistance(c.rgb, rgb) < MERGE_DISTANCE)
    if (near) near.count += count
    else clusters.push({ rgb, count })
  }

  return clusters
    .filter((c) => c.count / total >= MIN_SHARE)
    .sort((a, b) => b.count - a.count)
    .slice(0, max)
    .map(({ rgb }) => {
      const hex = rgbToHex(rgb)
      return { name: nearestColourName(hex), hex }
    })
}
