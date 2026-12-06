import type { Fuel } from '../workspace/model';

export interface Vehicle {
  readonly id: string;
  readonly connectId?: string;
  readonly name: string;
  readonly km: number;
  readonly brand?: string;
  readonly model?: string;
  readonly year?: number;
  readonly trim?: string;
  readonly engine?: string;
  readonly fuel?: Fuel;
  readonly plate?: string;
  readonly notes?: string;
  readonly archived?: boolean;
  readonly photoId?: string;
}

export function vehicleFromInput(id: string, name: string, km: string): Vehicle {
  const label = name.trim();
  const odometer = Number(km);
  if (!label || label.length > 64) throw new Error('Introduce un nombre de 1 a 64 caracteres.');
  if (!/^\d+$/.test(km) || !Number.isSafeInteger(odometer) || odometer > 9_999_999) {
    throw new Error('Introduce un kilometraje entero entre 0 y 9.999.999.');
  }
  return { id, name: label, km: odometer };
}

export function parseVehicles(raw: string | null): Vehicle[] {
  if (raw === null) return [];
  const value: unknown = JSON.parse(raw);
  if (!Array.isArray(value)) throw new Error('Formato de garaje desconocido.');
  const ids = new Set<string>();
  return value.map((row: unknown) => {
    if (!row || typeof row !== 'object' || !('id' in row) || !('name' in row) || !('km' in row) ||
      typeof row.id !== 'string' || !row.id || ids.has(row.id) ||
      typeof row.name !== 'string' || typeof row.km !== 'number') throw new Error('Registro local inválido.');
    ids.add(row.id);
    return vehicleFromInput(row.id, row.name, String(row.km));
  });
}
