import { dueAt, maintenanceBases, plannedDue, today } from './rules';
import type { Workspace } from './model';

export function upcoming(data: Pick<Workspace, 'vehicles' | 'services' | 'plans' | 'documents'>, now = today()) {
  const active = new Map(data.vehicles.filter(row => !row.archived).map(row => [row.id, row]));
  const bases = maintenanceBases(data.services);
  const planAlerts = data.plans.flatMap(row => {
    const vehicle = active.get(row.vehicleId);
    if (!vehicle) return [];
    return [{ id: row.id, label: row.title, vehicle: vehicle.name, vehicleId: vehicle.id, route: '/planes', ...plannedDue(row, vehicle, bases, now) }];
  });
  const serviceAlerts = [...bases.values()].flatMap(base => {
    const row = base.latest;
    if (!row) return [];
    const vehicle = active.get(row.vehicleId);
    return vehicle ? [{ id: row.id, label: row.title, vehicle: vehicle.name, vehicleId: vehicle.id, route: '/servicios', ...dueAt(row.nextDate, row.nextKm, vehicle.km, now) }] : [];
  });
  const documentAlerts = data.documents.flatMap(row => {
    const vehicle = active.get(row.vehicleId);
    return vehicle ? [{ id: row.id, label: row.title, vehicle: vehicle.name, vehicleId: vehicle.id, route: '/documentos', ...dueAt(row.expiry, undefined, 0, now) }] : [];
  });
  return [...planAlerts, ...serviceAlerts, ...documentAlerts]
    .filter(row => row.date || row.km !== undefined)
    .sort((a, b) => Number(b.status === 'Vencido') - Number(a.status === 'Vencido') ||
      Math.min(a.days / 30, a.remaining / 500) - Math.min(b.days / 30, b.remaining / 500));
}
