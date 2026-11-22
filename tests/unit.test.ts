import test from 'node:test';
import assert from 'node:assert/strict';
import { languages, participant } from '../src/app/data/academy.ts';
import { parseVehicles, vehicleFromInput } from '../src/app/data/vehicles.ts';

test('el catálogo tiene cinco identidades únicas y definiciones completas', () => {
  assert.deepEqual(languages.map(language => language.name), ['Java', 'Kotlin', 'Python', 'JavaScript', 'C#']);
  assert.equal(new Set(languages.map(language => language.id)).size, 5);
  assert.ok(languages.every(language => language.definition.length > language.intro.length));
});

test('el perfil público conserva los campos académicos con identidad de prueba', () => {
  assert.equal(participant.name, 'Participante de demostración');
  assert.equal(participant.enrollment, 'Reservada');
  assert.equal(participant.modality, 'Trabajo individual');
});

test('un vehículo válido conserva nombre y kilometraje entero', () => {
  const vehicle = vehicleFromInput('a', '  Ford Escape  ', '178450');
  assert.deepEqual(vehicle, { id: 'a', name: 'Ford Escape', km: 178450 });
  assert.deepEqual(parseVehicles(JSON.stringify([vehicle])), [vehicle]);
});

test('rechaza entradas inválidas y registros duplicados sin normalizar datos corruptos', () => {
  for (const value of ['', '-1', '1.5', '1e4', '10000000']) {
    assert.throws(() => vehicleFromInput('a', 'Ford', value), /kilometraje/);
  }
  assert.throws(() => vehicleFromInput('a', '  ', '0'), /nombre/);
  assert.throws(() => parseVehicles('{x'));
  assert.throws(() => parseVehicles('[{"id":"a","name":"Uno","km":0},{"id":"a","name":"Dos","km":0}]'));
});
