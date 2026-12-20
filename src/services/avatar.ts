import { ImageSegmenter } from '@mediapipe/tasks-vision'
import { fileUrl, VISION_FILES } from './vision'

const MAX_SIDE = 1024
const EDGE_LOW = 0.35 // confidence below this is background
const EDGE_HIGH = 0.65 // above this is fully the person
const MARGIN = 0.04

function toPng(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not encode the cut-out'))), 'image/png')
  })
}

function context2d(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
  const context = canvas.getContext('2d', { willReadFrequently: true })
  if (!context) throw new Error('Canvas 2D is not available')
  return context
}

async function createSegmenter(): Promise<ImageSegmenter> {
  return ImageSegmenter.createFromOptions(
    VISION_FILES,
    {
      baseOptions: { modelAssetPath: fileUrl('models/selfie_segmenter.tflite'), delegate: 'CPU' },
      runningMode: 'IMAGE',
      outputConfidenceMasks: true,
      outputCategoryMask: false,
    },
  )
}

/** Cuts the person out of a full-body photo, on the phone, and returns a trimmed transparent PNG. */
export async function cutOutPerson(photo: Blob): Promise<Blob> {
  const bitmap = await createImageBitmap(photo, { imageOrientation: 'from-image' })
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  const context = context2d(canvas)
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()

  const segmenter = await createSegmenter()
  const result = segmenter.segment(canvas)
  const mask = result.confidenceMasks?.[0]
  if (mask === undefined) throw new Error('No person found in the photo')
  if (mask.width !== canvas.width || mask.height !== canvas.height) throw new Error('Mask size does not match the photo')
  const confidence = mask.getAsFloat32Array()

  const image = context.getImageData(0, 0, canvas.width, canvas.height)
  let [minX, minY, maxX, maxY] = [canvas.width, canvas.height, -1, -1]
  for (let i = 0; i < confidence.length; i++) {
    const c = confidence[i]!
    const alpha = Math.min(1, Math.max(0, (c - EDGE_LOW) / (EDGE_HIGH - EDGE_LOW)))
    image.data[i * 4 + 3] = Math.round(alpha * 255)
    if (alpha > 0.5) {
      const x = i % canvas.width
      const y = Math.floor(i / canvas.width)
      minX = Math.min(minX, x)
      maxX = Math.max(maxX, x)
      minY = Math.min(minY, y)
      maxY = Math.max(maxY, y)
    }
  }
  result.close()
  segmenter.close()
  if (maxX < 0) throw new Error('No person found in the photo')
  context.putImageData(image, 0, 0)

  const pad = Math.round(Math.max(canvas.width, canvas.height) * MARGIN)
  const x0 = Math.max(0, minX - pad)
  const y0 = Math.max(0, minY - pad)
  const trimmed = document.createElement('canvas')
  trimmed.width = Math.min(canvas.width, maxX + pad) - x0
  trimmed.height = Math.min(canvas.height, maxY + pad) - y0
  context2d(trimmed).drawImage(canvas, x0, y0, trimmed.width, trimmed.height, 0, 0, trimmed.width, trimmed.height)
  return toPng(trimmed)
}
