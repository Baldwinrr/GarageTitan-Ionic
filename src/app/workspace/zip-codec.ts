import { unzipSync, zipSync, type Zippable } from 'fflate';

export const archiveLimit = 57 * 1024 * 1024;
export const jsonLimit = 8 * 1024 * 1024;
const manifestLimit = 512 * 1024;
const mediaLimit = 20 * 1024 * 1024;
const expectedPath = /^(manifest\.json|data\.json|photos\/\d{1,3}|attachments\/\d{1,3})$/;

export type ZipJob = { pack: Zippable } | { unpack: Uint8Array<ArrayBuffer> };

export function runZip(job: ZipJob): Uint8Array | Record<string, Uint8Array> {
  if ('pack' in job) return zipSync(job.pack);
  const declared = new Map<string, number>();
  let expanded = 0;
  const files = unzipSync(job.unpack, {
    filter(entry) {
      const size = entry.originalSize;
      const limit = entry.name === 'manifest.json' ? manifestLimit : entry.name === 'data.json' ? jsonLimit : mediaLimit;
      expanded += size;
      if (!expectedPath.test(entry.name) || declared.has(entry.name) || size < 1 || size > limit ||
          expanded > archiveLimit + manifestLimit || declared.size >= 1002 ||
          (entry.compression === 0 && size !== entry.size) || (entry.compression !== 0 && entry.compression !== 8)) {
        throw new Error('El ZIP contiene entradas inválidas o demasiado grandes.');
      }
      declared.set(entry.name, size);
      return true;
    },
  });
  for (const [name, size] of declared) {
    if (files[name]?.byteLength !== size) throw new Error('El tamaño del archivo descomprimido no coincide.');
  }
  return files;
}
