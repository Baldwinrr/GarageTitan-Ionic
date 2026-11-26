import { runZip, type ZipJob } from './zip-codec';

globalThis.addEventListener('message', (event: MessageEvent<ZipJob>) => {
  try {
    const data = runZip(event.data);
    const parts = data instanceof Uint8Array ? [data] : Object.values(data);
    globalThis.postMessage({ data }, { transfer: [...new Set(parts.map(part => part.buffer as ArrayBuffer))] });
  } catch (error) {
    globalThis.postMessage({ error: (error as Error).message });
  }
});
