import type { Category } from '../workspace/model';

export interface ServiceEntry {
  id: string; vehicleId: string; title: string; date: string;
  category?: Category; km?: number; cents?: number; workshop?: string;
  notes?: string; nextDate?: string; nextKm?: number;
}
export interface GaragePhoto { id: string; vehicleId: string; title: string; image: string }
export interface WorkshopRecords { services: ServiceEntry[]; photos: GaragePhoto[] }

const imageFormat = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/;
export const maxPhotoBytes = 1024 * 1024;

export function label(value: string): string {
  const title = value.trim();
  if (!title || title.length > 80) throw new Error('Introduce un título de 1 a 80 caracteres.');
  return title;
}

export function checkDate(date: string): string {
  const value = new Date(date);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(+value) || value.toISOString().slice(0, 10) !== date)
    throw new Error('Introduce una fecha válida.');
  return date;
}

export function checkImage(image: string): string {
  if (image.length > Math.ceil(maxPhotoBytes / 3) * 4 + 32 || !imageFormat.test(image))
    throw new Error('Elige una imagen PNG, JPEG o WebP de hasta 1 MB.');
  return image;
}

export function parseWorkshop(raw: string | null): WorkshopRecords {
  if (raw === null) return { services: [], photos: [] };
  const value = JSON.parse(raw) as WorkshopRecords;
  if (!Array.isArray(value?.services) || !Array.isArray(value.photos)) throw new Error('Registro ilegible.');
  function validate<T extends ServiceEntry | GaragePhoto>(items: T[], field: (item: T) => void): T[] {
    const ids = new Set<string>();
    return items.map(item => {
      if (!item || typeof item.id !== 'string' || !item.id || ids.has(item.id) ||
          typeof item.vehicleId !== 'string' || !item.vehicleId || typeof item.title !== 'string')
        throw new Error('Registro ilegible.');
      ids.add(item.id);
      label(item.title);
      field(item);
      return item;
    });
  }
  return { services: validate(value.services, row => { checkDate(row.date); }),
    photos: validate(value.photos, row => { checkImage(row.image); }) };
}

export function pinchScale(initialZoom: number, start: number, current: number): number {
  return start > 0 ? Math.max(1, Math.min(4, initialZoom * current / start)) : initialZoom;
}
