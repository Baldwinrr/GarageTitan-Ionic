import { connect } from 'node:http2';
import { readFileSync } from 'node:fs';
import { setTimeout as wait } from 'node:timers/promises';
import assert from 'node:assert/strict';

function varint(value) {
  const parts = [];
  while (value >= 128) { parts.push((value & 127) | 128); value = Math.floor(value / 128); }
  parts.push(value);
  return Buffer.from(parts);
}

function field(tag, value) {
  return Buffer.concat([Buffer.from([tag]), varint(value.length), value]);
}

function wavPcm(path) {
  const file = readFileSync(path);
  assert.equal(file.subarray(0, 4).toString(), 'RIFF');
  assert.equal(file.subarray(8, 12).toString(), 'WAVE');
  let format, audio;
  for (let offset = 12; offset + 8 < file.length;) {
    const length = file.readUInt32LE(offset + 4);
    const end = offset + 8 + length;
    assert.ok(end <= file.length);
    const section = file.subarray(offset + 8, end);
    const label = file.subarray(offset, offset + 4).toString();
    if (label === 'fmt ') format = section;
    if (label === 'data') audio = section;
    offset = end + (length % 2);
  }
  assert.ok(format && audio);
  assert.equal(format.readUInt16LE(0), 1);
  assert.equal(format.readUInt16LE(2), 1);
  assert.equal(format.readUInt32LE(4), 16_000);
  assert.equal(format.readUInt16LE(14), 16);
  return Buffer.concat([Buffer.alloc(12_800), audio, Buffer.alloc(38_400)]);
}

export async function injectWav(path) {
  const raw = wavPcm(path);
  const discovery = process.env.GARAGE_EMULATOR_DISCOVERY;
  if (!discovery) throw new Error('Configura la ruta al archivo de descubrimiento del AVD aislado.');
  const settings = Object.fromEntries(readFileSync(discovery, 'utf8').split(/\r?\n/)
    .filter(line => line.includes('=')).map(line => [line.slice(0, line.indexOf('=')), line.slice(line.indexOf('=') + 1)]));
  assert.equal(settings['avd.name'], 'GarageTitan_Ionic_Evolucion_QA_API37');
  const port = Number(settings['grpc.port']);
  const token = settings['grpc.token'];
  if (!port || !token) throw new Error('El emulador debe usar gRPC con autenticación local.');
  const socket = connect(`http://127.0.0.1:${port}`);
  const request = socket.request({
    ':method': 'POST',
    ':path': '/android.emulation.control.EmulatorController/injectAudio',
    'content-type': 'application/grpc',
    authorization: 'Bearer ' + token,
    te: 'trailers',
  });
  request.setTimeout(12_000, () => request.destroy(new Error('El micrófono virtual dejó de consumir el audio.')));
  let status = '';
  request.on('response', props => { if (props['grpc-status']) status = props['grpc-status']; });
  request.on('trailers', props => { if (props['grpc-status']) status = props['grpc-status']; });
  const received = new Promise((resolve, reject) => {
    request.on('error', reject);
    request.on('end', () => status === '0' ? resolve(true) : reject(new Error('El emulador rechazó el audio (grpc-status ' + status + ').')));
  });
  void received.catch(() => {});
  request.resume();
  const format = field(10, Buffer.from([8, 128, 125, 24, 1]));
  try {
    for (let offset = 0; offset < raw.length && !request.closed; offset += 640) {
      const content = Buffer.concat([format, field(26, raw.subarray(offset, offset + 640))]);
      const frame = Buffer.alloc(5);
      frame.writeUInt32BE(content.length, 1);
      request.write(Buffer.concat([frame, content]));
      await wait(20);
    }
    request.end();
    await received;
  } finally {
    request.destroy();
    socket.close();
  }
}
