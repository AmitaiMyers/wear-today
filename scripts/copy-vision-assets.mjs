// Serves the on-device vision and text-reading runtimes from the app's own origin,
// so scanning, the cut-out and tag reading need no other host and keep working offline.
import { copyFileSync, mkdirSync, readdirSync } from 'node:fs'

function copy(fromDir, files, toDir) {
  mkdirSync(toDir, { recursive: true })
  for (const file of files) copyFileSync(`${fromDir}/${file}`, `${toDir}/${file}`)
}

copy('node_modules/@mediapipe/tasks-vision/wasm', ['vision_wasm_internal.js', 'vision_wasm_internal.wasm'], 'public/mediapipe')

// Tesseract: the worker, the LSTM-only cores it picks from by the phone's CPU, and English + Japanese data.
copy('node_modules/tesseract.js/dist', ['worker.min.js'], 'public/ocr')
const cores = readdirSync('node_modules/tesseract.js-core').filter((f) => f.endsWith('lstm.wasm.js'))
copy('node_modules/tesseract.js-core', cores, 'public/ocr/core')
for (const lang of ['eng', 'jpn']) {
  copy(`node_modules/@tesseract.js-data/${lang}/4.0.0_best_int`, [`${lang}.traineddata.gz`], 'public/ocr/lang')
}

// ZXing's barcode reader.
copy('node_modules/zxing-wasm/dist/reader', ['zxing_reader.wasm'], 'public/ocr')
console.log('Copied MediaPipe, Tesseract and ZXing runtimes into public/')
