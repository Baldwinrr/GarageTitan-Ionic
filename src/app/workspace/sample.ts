import { type Category, type Fuel, type Workspace, emptyWorkspace } from './model';
import { dataUrl } from './platform';
import { exampleDocument } from './pdf';
import { validateWorkspace } from './validation';

type Catalog = {
  vehiculos: [string, string, number][];
  servicios: [string, string, string, string][];
  fotografias: [string, string][];
};

const shops = ['Servicio automotriz Los Prados', 'Centro automotriz Santiago Oeste', 'Taller de frenos del Este', 'Mecánica del Cibao',
  'Centro de Alineación del Sur', 'Taller automotriz Herrera', 'Taller Oriental', 'Centro Motor Cibao', 'Taller Los Tres Ojos', 'Lubricentro Villa Duarte'];
const stations = ['Estación avenida Núñez de Cáceres', 'Estación Jardines Metropolitanos', 'Estación autopista Las Américas',
  'Estación La Vega Norte', 'Estación avenida San Vicente', 'Estación kilómetro 9', 'Estación autopista Duarte',
  'Estación avenida Independencia', 'Estación Los Mina', 'Estación avenida Luperón'];
const tasks: Category[] = ['Aceite y filtros', 'Frenos', 'Neumáticos', 'Neumáticos', 'Aire acondicionado', 'Eléctrico',
  'Eléctrico', 'Refrigeración', 'Suspensión', 'Transmisión'];
const targets = [6.7, 9.8, 8, 11.5, 9.5, 8.8, 9.1, 5.4, 8.2, 7.5];
const intervals = [6, 12, 6, 12, 6, 12, 12, 18, 6, 18];
const motors = ['2.5 híbrido', '2.0 MPI', '1.5 VTEC Turbo', '2.2 TDCi', '2.0 MPI', '2.5 SKYACTIV-G', '2.5 QR25DE', '1.8 híbrido', '2.0 MPI', '2.0 i-VTEC'];

function daysAway(offset: number): string {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  return date.toLocaleDateString('sv-SE');
}

export async function sampleData(): Promise<Workspace> {
  const response = await fetch('assets/vehiculos/registros.json');
  if (!response.ok) throw new Error('No se pudo cargar el catálogo local.');
  const catalog = await response.json() as Catalog;
  const data = emptyWorkspace();
  data.vehicles = catalog.vehiculos.map(([id, name, km], index) => {
    const [brand = '', ...model] = name.split(' ');
    const year = /^\d{4}$/.test(model.at(-1) ?? '') ? Number(model.pop()) : 2018;
    const fuel: Fuel = name.includes('Hybrid') ? 'Híbrido' : id === 'ranger' ? 'Diésel' : 'Gasolina';
    return { id, name, km, brand, model: model.join(' '), year, fuel, engine: motors[index], photoId: 'foto-' + id };
  });
  data.primary = data.vehicles[0]?.id ?? '';
  data.photos = await Promise.all(catalog.fotografias.map(async ([vehicleId, title]) => {
    const file = await fetch(`assets/vehiculos/${vehicleId}.webp`);
    if (!file.ok) throw new Error('Falta una fotografía del catálogo.');
    return { id: 'foto-' + vehicleId, vehicleId, title, image: await dataUrl(await file.blob()) };
  }));
  data.services = catalog.servicios.map(([id, vehicleId, title], index) => {
    const vehicle = data.vehicles.find(row => row.id === vehicleId)!;
    const serviceAge = 4 + index * 3;
    return { id, vehicleId, title, date: daysAway(-serviceAge),
      category: tasks[index] ?? (title.includes('Alineación') ? 'Neumáticos' : 'Aceite y filtros'), km: vehicle.km - 700 - 28 * serviceAge,
      cents: (2450 + index * 310 + (title.includes('neumáticos') ? 9800 : 0)) * 100,
      workshop: shops[index % shops.length], notes: 'Se revisaron niveles y se entregó el vehículo después de la inspección.',
      nextDate: daysAway(index === 0 ? 21 : 95 + index * 4), nextKm: vehicle.km + (index === 0 ? 420 : 2800 + index * 400) };
  });
  data.fuel = data.vehicles.flatMap((vehicle, index) => [0, 1, 2].map(visit => {
    const rate = targets[index] ?? 8;
    const ml = Math.round((visit === 0 ? 31 + index * 1.7 : rate * 4.5 * (visit === 1 ? .28 : .72)) * 1000);
    const price = vehicle.fuel === 'Diésel' ? 61 : 78;
    return {
      id: `${vehicle.id}-carga-${visit}`, vehicleId: vehicle.id, date: daysAway(-22 + visit * 8),
      km: vehicle.km - 700 - 28 * (22 - visit * 8) + visit,
      cents: Math.round(ml * price / 10), ml, full: visit !== 1, station: stations[index] ?? 'Estación regional',
      fuel: vehicle.fuel === 'Diésel' ? 'Diésel' : 'Gasolina',
    };
  }));
  data.plans = data.vehicles.map((vehicle, index) => ({
    id: 'plan-' + vehicle.id, vehicleId: vehicle.id, title: 'Revisión programada de ' + (tasks[index] ?? 'mantenimiento general').toLowerCase(),
    category: tasks[index] ?? 'General', intervalKm: index === 0 ? 1000 : 5000 + index * 500,
    intervalMonths: intervals[index] ?? 12, baseDate: daysAway(-65), baseKm: vehicle.km - 1100,
  }));
  data.documents = data.vehicles.map((vehicle, index) => ({
    id: 'doc-' + vehicle.id, vehicleId: vehicle.id, title: index % 2 ? 'Marbete de circulación' : 'Póliza de seguro',
    type: index % 2 ? 'Marbete' : 'Seguro', date: daysAway(-77 - index * 5), expiry: daysAway(index === 0 ? 12 : 62 + index * 9),
    notes: index % 2 ? 'Constancia de renovación anual.' : 'Cobertura anual de responsabilidad civil.',
  }));
  data.attachments = await Promise.all(data.documents.map(async row => {
    const vehicle = data.vehicles.find(item => item.id === row.vehicleId)!;
    return {
      id: 'ficha-' + row.id,
      parentId: row.id,
      owner: 'document' as const,
      name: 'Ficha de control vehicular.pdf',
      data: await exampleDocument(vehicle, row.title, row.date, row.expiry!),
    };
  }));
  validateWorkspace(data);
  return data;
}
