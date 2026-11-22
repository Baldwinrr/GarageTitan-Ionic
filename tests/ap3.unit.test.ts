import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { checkDate, checkImage, label, parseWorkshop, pinchScale } from '../src/app/ap3/records.ts';

test('valida títulos y fechas sin normalizar silenciosamente días inválidos', () => {
  assert.equal(label(' Cambio de aceite '), 'Cambio de aceite');
  assert.equal(checkDate('2024-02-29'), '2024-02-29');
  for (const bad of ['2026-02-29', '2026-11-31', '26/11/2026', '2026-13-01'])
    assert.throws(() => checkDate(bad));
  assert.throws(() => label('  '));
});

test('valida imágenes restringidas y rechaza archivos de registro dañados o filas duplicadas', () => {
  assert.equal(checkImage('data:image/png;base64,ABCD'), 'data:image/png;base64,ABCD');
  assert.throws(() => checkImage('data:image/svg+xml;base64,ABCD'));
  assert.throws(() => parseWorkshop('{"services":null,"photos":[]}'));
  const service = { id: 's', vehicleId: 'v', title: 'Aceite', date: '2026-11-22' };
  assert.throws(() => parseWorkshop(JSON.stringify({ services: [service, service], photos: [] })));
  assert.deepEqual(parseWorkshop(null), { services: [], photos: [] });
});

test('distancia entre contactos amplía y reduce respetando límites', () => {
  assert.equal(pinchScale(1, 80, 180), 2.25);
  assert.equal(pinchScale(2, 180, 90), 1);
  assert.equal(pinchScale(2, 20, 1000), 4);
  assert.equal(pinchScale(1.5, 0, 40), 1.5);
});
