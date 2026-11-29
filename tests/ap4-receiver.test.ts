import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import test from 'node:test';
import { createLabReceiver } from '../tools/ap4/receiver.mjs';
import { labHeader, parseReceipt } from '../src/app/ap4/protocol.ts';

const vehicle = { kind: 'vehicle' as const, id: 'e86f0cb9-5475-43e1-9f37-5022cd217daf', name: 'Toyota ficticio', km: 86400 };
const service = { kind: 'service' as const, id: '3fc82a3b-d7df-4f0a-badb-4c7b6855b385', vehicleId: vehicle.id, title: 'Cambio de aceite', date: '2026-11-28' };
const headers = { [labHeader]: '1', 'content-type': 'application/json' };

async function open(file: string) {
  const server = createLabReceiver(file).listen(0, '127.0.0.1');
  await once(server, 'listening');
  const address = server.address();
  assert.ok(address && typeof address === 'object');
  const url = `http://127.0.0.1:${address.port}/registrations`;
  return { server, post: (data: unknown) => fetch(url, { method: 'POST', headers, body: JSON.stringify(data) }),
    list: async () => (await fetch(url, { headers })).json(),
    close: () => new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve())) };
}

test('el receptor valida, preserva relaciones, confirma escrituras e impide duplicados después de reiniciar', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'garage-ap4-'));
  const file = join(directory, 'data.sqlite');
  let receiver = await open(file);
  try {
    assert.equal((await receiver.post({ ...vehicle, km: -1 })).status, 422);
    assert.equal((await receiver.post(service)).status, 409);
    assert.equal((await receiver.post({ ...service, date: '2026-02-30' })).status, 422);
    const accepted = await receiver.post(vehicle);
    assert.equal(accepted.status, 201);
    const receipt = parseReceipt(await accepted.json(), vehicle);
    assert.equal((await receiver.post(service)).status, 201);
    assert.equal((await receiver.post({ ...vehicle, name: 'Distinto' })).status, 409);
    await receiver.close();
    receiver = await open(file);
    const duplicate = await receiver.post(vehicle);
    assert.equal(duplicate.status, 200);
    assert.deepEqual(await duplicate.json(), receipt);
    const data = await receiver.list();
    assert.equal(data.vehicles.length, 1);
    assert.equal(data.services.length, 1);
    assert.equal(data.services[0].vehicleId, vehicle.id);
  } finally {
    await receiver.close();
    await rm(directory, { recursive: true, force: true });
  }
});

test('un cuerpo de éxito sin identidad o fecha de recibo válida se rechaza', () => {
  assert.throws(() => parseReceipt({ id: service.id, kind: 'vehicle', receivedAt: '2026-11-28T17:00:00Z' }, vehicle));
  assert.throws(() => parseReceipt({ id: vehicle.id, kind: 'vehicle', receivedAt: 'mal' }, vehicle));
});
