import { strFromU8, strToU8, unzipSync, zipSync, type Zippable } from 'fflate';
import { verifyFile } from './attachments';
import { dataUrl } from './platform';
import type { Attachment, ThemeMode, Workspace } from './model';
import { maxAttachment, validateWorkspace } from './validation';

type FileMeta = { path: string; mime: string; size: number; sha256: string };
type Payload = Omit<Workspace, 'attachments' | 'photos'> & {
  attachments: Omit<Attachment, 'data'>[];
  photos: Omit<Workspace['photos'][number], 'image'>[];
};

const zipType = 'application/zip';
const identifier = 'GarageTitan-Ionic';
const version = 1;
export const archiveLimit = 57 * 1024 * 1024;
const jsonLimit = 8 * 1024 * 1024;
const manifestLimit = 512 * 1024;

const digest = async (bytes: Uint8Array<ArrayBuffer>) => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)),
  n => n.toString(16).padStart(2, '0')).join('');
const json = (data: unknown) => new Blob([JSON.stringify(data)], { type: 'application/json' });

export async function backup(data: Workspace): Promise<Blob> {
  validateWorkspace(data);
  if (data.photos.length + data.attachments.length > 1000) throw new Error('El respaldo admite hasta mil fotografías y adjuntos.');
  const { photos, attachments, ...rest } = data;
  const payload: Payload = { ...rest, photos: photos.map(({ id, vehicleId, title }) => ({ id, vehicleId, title })),
    attachments: attachments.map(({ id, parentId, owner, name }) => ({ id, parentId, owner, name })) };
  const records = json(payload);
  if (records.size > jsonLimit) throw new Error('Los registros superan el tamaño admitido para un respaldo.');
  const files: { path: string; data: Blob }[] = [{ path: 'data.json', data: records }];
  for (const [index, row] of photos.entries()) {
    const blob = await (await fetch(row.image)).blob();
    await verifyFile(blob);
    files.push({ path: `photos/${index}`, data: blob });
  }
  for (const [index, row] of attachments.entries()) files.push({ path: `attachments/${index}`, data: row.data });
  if (files.reduce((sum, file) => sum + file.data.size, 0) > archiveLimit) throw new Error('El contenido del respaldo supera el límite de 57 MB.');

  const entries: FileMeta[] = [];
  const archive: Zippable = {};
  for (const file of files) {
    const bytes = new Uint8Array(await file.data.arrayBuffer());
    entries.push({ path: file.path, mime: file.data.type, size: bytes.length, sha256: await digest(bytes) });
    archive[file.path] = [bytes, { level: file.path.endsWith('.json') ? 6 : 0 }];
  }
  archive['manifest.json'] = strToU8(JSON.stringify({ format: identifier, version, entries }));
  const bytes = new Uint8Array(zipSync(archive));
  if (bytes.length > archiveLimit) throw new Error('El ZIP supera el límite de 57 MB.');
  return new Blob([bytes], { type: zipType });
}

export async function restore(file: Blob): Promise<{ data: Workspace; theme: ThemeMode }> {
  if (!file.size || file.size > archiveLimit) throw new Error('Selecciona un respaldo ZIP de hasta 57 MB.');
  const known = /^(manifest\.json|data\.json|photos\/\d{1,3}|attachments\/\d{1,3})$/;
  const declared = new Map<string, number>();
  let expanded = 0;
  let unpacked: Record<string, Uint8Array>;
  try {
    unpacked = unzipSync(new Uint8Array(await file.arrayBuffer()), {
      filter(entry) {
        const size = entry.originalSize;
        const limit = entry.name === 'manifest.json' ? manifestLimit : entry.name === 'data.json' ? jsonLimit : maxAttachment;
        expanded += size;
        if (!known.test(entry.name) || declared.has(entry.name) || size < 1 || size > limit ||
            expanded > archiveLimit + manifestLimit || declared.size >= 1002 ||
            (entry.compression === 0 && size !== entry.size) || (entry.compression !== 0 && entry.compression !== 8)) {
          throw new Error('El ZIP contiene entradas inválidas o demasiado grandes.');
        }
        declared.set(entry.name, size);
        return true;
      },
    });
  } catch (error) {
    throw new Error('No se pudo abrir el ZIP. ' + (error as Error).message);
  }
  for (const [name, size] of declared) {
    if (unpacked[name]?.byteLength !== size) throw new Error('El tamaño del archivo descomprimido no coincide.');
  }
  const index = unpacked['manifest.json'];
  if (!index) throw new Error('El ZIP no contiene un manifiesto de GarageTitan Ionic.');
  const manifest = JSON.parse(strFromU8(index)) as { format: string; version: number; entries: FileMeta[] };
  if (manifest?.format !== identifier || manifest.version !== version || !Array.isArray(manifest.entries) ||
      manifest.entries.length !== declared.size - 1) throw new Error('Formato o versión de respaldo incompatible.');
  const metadata = new Map<string, FileMeta>();
  for (const entry of manifest.entries) {
    if (!entry || entry.path === 'manifest.json' || metadata.has(entry.path) ||
        entry.size !== declared.get(entry.path) || !/^[0-9a-f]{64}$/.test(entry.sha256) ||
        typeof entry.mime !== 'string') throw new Error('La lista de integridad no coincide con el ZIP.');
    metadata.set(entry.path, entry);
  }

  const checked = async (path: string) => {
    const meta = metadata.get(path);
    const source = unpacked[path];
    if (!meta || !source) throw new Error('Un archivo quedó fuera del manifiesto.');
    const bytes = new Uint8Array(source);
    if (await digest(bytes) !== meta.sha256) throw new Error('El respaldo está dañado. La huella SHA-256 no coincide.');
    return new Blob([bytes], { type: meta.mime });
  };
  const payload = JSON.parse(await (await checked('data.json')).text()) as Payload;
  const { photos, attachments, theme, ...rest } = payload;
  if (!['system', 'light', 'dark'].includes(theme) || !Array.isArray(photos) || !Array.isArray(attachments) ||
      photos.length + attachments.length + 1 !== metadata.size) throw new Error('Los registros no coinciden con los archivos del ZIP.');
  const data: Workspace = { ...rest, theme, photos: [], attachments: [] };
  for (const [index, row] of photos.entries()) {
    const blob = await checked(`photos/${index}`);
    if (blob.type === 'application/pdf' || blob.size > 1024 * 1024) throw new Error('Formato de fotografía inválido.');
    await verifyFile(blob);
    data.photos.push({ ...row, image: await dataUrl(blob) });
  }
  for (const [index, row] of attachments.entries()) {
    const blob = await checked(`attachments/${index}`);
    await verifyFile(blob);
    data.attachments.push({ ...row, data: blob });
  }
  validateWorkspace(data);
  return { data, theme };
}
