import { checkImageHeader } from './media';
import { Capacitor, registerPlugin, type PluginListenerHandle } from '@capacitor/core';

interface FileHandle { token: string; size: number; mime: string }
interface GaragePlatform {
  createTransfer(): Promise<{ token: string }>;
  writePart(options: { token: string; content: string }): Promise<void>;
  readPart(options: { token: string; offset: number }): Promise<{ content: string }>;
  deleteTransfer(options: { token: string }): Promise<void>;
  saveFile(options: { token: string; name: string; mime: string }): Promise<{ saved?: boolean }>;
  openFile(options: { mime: string; mimeTypes?: string[]; limit: number }): Promise<FileHandle | { cancelled: true }>;
  takePhoto(): Promise<FileHandle | { cancelled: true }>;
  viewFile(options: { token: string; name: string; mime: string }): Promise<void>;
  notificationSettings(): Promise<void>;
  shareFile(options: { token: string; name: string; mime: string }): Promise<void>;
  recognize(options: { locale: string; offline: boolean }): Promise<{ text?: string }>;
  cancelDictation(): Promise<void>;
  sensors(): Promise<{ accelerometer: boolean }>;
  startMotion(): Promise<void>;
  stopMotion(): Promise<void>;
  haptic(): Promise<void>;
  addListener(name: 'acceleration', callback: (event: { x: number; y: number; z: number }) => void): Promise<PluginListenerHandle>;
  enableReminders(): Promise<{ granted: boolean }>;
  setReminders(options: { enabled: boolean; alerts: { label: string; date: string; soonByKm: boolean }[] }): Promise<{ visible: boolean }>;
}

export const platform = registerPlugin<GaragePlatform>('GaragePlatform');
export const isAndroid = Capacitor.getPlatform() === 'android';
const chunk = 192 * 1024;

export async function exportFile(data: Blob, name: string, mode: 'save' | 'share' | 'view' = 'save'): Promise<boolean> {
  if (!isAndroid) {
    const url = URL.createObjectURL(data);
    const link = document.createElement('a');
    link.href = url;
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 30_000);
    return true;
  }
  const { token } = await platform.createTransfer();
  let shared = false;
  try {
    for (let offset = 0; offset < data.size; offset += chunk) {
      const bytes = new Uint8Array(await data.slice(offset, offset + chunk).arrayBuffer());
      let binary = '';
      for (let index = 0; index < bytes.length; index += 8192) binary += String.fromCharCode(...bytes.subarray(index, index + 8192));
      const content = btoa(binary);
      await platform.writePart({ token, content });
    }
    const options = { token, name, mime: data.type };
    if (mode !== 'save') {
      await (mode === 'view' ? platform.viewFile(options) : platform.shareFile(options));
      shared = true;
      return true;
    }
    return Boolean((await platform.saveFile(options)).saved);
  } finally {
    if (!shared) await platform.deleteTransfer({ token }).catch(() => {});
  }
}

export async function transferFile(pending: Promise<FileHandle | { cancelled: true }>): Promise<Blob | undefined> {
  const handle = await pending;
  if ('cancelled' in handle) return undefined;
  try {
    const parts: Uint8Array<ArrayBuffer>[] = [];
    for (let offset = 0; offset < handle.size; offset += chunk) {
      const { content } = await platform.readPart({ token: handle.token, offset });
      const bytes = Uint8Array.from(atob(content), char => char.charCodeAt(0));
      if (bytes.length !== Math.min(chunk, handle.size - offset)) throw new Error('El archivo quedó incompleto.');
      parts.push(bytes);
    }
    return new Blob(parts, { type: handle.mime });
  } finally { await platform.deleteTransfer({ token: handle.token }).catch(() => {}); }
}

export function dataUrl(data: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('No se pudo leer el archivo.'));
    reader.onabort = () => reject(new Error('La lectura se canceló.'));
    reader.readAsDataURL(data);
  });
}

export async function photoFromBlob(data: Blob, limit: number): Promise<string> {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(data.type)) throw new Error('Elige una imagen PNG, JPEG o WebP.');
  await checkImageHeader(data);
  const bitmap = await createImageBitmap(data).catch(() => { throw new Error('La imagen no se puede abrir.'); });
  try {
    if (data.size <= limit) return dataUrl(data);
    const scale = Math.min(1, 1400 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext('2d');
    if (!context) throw new Error('No se pudo preparar la fotografía.');
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const image = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/webp', 0.78));
    if (!image || image.size > limit) throw new Error('La imagen sigue siendo demasiado grande. Selecciona una de menor resolución.');
    return dataUrl(image);
  } finally { bitmap.close(); }
}
