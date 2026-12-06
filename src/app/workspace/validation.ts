import { checkDate, checkImage, label } from '../ap3/records';
import { connectIdentifier, connectIdentity } from '../data/connect';
import { vehicleFromInput } from '../data/vehicles';
import { categories, documentTypes, fuels, type Workspace } from './model';
import { today } from './rules';

export const maxAttachment = 20 * 1024 * 1024;
export const maxWorkspace = 56 * 1024 * 1024;
export const mimeTypes = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];

function requireThat(value: unknown, message: string): asserts value {
  if (!value) throw new Error(message);
}

function text(value: unknown, max: number) {
  requireThat(typeof value === 'string' && value.length <= max, 'Hay un campo de texto inválido.');
}

function optionalText(value: unknown, max: number) {
  if (value !== undefined) text(value, max);
}

function integer(value: unknown, max: number, minimum = 0) {
  requireThat(typeof value === 'number' && Number.isSafeInteger(value) && value >= minimum && value <= max,
    'Hay un importe, año o kilometraje fuera del rango permitido.');
}

function optionalInteger(value: unknown, max: number, minimum = 0) {
  if (value !== undefined) integer(value, max, minimum);
}

function date(value: string, latest?: string) {
  checkDate(value);
  requireThat(!latest || value <= latest, 'La fecha de un registro histórico no puede ser futura.');
}

function unique<T extends { id: string }>(rows: T[]) {
  const keys = new Set<string>();
  requireThat(Array.isArray(rows) && rows.length <= 10_000, 'Cantidad de registros inválida.');
  for (const row of rows) {
    requireThat(row && typeof row.id === 'string' && row.id.length <= 128 && row.id.trim() && !keys.has(row.id), 'Identificador inválido o duplicado.');
    keys.add(row.id);
  }
  return keys;
}

export function validateWorkspace(data: Workspace, previous?: Workspace): void {
  const latest = today();
  requireThat(data && typeof data.reminders === 'boolean' && typeof data.primary === 'string' && ['system', 'light', 'dark'].includes(data.theme), 'Preferencias locales inválidas.');
  const vehicles = unique(data.vehicles);
  const services = unique(data.services);
  const documents = unique(data.documents);
  const linked = <T extends { id: string; vehicleId: string }>(rows: T[]) => {
    unique(rows);
    for (const row of rows) requireThat(vehicles.has(row.vehicleId), 'Un registro apunta a un vehículo inexistente.');
  };
  linked(data.services); linked(data.photos); linked(data.fuel); linked(data.plans); linked(data.documents);
  unique(data.attachments);
  const photoById = new Map(data.photos.map(row => [row.id, row]));
  requireThat(!data.primary || data.vehicles.some(row => row.id === data.primary && !row.archived), 'El vehículo principal debe estar activo.');
  const chronology = new Map<string, { date: string; km: number }[]>();
  const recordReading = (row: { vehicleId: string; date: string }, km: number) => {
    const list = chronology.get(row.vehicleId) ?? [];
    list.push({ date: row.date, km });
    chronology.set(row.vehicleId, list);
  };
  const connectIds = new Set<string>();
  for (const row of data.vehicles) {
    requireThat(typeof row.name === 'string' && typeof row.km === 'number', 'Ficha de vehículo inválida.');
    vehicleFromInput(row.id, row.name, String(row.km));
    if (row.connectId !== undefined) {
      requireThat(typeof row.connectId === 'string' && connectIdentifier.test(row.connectId), 'Identificador Connect inválido.');
    }
    const connectId = connectIdentity(row);
    if (connectId) {
      requireThat(!connectIds.has(connectId), 'Identificador Connect duplicado.');
      connectIds.add(connectId);
    }
    for (const value of [row.brand, row.model, row.trim, row.engine, row.plate]) optionalText(value, 64);
    optionalText(row.notes, 2000);
    optionalInteger(row.year, new Date().getFullYear() + 1, 1886);
    requireThat(row.archived === undefined || typeof row.archived === 'boolean', 'Archivo del vehículo inválido.');
    requireThat(row.fuel === undefined || fuels.includes(row.fuel), 'Combustible inválido.');
    requireThat(row.photoId === undefined || photoById.get(row.photoId)?.vehicleId === row.id, 'La portada debe pertenecer al vehículo.');
  }
  for (const row of data.services) {
    label(row.title); date(row.date, row.category !== undefined || row.km !== undefined ? latest : undefined);
    if (row.nextDate !== undefined) {
      date(row.nextDate);
      requireThat(row.nextDate >= row.date, 'El próximo servicio no puede ser anterior al actual.');
    }
    requireThat(row.category === undefined || categories.includes(row.category), 'Categoría inválida.');
    optionalInteger(row.km, 9_999_999); optionalInteger(row.nextKm, 9_999_999);
    optionalInteger(row.cents, 999_999_900); optionalText(row.workshop, 120); optionalText(row.notes, 2000);
    requireThat(row.km === undefined || row.nextKm === undefined || row.nextKm >= row.km, 'El próximo kilometraje no puede ser inferior al actual.');
    if (row.km !== undefined) recordReading(row, row.km);
  }
  const refillKeys = new Set<string>();
  for (const row of data.fuel) {
    date(row.date, latest);
    integer(row.km, 9_999_999); integer(row.cents, 999_999_900, 1); integer(row.ml, 9_999_999_000, 1);
    requireThat(fuels.includes(row.fuel) && row.fuel !== 'Eléctrico' && typeof row.full === 'boolean', 'Repostaje inválido.');
    text(row.station, 120);
    const key = JSON.stringify([row.vehicleId, row.km]);
    requireThat(!refillKeys.has(key), 'Ya hay un repostaje en ese kilometraje.');
    refillKeys.add(key);
    recordReading(row, row.km);
  }
  for (const row of data.vehicles) {
    const values = (chronology.get(row.id) ?? []).sort((a, b) => a.date.localeCompare(b.date) || a.km - b.km);
    let previous = -1;
    for (const value of values) {
      requireThat(value.km >= previous && value.km <= row.km, 'El kilometraje no coincide con la secuencia histórica del vehículo.');
      previous = value.km;
    }
  }
  for (const row of data.plans) {
    label(row.title);
    requireThat(categories.includes(row.category) && (row.intervalKm || row.intervalMonths), 'Define al menos un intervalo de mantenimiento.');
    optionalInteger(row.intervalKm, 9_999_999, 1); optionalInteger(row.intervalMonths, 120, 1);
    optionalInteger(row.baseKm, 9_999_999);
    if (row.baseDate !== undefined) date(row.baseDate, latest);
  }
  for (const row of data.documents) {
    label(row.title); date(row.date, latest); text(row.notes, 2000);
    requireThat(documentTypes.includes(row.type), 'Tipo de documento inválido.');
    if (row.expiry !== undefined) {
      date(row.expiry);
      requireThat(row.expiry >= row.date, 'El vencimiento no puede ser anterior a la emisión.');
    }
  }
  let bytes = 0;
  const oldPhotos = previous ? new Map(previous.photos.map(row => [row.id, row])) : undefined;
  for (const row of data.photos) {
    if (oldPhotos?.get(row.id) !== row) { label(row.title); checkImage(row.image); }
    bytes += row.image.length;
  }
  for (const row of data.attachments) {
    text(row.name, 120);
    requireThat(row.owner === 'service' ? services.has(row.parentId) : row.owner === 'document' && documents.has(row.parentId),
      'Un adjunto perdió su registro propietario.');
    requireThat(row.data instanceof Blob && mimeTypes.includes(row.data.type) && row.data.size > 0 && row.data.size <= maxAttachment, 'Adjunto inválido o demasiado grande.');
    bytes += row.data.size;
  }
  requireThat(bytes <= maxWorkspace, 'El espacio reservado para fotografías y adjuntos está lleno.');
}
