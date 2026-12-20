import { InteractiveSegmenter } from '@mediapipe/tasks-vision'
import { cutOut, encode, fileUrl, photoCanvas, VISION_FILES } from './vision'

// The item is photographed in the middle of the frame, so the segmenter is pointed there.
const CENTRE = { keypoint: { x: 0.5, y: 0.5 } }
const MIN_SHARE = 0.08 // less than this and the segmenter found a fold or a print, not the garment
const MAX_SHARE = 0.92 // more than this and it took the bed or table too

/**
 * Lifts the garment off whatever it was photographed on (a bed, a floor) and lays it on white,
 * which is what try-on models are trained on. Runs on the phone with MediaPipe's interactive segmenter.
 */
export async function garmentOnWhite(photoUrl: string): Promise<Blob> {
  const response = await fetch(photoUrl)
  if (!response.ok) throw new Error(`An item photo did not load (${response.status})`)
  const canvas = await photoCanvas(await response.blob())
  const segmenter = await InteractiveSegmenter.createFromOptions(VISION_FILES, {
    baseOptions: { modelAssetPath: fileUrl('models/magic_touch.tflite'), delegate: 'CPU' },
    outputConfidenceMasks: true,
    outputCategoryMask: false,
  })
  const result = segmenter.segment(canvas, CENTRE)
  const mask = result.confidenceMasks?.[0]
  if (mask === undefined) throw new Error('The item could not be found in its photo')
  const { canvas: garment, share } = cutOut(canvas, mask.getAsFloat32Array(), '#ffffff')
  result.close()
  segmenter.close()
  if (share < MIN_SHARE || share > MAX_SHARE) {
    throw new Error('The item could not be told apart from what it lies on. Retake its photo on a plain surface that contrasts with it.')
  }
  return encode(garment, 'image/jpeg')
}
