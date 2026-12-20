import { ImageSegmenter } from '@mediapipe/tasks-vision'
import { cutOut, encode, fileUrl, photoCanvas, VISION_FILES } from './vision'

/** Cuts the person out of a full-body photo, on the phone, and returns a trimmed transparent PNG. */
export async function cutOutPerson(photo: Blob): Promise<Blob> {
  const canvas = await photoCanvas(photo)
  const segmenter = await ImageSegmenter.createFromOptions(VISION_FILES, {
    baseOptions: { modelAssetPath: fileUrl('models/selfie_segmenter.tflite'), delegate: 'CPU' },
    runningMode: 'IMAGE',
    outputConfidenceMasks: true,
    outputCategoryMask: false,
  })
  const result = segmenter.segment(canvas)
  const mask = result.confidenceMasks?.[0]
  if (mask === undefined) throw new Error('No person found in the photo')
  const { canvas: person } = cutOut(canvas, mask.getAsFloat32Array())
  result.close()
  segmenter.close()
  return encode(person, 'image/png')
}
