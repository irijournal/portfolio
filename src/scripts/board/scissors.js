// Finds the thing under a finger in a photo. The whole model runs on this device: the photo is never sent anywhere.
// Keep @mediapipe/tasks-vision at 0.10.21. Later versions report usage to Google.
import { InteractiveSegmenter } from '@mediapipe/tasks-vision';
import loader from '../../../node_modules/@mediapipe/tasks-vision/wasm/vision_wasm_internal.js?url';
import modelFile from '../../assets/magic_touch.tflite?url';
import { maskFromModel } from './cut.js';

const engineFile = `${import.meta.env.BASE_URL.replace(/\/$/, '')}/scissors.bin`;
const TOTAL = 9_140_000; // bytes of both files together

async function download(url, onBytes, signal) {
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error(`${response.status} ${url}`);
  const reader = response.body.getReader();
  const chunks = [];
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return new Blob(chunks);
    chunks.push(value);
    onBytes(value.length);
  }
}

// Calls back with 0 to 1 while it downloads. The browser keeps the files for next time.
export async function getScissors(onProgress) {
  let bytes = 0;
  const count = (more) => onProgress(Math.min(1, (bytes += more) / TOTAL));
  const both = new AbortController(); // if one file fails, stop the other
  const [packed, model] = await Promise.all([engineFile, modelFile].map((url) => download(url, count, both.signal))).catch((error) => {
    both.abort();
    throw error;
  });

  const engine = await new Response(packed.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const engineUrl = URL.createObjectURL(new Blob([engine], { type: 'application/wasm' }));
  const segmenter = await InteractiveSegmenter.createFromOptions(
    { wasmLoaderPath: loader, wasmBinaryPath: engineUrl },
    {
      baseOptions: { modelAssetBuffer: new Uint8Array(await model.arrayBuffer()), delegate: 'CPU' },
      outputConfidenceMasks: true,
      outputCategoryMask: false,
    },
  );
  URL.revokeObjectURL(engineUrl);

  // point runs from 0 to 1 across the photo
  return (photo, point) => {
    const result = segmenter.segment(photo, { keypoint: point });
    const [mask] = result.confidenceMasks;
    const found = maskFromModel(mask.getAsFloat32Array(), mask.width, mask.height, point);
    result.close();
    return found;
  };
}
