import { test } from 'node:test';
import assert from 'node:assert/strict';
import { evaluateZone, haversine, routeStep, sampleFrom, validRadius } from '../src/app/location/geofence.ts';
import { locationIssue } from '../src/app/location/location-error.ts';

const origin = { latitude: 0, longitude: 0 };
const point = (latitude: number, longitude: number, accuracy = 0, timestamp = 1000) => ({ latitude, longitude, accuracy, timestamp });

test('Haversine coincide con un grado ecuatorial, incluye coordenadas negativas y mantiene simetría', () => {
  assert.equal(haversine(origin, origin), 0);
  assert.ok(Math.abs(haversine(origin, point(0, -1)) - 111_194.93) < 0.01);
  assert.equal(haversine(point(-25, -69), point(-25.01, -69.01)), haversine(point(-25.01, -69.01), point(-25, -69)));
});

test('Haversine mide el trayecto corto en el antimeridiano y permanece finito en antípodas', () => {
  assert.ok(Math.abs(haversine(point(0, 179.9), point(0, -179.9)) - 22_238.99) < .02);
  assert.ok(Number.isFinite(haversine(origin, point(0, 180))));
});

test('La zona incluye el punto exacto del límite y distingue incertidumbre, interior y exterior', () => {
  const edge = point(0, .001);
  const radius = haversine(origin, edge);
  const zone = { center: origin, radius };
  assert.deepEqual(evaluateZone(edge, zone), { distance: radius, inside: true, uncertain: false });
  assert.equal(evaluateZone(point(0, .001, 5), zone).uncertain, true);
  assert.equal(evaluateZone(point(0, .0008), zone).inside, true);
  assert.equal(evaluateZone(point(0, .0012), zone).inside, false);
});

test('Coordenadas, radios y muestras no válidos se rechazan sin inventar posiciones', () => {
  for (const invalid of [point(91, 0), point(0, 181), point(NaN, 0)]) {
    assert.throws(() => haversine(origin, invalid), RangeError);
    assert.equal(sampleFrom({ coords: invalid, timestamp: 1000 }), null);
  }
  for (const radius of [NaN, Infinity, -1, 0, 100_001]) assert.equal(validRadius(radius), false);
  for (const value of [point(0, 0, -1), point(0, 0, 1, 0)]) assert.equal(sampleFrom({ coords: value, timestamp: value.timestamp }), null);
});

test('El trazado descarta repetición, ruido, precisión baja y saltos incompatibles con conducción', () => {
  const previous = point(18, -69, 8);
  assert.equal(routeStep(undefined, previous), 0);
  assert.equal(routeStep(previous, point(18, -69, 8, 5000)), null);
  assert.equal(routeStep(previous, point(18.000001, -69, 8, 5000)), null);
  assert.equal(routeStep(previous, point(18.0004, -69, 70, 5000)), null);
  assert.equal(routeStep(previous, point(19, -69, 8, 5000)), null);
  assert.ok((routeStep(previous, point(18.0004, -69, 8, 5000)) ?? 0) > 40);
});

test('Los errores nativos de servicios desactivados, timeout y permiso se distinguen', () => {
  assert.equal(locationIssue({ code: 'OS-PLUG-GLOC-0007' }).recovery, 'location-settings');
  assert.equal(locationIssue({ code: 'OS-PLUG-GLOC-0003' }).recovery, 'permission');
  assert.equal(locationIssue({ code: 'OS-PLUG-GLOC-0010' }).title, 'Tiempo de espera agotado');
  assert.equal(locationIssue({ code: 'OS-PLUG-GLOC-0002' }).title, 'Ubicación temporalmente no disponible');
});
