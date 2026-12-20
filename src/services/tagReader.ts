import { emptyDetails, type ItemColour, type ItemDetails } from '../domain/item'
import { parseTagText } from '../domain/tagText'
import { fileUrl } from './vision'

// Tag reading runs on the phone: Tesseract reads the text (English and Japanese) and ZXing reads the barcode.
// Their files are the app's own (see scripts/copy-vision-assets.mjs) and load only when a tag is read.
const OCR_LANGUAGES = ['eng', 'jpn']
const LSTM_ONLY = 1
const RETAIL_BARCODES = ['ean_13', 'ean_8', 'upc_a', 'upc_e'] as const
const TEXT_SIDE = 2000 // small print reads far better enlarged
const TURNS = [0, 90, 180, 270] as const // tags are often photographed sideways

/** Grey, contrast-stretched and turned: how the text reader sees small print best. */
async function prepare(photo: Blob, turn: (typeof TURNS)[number]): Promise<HTMLCanvasElement> {
  const bitmap = await createImageBitmap(photo, { imageOrientation: 'from-image' })
  const scale = TEXT_SIDE / Math.max(bitmap.width, bitmap.height)
  const [w, h] = [Math.round(bitmap.width * scale), Math.round(bitmap.height * scale)]
  const sideways = turn % 180 !== 0
  const canvas = document.createElement('canvas')
  canvas.width = sideways ? h : w
  canvas.height = sideways ? w : h
  const context = canvas.getContext('2d', { willReadFrequently: true })
  if (!context) throw new Error('Canvas 2D is not available')
  context.translate(canvas.width / 2, canvas.height / 2)
  context.rotate((turn * Math.PI) / 180)
  context.drawImage(bitmap, -w / 2, -h / 2, w, h)
  bitmap.close()

  const image = context.getImageData(0, 0, canvas.width, canvas.height)
  const d = image.data
  let [low, high] = [255, 0]
  for (let i = 0; i < d.length; i += 4) {
    const grey = 0.299 * d[i]! + 0.587 * d[i + 1]! + 0.114 * d[i + 2]!
    d[i] = grey
    low = Math.min(low, grey)
    high = Math.max(high, grey)
  }
  const range = Math.max(1, high - low)
  for (let i = 0; i < d.length; i += 4) {
    const stretched = ((d[i]! - low) / range) * 255
    d[i] = d[i + 1] = d[i + 2] = stretched
  }
  context.putImageData(image, 0, 0)
  return canvas
}

async function readText(photos: Blob[], signal: AbortSignal): Promise<string> {
  const { createWorker } = await import('tesseract.js')
  const worker = await createWorker(OCR_LANGUAGES, LSTM_ONLY, {
    workerPath: fileUrl('ocr/worker.min.js'),
    corePath: fileUrl('ocr/core'),
    langPath: fileUrl('ocr/lang'),
  })
  const stop = () => void worker.terminate()
  signal.addEventListener('abort', stop)
  const texts: string[] = []
  for (const photo of photos) {
    // Read each turn and keep the one the reader is most sure of: that's the upright one.
    let best = { confidence: -1, text: '' }
    for (const turn of TURNS) {
      if (signal.aborted) break
      const { data } = await worker.recognize(await prepare(photo, turn))
      if (data.confidence > best.confidence) best = { confidence: data.confidence, text: data.text }
    }
    texts.push(best.text)
  }
  signal.removeEventListener('abort', stop)
  if (signal.aborted) throw new DOMException('Reading was stopped', 'AbortError')
  await worker.terminate()
  return texts.join('\n')
}

async function readBarcode(photos: Blob[]): Promise<string> {
  const { BarcodeDetector, prepareZXingModule } = await import('barcode-detector/ponyfill')
  prepareZXingModule({
    overrides: { locateFile: (path: string, prefix: string) => (path.endsWith('.wasm') ? fileUrl('ocr/zxing_reader.wasm') : prefix + path) },
  })
  const detector = new BarcodeDetector({ formats: [...RETAIL_BARCODES] })
  for (const photo of photos) {
    const [code] = await detector.detect(photo)
    if (code !== undefined) return code.rawValue
  }
  return ''
}

/** Reads the tag and label photos into item details. Colours come from the item photo, already read on the phone. */
export async function readTags(labelPhotos: Blob[], colours: ItemColour[], signal: AbortSignal): Promise<ItemDetails> {
  if (labelPhotos.length === 0) throw new Error('Add a photo of the tag or care label first')
  const [text, barcode] = await Promise.all([readText(labelPhotos, signal), readBarcode(labelPhotos)])
  const findings = parseTagText(text)
  const productCode = findings.productCode ?? (barcode === '' ? '' : `Barcode ${barcode}`)
  return { ...emptyDetails(), ...findings, productCode, colours: colours.map((c) => ({ ...c })) }
}
