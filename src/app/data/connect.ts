import { vehicleFromInput, type Vehicle } from './vehicles.ts';

export interface SharedVehicle {
  readonly id: string;
  readonly name: string;
  readonly km: number;
}

const transferId = /^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/;

export function importCandidate(ficha: SharedVehicle, records: readonly Vehicle[]): Vehicle | null {
  if (!transferId.test(ficha.id) || typeof ficha.name !== 'string' || typeof ficha.km !== 'number' ||
      !Number.isInteger(ficha.km) || /\p{Cc}/u.test(ficha.name)) {
    throw new Error('La ficha recibida no es válida.');
  }
  const copy = vehicleFromInput(`connect-${ficha.id}`, ficha.name, String(ficha.km));
  const sameLabel = (name: string) => name.normalize('NFKC').trim().toLocaleLowerCase('es');
  const duplicate = records.some(row => row.id === copy.id ||
    (row.km === copy.km && sameLabel(row.name) === sameLabel(copy.name)));
  return duplicate ? null : copy;
}
