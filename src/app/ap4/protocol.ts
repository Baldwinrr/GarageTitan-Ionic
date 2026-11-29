export const labPort = 4384;
export const labHeader = 'x-garagetitan-lab';

export type LabRegistration =
  | { kind: 'vehicle'; id: string; name: string; km: number }
  | { kind: 'service'; id: string; vehicleId: string; title: string; date: string };

export type LabReceipt = { kind: LabRegistration['kind']; id: string; receivedAt: string };

const uuid = /^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/i;
const safeText = (value: unknown, limit: number): value is string => typeof value === 'string' &&
  value.length <= limit && value.length > 0 && value.trim() === value && !/[\u0000-\u001f\u007f]/u.test(value);

export function parseRegistration(raw: unknown): LabRegistration {
  if (!raw || typeof raw !== 'object') throw new Error('Registro inválido.');
  const data = raw as Record<string, unknown>;
  if (typeof data['id'] !== 'string' || !uuid.test(data['id'])) throw new Error('Identificador inválido.');
  const id = data['id'];
  if (data['kind'] === 'vehicle' && Object.keys(data).length === 4 && safeText(data['name'], 64) &&
    typeof data['km'] === 'number' && Number.isSafeInteger(data['km']) && data['km'] >= 0 && data['km'] <= 9_999_999) {
    return { kind: 'vehicle', id, name: data['name'], km: data['km'] };
  }
  if (data['kind'] === 'service' && Object.keys(data).length === 5 && safeText(data['title'], 80) &&
    typeof data['vehicleId'] === 'string' && uuid.test(data['vehicleId']) && typeof data['date'] === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(data['date'])) {
    const date = new Date(data['date']);
    if (Number.isFinite(+date) && date.toISOString().slice(0, 10) === data['date']) {
      return { kind: 'service', id, vehicleId: data['vehicleId'], title: data['title'], date: data['date'] };
    }
  }
  throw new Error('Datos de laboratorio inválidos.');
}

export function parseReceipt(raw: unknown, entry: LabRegistration): LabReceipt {
  if (!raw || typeof raw !== 'object') throw new Error('El receptor no confirmó el alta.');
  const { kind, id, receivedAt } = raw as Record<string, unknown>;
  if (kind !== entry.kind || id !== entry.id || typeof receivedAt !== 'string' || !Number.isFinite(Date.parse(receivedAt))) {
    throw new Error('El receptor devolvió una confirmación inválida.');
  }
  return { kind: entry.kind, id: entry.id, receivedAt };
}
