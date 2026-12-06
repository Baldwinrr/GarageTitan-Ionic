import assert from 'node:assert/strict';
import test from 'node:test';
import { connectIdentity, importCandidate } from '../src/app/data/connect.ts';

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

test('la misma identidad no se importa otra vez aunque cambien el nombre y el odómetro', () => {
  assert.equal(importCandidate(ficha, [copy]), null);
  assert.equal(importCandidate({ ...ficha, name: 'Ficha actualizada', km: 48000 }, [copy]), null);
  assert.equal(importCandidate(ficha, [ficha]), null);
});

test('vehículos distintos con el mismo nombre y odómetro mantienen sus propias fichas', () => {
  const another = { ...ficha, id: '22222222-2222-4222-8222-222222222222' };
  assert.deepEqual(importCandidate(ficha, [another]), copy);
});

test('los catálogos históricos y las copias importadas mantienen una identidad alternativa', () => {
  const legacy = { id: 'mazda', name: ficha.name, km: ficha.km };
  assert.equal(connectIdentity(legacy), undefined);
  assert.equal(connectIdentity({ ...legacy, connectId: ficha.id }), ficha.id);
  assert.equal(connectIdentity(copy), ficha.id);
  assert.equal(importCandidate(ficha, [{ ...legacy, connectId: ficha.id }]), null);
});
