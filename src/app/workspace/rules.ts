import type { ServiceEntry } from '../ap3/records.ts';
import type { Vehicle } from '../data/vehicles.ts';
import type { FuelEntry, Plan } from './model.ts';

export const today = () => new Date().toLocaleDateString('sv-SE');
const currency = new Intl.NumberFormat('es-DO', { style: 'currency', currency: 'DOP' });
export const money = (cents: number) => currency.format(cents / 100);

export function fixed(value: string, places: number, caption: string, minimum = 0): number {
  const raw = value.trim().replace(',', '.');
  const [whole, decimals = ''] = raw.split('.');
  const divisor = 10 ** places;
  const amount = Number(whole) * divisor + Number(decimals.padEnd(places, '0'));
  if (!/^\d+(\.\d+)?$/.test(raw) || decimals.length > places || !Number.isSafeInteger(amount) ||
      amount < minimum || amount > 9_999_999 * divisor) throw new Error(`${caption}: introduce un importe o cantidad válida.`);
  return amount;
}

export function reading(value: string, caption: string): number | undefined {
  return value.trim() ? fixed(value, 0, caption) : undefined;
}

export function addMonths(date: string, months: number): string {
  const day = +date.slice(8);
  const start = new Date(date + 'T00:00:00Z');
  start.setUTCDate(1);
  start.setUTCMonth(start.getUTCMonth() + months);
  const last = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + 1, 0)).getUTCDate();
  start.setUTCDate(Math.min(day, last));
  return start.toISOString().slice(0, 10);
}

type MaintenanceBase = { date?: string; km?: number; latest?: ServiceEntry };

function categoryKey(vehicle: string, category: string) {
  return JSON.stringify([vehicle, category]);
}

export function maintenanceBases(services: readonly ServiceEntry[]): Map<string, MaintenanceBase> {
  const bases = new Map<string, MaintenanceBase>();
  for (const row of services) {
    const key = categoryKey(row.vehicleId, row.category ?? 'General');
    const base = bases.get(key) ?? {};
    if (!base.date || row.date > base.date) base.date = row.date;
    if (row.km !== undefined && (base.km === undefined || row.km > base.km)) base.km = row.km;
    const latest = base.latest;
    if (!latest || row.date > latest.date || (row.date === latest.date && (row.km ?? -1) > (latest.km ?? -1))) base.latest = row;
    bases.set(key, base);
  }
  return bases;
}

export function due(plan: Plan, vehicle: Vehicle, services: readonly ServiceEntry[], now = today()) {
  return plannedDue(plan, vehicle, maintenanceBases(services), now);
}

export function plannedDue(plan: Plan, vehicle: Vehicle, bases: ReadonlyMap<string, MaintenanceBase>, now = today()) {
  const latest = bases.get(categoryKey(vehicle.id, plan.category));
  const baseDate = (plan.baseDate ?? '') > (latest?.date ?? '') ? plan.baseDate : latest?.date;
  const baseKm = Math.max(plan.baseKm ?? -1, latest?.km ?? -1);
  return dueAt(plan.intervalMonths && baseDate ? addMonths(baseDate, plan.intervalMonths) : undefined,
    plan.intervalKm && baseKm >= 0 ? baseKm + plan.intervalKm : undefined, vehicle.km, now);
}

export function dueAt(date: string | undefined, km: number | undefined, current: number, now = today()) {
  const days = date ? Math.round((Date.parse(date) - Date.parse(now)) / 86_400_000) : Infinity;
  const remaining = km === undefined ? Infinity : km - current;
  let status = 'Al día';
  if (days === Infinity && remaining === Infinity) status = 'Sin base de cálculo';
  else if (days <= 0 || remaining <= 0) status = 'Vencido';
  else if (days <= 30 || remaining <= 500) status = 'Próximo';
  return { date, km, status, days, remaining };
}

export function consumption(items: readonly FuelEntry[]) {
  const rows = [...items].sort((a, b) => a.km - b.km);
  if (new Set(rows.map(row => row.vehicleId)).size !== 1 || new Set(rows.map(row => row.fuel)).size !== 1) return null;
  let start: number | undefined;
  let distance = 0, pending = 0, volume = 0, intervals = 0;
  for (const row of rows) {
    if (start !== undefined) pending += row.ml;
    if (!row.full) continue;
    if (start !== undefined && row.km > start) {
      distance += row.km - start;
      volume += pending;
      intervals++;
    }
    start = row.km;
    pending = 0;
  }
  return distance > 0 && volume > 0 ? { distance, liters: volume / 1000, rate: volume / (10 * distance), intervals } : null;
}

export function totals(services: readonly ServiceEntry[], fuel: readonly FuelEntry[], vehicle = '', period = '') {
  const included = (row: { vehicleId: string; date: string }) =>
    (!vehicle || row.vehicleId === vehicle) && (!period || row.date.startsWith(period));
  const workshop = services.filter(included).reduce((sum, row) => sum + (row.cents ?? 0), 0);
  const refueling = fuel.filter(included).reduce((sum, row) => sum + row.cents, 0);
  return { workshop, refueling, total: workshop + refueling };
}

export function expenseSummary(services: readonly ServiceEntry[], fuel: readonly FuelEntry[], vehicle: string, year: string) {
  const forVehicle = (row: { vehicleId: string; date: string }) => (!vehicle || row.vehicleId === vehicle) && row.date.startsWith(year);
  const items = [
    ...services.filter(forVehicle).map(row => ({ ...row, group: row.category ?? 'General', value: row.cents ?? 0 })),
    ...fuel.filter(forVehicle).map(row => ({ ...row, group: 'Combustible', value: row.cents })),
  ];
  const monthTotals = Array<number>(12).fill(0);
  const groups = new Map<string, number>();
  for (const item of items) {
    const index = Number(item.date.slice(5, 7)) - 1;
    monthTotals[index] = (monthTotals[index] ?? 0) + item.value;
    if (item.value > 0) groups.set(item.group, (groups.get(item.group) ?? 0) + item.value);
  }
  return { monthTotals, groups: [...groups].sort((a, b) => b[1] - a[1]) };
}

export function costPerDistance(services: readonly ServiceEntry[], fuel: readonly FuelEntry[], vehicle: string, period: string) {
  const inRange = (row: { vehicleId: string; date: string }) => row.vehicleId === vehicle && row.date.startsWith(period);
  const items = [...services.filter(inRange), ...fuel.filter(inRange)];
  const readings = items.filter((row): row is typeof row & { km: number } => row.km !== undefined)
    .sort((a, b) => a.km - b.km || a.date.localeCompare(b.date));
  const start = readings[0], end = readings.at(-1);
  if (!start || !end || start.km === end.km || start.date >= end.date) return null;
  const km = end.km - start.km;
  const cents = items.filter(row => row.date > start.date && row.date <= end.date).reduce((sum, row) => sum + (row.cents ?? 0), 0);
  return { km, centsPerKm: cents / km, from: start.date, until: end.date };
}

export function recordsByVehicle<T extends { vehicleId: string; date: string }>(rows: readonly T[], period = ''): Map<string, T[]> {
  const groups = new Map<string, T[]>();
  for (const row of rows) {
    if (!row.date.startsWith(period)) continue;
    const group = groups.get(row.vehicleId);
    if (group) group.push(row);
    else groups.set(row.vehicleId, [row]);
  }
  return groups;
}
