import assert from 'node:assert/strict';
import test from 'node:test';
import { addMonths, consumption, due, fixed, totals } from '../src/app/workspace/rules.ts';
import type { FuelEntry, Plan } from '../src/app/workspace/model.ts';

test('la conversión de litros y centavos conserva enteros y rechaza precisión o valores inválidos', () => {
  assert.equal(fixed('2450,05', 2, 'Importe'), 245005);
  assert.equal(fixed('12,057', 3, 'Litros'), 12057);
  for (const value of ['', '1e2', '1.999', '1.2.3', '-8', 'Infinity'])
    assert.throws(() => fixed(value, 2, 'Importe'));
});

test('el plan toma el servicio más reciente de la misma categoría y el umbral que vence primero', () => {
  const plan: Plan = { id: 'p', vehicleId: 'v', category: 'Frenos', title: 'Inspección', intervalKm: 1200,
    intervalMonths: 1, baseDate: '2024-01-02', baseKm: 1000 };
  const result = due(plan, { id: 'v', name: 'Corolla', km: 4000 }, [
    { id: 's', vehicleId: 'v', title: 'Pastillas', date: '2024-01-31', km: 3000, category: 'Frenos' },
    { id: 't', vehicleId: 'v', title: 'Aceite', date: '2024-02-09', km: 3900, category: 'Aceite y filtros' },
  ], '2024-02-14');
  assert.equal(result.status, 'Próximo');
  assert.equal(result.date, '2024-02-29');
  assert.equal(result.km, 4200);
  assert.equal(due(plan, { id: 'v', name: 'Corolla', km: 3000 }, [], '2024-02-01').status, 'Vencido');
  assert.equal(addMonths('2026-01-31', 1), '2026-02-28');
});

test('los repostajes parciales cuentan solo dentro de un intervalo cerrado y compatible', () => {
  const fuel = (km: number, ml: number, full: boolean): FuelEntry => ({
    id: String(km), vehicleId: 'v', date: '2026-11-23', km, ml, full, fuel: 'Gasolina', cents: 100000, station: '',
  });
  const entries = [fuel(10, 45000, true), fuel(120, 12000, false), fuel(510, 38000, true), fuel(590, 20000, false)];
  assert.deepEqual(consumption(entries), { distance: 500, liters: 50, rate: 10, intervals: 1 });
  assert.equal(consumption(entries.slice(0, 2)), null);
  assert.equal(consumption([entries[0]!, { ...entries[2]!, fuel: 'Diésel' }]), null);
  assert.equal(consumption([entries[0]!, { ...entries[2]!, vehicleId: 'otro' }]), null);
  assert.deepEqual(totals([
    { id: 's', vehicleId: 'v', title: 'Cambio de aceite', date: '2026-11-24', cents: 245005 },
  ], entries, 'v', '2026-11'), { workshop: 245005, refueling: 400000, total: 645005 });
  assert.equal(totals([], entries, 'v', '2026-09').total, 0);
});

test('una transcripción de Android con símbolo monetario alimenta el borrador junto con el odómetro', async () => {
  const { parseDictation } = await import('../src/app/workspace/voice-parser.ts');
  for (const phrase of [
    'cambio de aceite por $2500 a los 96,000 km',
    'cambio de aceite por 2500 pesos a los 96,000 km',
    'Cambio de aceite por dos mil quinientos pesos a los noventa y seis mil kilómetros',
  ]) {
    assert.deepEqual(parseDictation(phrase), { title: phrase.slice(0,80), cost: '2500', km: '96000', category: 'Aceite y filtros' });
  }
  assert.equal(parseDictation('Revisión por RD$2,500.50 en 96240 km').cost, '2500.50');
  assert.equal(parseDictation('Cambiar frenos sin importe').cost, '');
});

test('el informe de una ficha larga pagina el historial sin desbordar palabras ni glifos', async () => {
  const { historyPdf } = await import('../src/app/workspace/pdf.ts');
  const { PDFDocument } = await import('pdf-lib');
  const vehicle = { id: 'v', name: 'Registro de vehículo 🚘', km: 85600 };
  const entries = Array.from({ length: 75 }, (_, number) => ({
    id: 's' + number, vehicleId: 'v', title: 'Cambio de aceite ' + number, date: '2026-11-07',
    notes: 'Revisión de componentes. ' + 'textoextensosinpausas'.repeat(15),
    cents: 150005,
  }));
  const pdf = await historyPdf(vehicle, entries);
  const parsed = await PDFDocument.load(await pdf.arrayBuffer());
  assert.match(parsed.getTitle() ?? '', /Historial de mantenimiento/);
  assert.ok(parsed.getPageCount() > 5);
});
