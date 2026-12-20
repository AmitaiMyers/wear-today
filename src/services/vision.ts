// MediaPipe's runtime and models ship as the app's own files (see scripts/copy-vision-assets.mjs and public/models),
// so cut-outs run on the phone, also offline.
export const fileUrl = (path: string) => new URL(`${import.meta.env.BASE_URL}${path}`, document.baseURI).href

export const VISION_FILES = {
  wasmLoaderPath: fileUrl('mediapipe/vision_wasm_internal.js'),
  wasmBinaryPath: fileUrl('mediapipe/vision_wasm_internal.wasm'),
}

const MAX_SIDE = 1024
const EDGE_LOW = 0.35 // confidence below this is background
const EDGE_HIGH = 0.65 // above this is fully the subject
const MARGIN = 0.04

export function context2d(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
  const context = canvas.getContext('2d', { willReadFrequently: true })
  if (!context) throw new Error('Canvas 2D is not available')
  return context
}

/** The photo drawn upright on a canvas, at most 1024px on its long side. */
export async function photoCanvas(photo: Blob): Promise<HTMLCanvasElement> {
  const bitmap = await createImageBitmap(photo, { imageOrientation: 'from-image' })
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  context2d(canvas).drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  return canvas
}

export function encode(canvas: HTMLCanvasElement, type: 'image/png' | 'image/jpeg'): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not encode the picture'))), type, 0.92)
  })
}

/**
 * Keeps only the subject the mask found, trimmed to it with a small margin. Transparent around it,
 * or laid on a flat colour when one is given. Returns the canvas and how much of the photo the subject filled.
 */
export function cutOut(canvas: HTMLCanvasElement, confidence: Float32Array, background?: string): { canvas: HTMLCanvasElement; share: number } {
  if (confidence.length !== canvas.width * canvas.height) throw new Error('Mask size does not match the photo')
  const context = context2d(canvas)
  const image = context.getImageData(0, 0, canvas.width, canvas.height)
  let [minX, minY, maxX, maxY, inside] = [canvas.width, canvas.height, -1, -1, 0]
  for (let i = 0; i < confidence.length; i++) {
    const alpha = Math.min(1, Math.max(0, (confidence[i]! - EDGE_LOW) / (EDGE_HIGH - EDGE_LOW)))
    image.data[i * 4 + 3] = Math.round(alpha * 255)
    if (alpha > 0.5) {
      inside += 1
      const x = i % canvas.width
      const y = Math.floor(i / canvas.width)
      minX = Math.min(minX, x)
      maxX = Math.max(maxX, x)
      minY = Math.min(minY, y)
      maxY = Math.max(maxY, y)
    }
  }
  if (maxX < 0) throw new Error('Nothing was found in the photo')
  context.putImageData(image, 0, 0)

  const pad = Math.round(Math.max(canvas.width, canvas.height) * MARGIN)
  const x0 = Math.max(0, minX - pad)
  const y0 = Math.max(0, minY - pad)
  const trimmed = document.createElement('canvas')
  trimmed.width = Math.min(canvas.width, maxX + pad) - x0
  trimmed.height = Math.min(canvas.height, maxY + pad) - y0
  const out = context2d(trimmed)
  if (background !== undefined) {
    out.fillStyle = background
    out.fillRect(0, 0, trimmed.width, trimmed.height)
  }
  out.drawImage(canvas, x0, y0, trimmed.width, trimmed.height, 0, 0, trimmed.width, trimmed.height)
  return { canvas: trimmed, share: inside / confidence.length }
}
