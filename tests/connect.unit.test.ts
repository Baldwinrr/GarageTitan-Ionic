import assert from 'node:assert/strict';
import test from 'node:test';
import { importCandidate } from '../src/app/data/connect.ts';

const ficha = { id: '11111111-1111-4111-8111-111111111111', name: 'Vehículo de prueba', km: 42600 };
const copy = { ...ficha, id: `connect-${ficha.id}` };

test('la copia solo contiene identificador, nombre y kilometraje', () => {
  const staged = { ...ficha, privateNote: 'campo ajeno' };
  assert.deepEqual(importCandidate(staged, []), copy);
});

test('rechaza IDs inválidos, controles, fichas vacías y odómetros fuera de rango', () => {
  for (const invalid of [
    { ...ficha, id: 'otra-versión' }, { ...ficha, name: ' ' }, { ...ficha, name: 'A\u0000B' },
    { ...ficha, name: 'a'.repeat(65) }, { ...ficha, km: -1 }, { ...ficha, km: 10_000_000 }, { ...ficha, km: 0.5 },
  ]) assert.throws(() => importCandidate(invalid, []));
});

test('bloquea repetición del identificador y de una ficha equivalente', () => {
  assert.equal(importCandidate(ficha, [copy]), null);
  assert.equal(importCandidate(ficha, [{ id: 'local', name: 'VEHÍCULO DE PRUEBA', km: ficha.km }]), null);
  assert.deepEqual(importCandidate(ficha, [{ id: 'local', name: ficha.name, km: 42000 }]), copy);
});
