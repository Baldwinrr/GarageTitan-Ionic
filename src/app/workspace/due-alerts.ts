import { due, dueAt } from './rules';
import type { Workspace } from './model';

export function upcoming(data: Workspace) {
  const active = new Map(data.vehicles.filter(row => !row.archived).map(row => [row.id, row]));
  const planAlerts = data.plans.flatMap(row => {
    const vehicle = active.get(row.vehicleId);
    if (!vehicle) return [];
    return [{ id: row.id, label: row.title, vehicle: vehicle.name, route: '/planes', ...due(row, vehicle, data.services) }];
  });
  const newest = new Map<string, Workspace['services'][number]>();
  for (const row of [...data.services].sort((a, b) => b.date.localeCompare(a.date) || (b.km ?? 0) - (a.km ?? 0))) {
    if (!active.has(row.vehicleId)) continue;
    const key = JSON.stringify([row.vehicleId, row.category ?? 'General']);
    if (!newest.has(key)) newest.set(key, row);
  }
  const serviceAlerts = [...newest.values()].flatMap(row => {
    const vehicle = active.get(row.vehicleId);
    return vehicle ? [{ id: row.id, label: row.title, vehicle: vehicle.name, route: '/servicios', ...dueAt(row.nextDate, row.nextKm, vehicle.km) }] : [];
  });
  const documentAlerts = data.documents.flatMap(row => {
    const vehicle = active.get(row.vehicleId);
    return vehicle ? [{ id: row.id, label: row.title, vehicle: vehicle.name, route: '/documentos', ...dueAt(row.expiry, undefined, 0) }] : [];
  });
  return [...planAlerts, ...serviceAlerts, ...documentAlerts]
    .filter(row => row.date || row.km !== undefined)
    .sort((a, b) => Number(b.status === 'Vencido') - Number(a.status === 'Vencido') || a.days - b.days);
}
