// MediaPipe's runtime and models ship as the app's own files (see scripts/copy-vision-assets.mjs and public/models),
// so the cut-out and pose run on the phone, also offline.
export const fileUrl = (path: string) => new URL(`${import.meta.env.BASE_URL}${path}`, document.baseURI).href

export const VISION_FILES = {
  wasmLoaderPath: fileUrl('mediapipe/vision_wasm_internal.js'),
  wasmBinaryPath: fileUrl('mediapipe/vision_wasm_internal.wasm'),
}
