// The engine behind the board's scissors, zipped so phones download 3 MB instead of 9.
import { readFile } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';

export const GET = async () => {
  const engine = await readFile('node_modules/@mediapipe/tasks-vision/wasm/vision_wasm_internal.wasm');
  return new Response(gzipSync(engine, { level: 9 }));
};
