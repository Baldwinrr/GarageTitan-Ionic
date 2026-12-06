import { vehicleFromInput, type Vehicle } from './vehicles.ts';

export interface SharedVehicle {
  readonly id: string;
  readonly name: string;
  readonly km: number;
}

export const connectIdentifier = /^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/;

export function connectIdentity(vehicle: Vehicle): string | undefined {
  // Imported copies keep their origin identity when they are shared again.
  const id = vehicle.id.replace(/^connect-/, '');
  return vehicle.connectId ?? (connectIdentifier.test(id) ? id : undefined);
}

export function importCandidate(ficha: SharedVehicle, records: readonly Vehicle[]): Vehicle | null {
  if (!connectIdentifier.test(ficha.id) || typeof ficha.name !== 'string' || typeof ficha.km !== 'number' ||
      ficha.name !== ficha.name.trim() || !Number.isInteger(ficha.km) || /\p{Cc}/u.test(ficha.name)) {
    throw new Error('La ficha recibida no es válida.');
  }
  const copy = vehicleFromInput(`connect-${ficha.id}`, ficha.name, String(ficha.km));
  const duplicate = records.some(row => connectIdentity(row) === ficha.id);
  return duplicate ? null : copy;
}
