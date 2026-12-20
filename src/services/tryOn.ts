import { Client, handle_file } from '@gradio/client'
import type { TryOnStep } from '../domain/tryOnPlan'
import { garmentOnWhite } from './garment'

// Leffa (CVPR 2025, MIT licence) on Hugging Face: a public Space that runs on shared free GPUs.
// The person photo and item photos are sent to it; nothing is stored by this app outside the phone.
const SPACE = 'franciszzj/Leffa'
const ENDPOINT = '/leffa_predict_vt'
const STEPS = 30
const GUIDANCE = 2.5
const SEED = 42

type HfToken = `hf_${string}`

// Hugging Face access tokens are "hf_" followed by 34 letters and digits; allow a little room either way.
const TOKEN_PATTERN = /^hf_[A-Za-z0-9]{30,40}$/

export function isHfToken(token: string): token is HfToken {
  return TOKEN_PATTERN.test(token)
}

function asToken(token: string): HfToken | undefined {
  if (token === '') return undefined
  if (!isHfToken(token)) throw new Error('The saved Hugging Face token is not a valid token')
  return token
}

/** The try-on model wants a person on a plain light background, so the transparent cut-out is laid on white. */
async function onWhite(photoUrl: string): Promise<Blob> {
  const bitmap = await createImageBitmap(await (await fetch(photoUrl)).blob())
  const canvas = document.createElement('canvas')
  canvas.width = bitmap.width
  canvas.height = bitmap.height
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Canvas 2D is not available')
  context.fillStyle = '#ffffff'
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.drawImage(bitmap, 0, 0)
  bitmap.close()
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not prepare your photo'))), 'image/jpeg', 0.92),
  )
}

function outputUrl(data: unknown): string {
  const first = Array.isArray(data) ? (data[0] as { url?: unknown } | undefined) : undefined
  if (typeof first?.url !== 'string') throw new Error('The try-on model sent back no picture')
  return first.url
}

/**
 * Dresses the person in each step's item, one after another: the picture from one step is the person
 * for the next. Takes about half a minute to two minutes, depending on how busy the shared GPUs are.
 */
export async function tryOn(avatarUrl: string, steps: readonly TryOnStep[], token: string, onStep: (index: number) => void): Promise<Blob> {
  if (steps.length === 0) throw new Error('This outfit has nothing the model can put on you')
  const hfToken = asToken(token)
  // Every garment is lifted off its background before anything is sent, so a bad photo fails here, for free.
  const garments = await Promise.all(
    steps.map((step) => {
      const url = step.item.source.photoUrl
      if (url === null) throw new Error(`${step.item.details.name || 'An item'} has no photo to try on`)
      return garmentOnWhite(url)
    }),
  )
  const client = await Client.connect(SPACE, hfToken === undefined ? {} : { token: hfToken })
  let person = await onWhite(avatarUrl)
  for (const [index, step] of steps.entries()) {
    onStep(index)
    const result = await client.predict(ENDPOINT, {
      src_image_path: handle_file(person),
      ref_image_path: handle_file(garments[index]!),
      ref_acceleration: true,
      step: STEPS,
      scale: GUIDANCE,
      seed: SEED,
      vt_model_type: step.model,
      vt_garment_type: step.garment,
      vt_repaint: false,
    })
    const response = await fetch(outputUrl(result.data), hfToken === undefined ? {} : { headers: { Authorization: `Bearer ${hfToken}` } })
    if (!response.ok) throw new Error(`The try-on picture did not download (${response.status})`)
    person = await response.blob()
  }
  return person
}
