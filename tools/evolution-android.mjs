import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { setTimeout as wait } from 'node:timers/promises';
import { chromium, expect } from '@playwright/test';
import { drag, pinch } from '../tests/ap3-touch.ts';

const adb = process.env.ADB || `${process.env.HOME}/Library/Android/sdk/platform-tools/adb`;
const serial = process.env.ANDROID_SERIAL;
const app = 'com.garagetitan.ionic.evolution';
if (!serial) throw new Error('Indica ANDROID_SERIAL del emulador aislado.');
const run = (...args) => execFileSync(adb, ['-s', serial, ...args], { maxBuffer: 16 * 1024 * 1024 }).toString().trim();
assert.match(run('emu', 'avd', 'name'), /^GarageTitan_Ionic_Evolucion_QA_API37\b/);
const out = (process.env.GARAGE_EVIDENCE_DIR || 'evidence') + '/android';
mkdirSync(out, { recursive: true });
const screenshot = name => writeFileSync(`${out}/${name}.png`,
  execFileSync(adb, ['-s', serial, 'exec-out', 'screencap', '-p'], { maxBuffer: 16 * 1024 * 1024 }));

run('shell', 'am', 'force-stop', app);
await wait(350);
let pid;
for (let attempt = 0; attempt < 8 && !pid; attempt++) {
  run('shell', 'am', 'start', '-W', '-n', `${app}/com.garagetitan.ionic.MainActivity`);
  try { pid = run('shell', 'pidof', app).split(' ')[0]; }
  catch { await wait(300); }
}
assert.ok(pid, 'La aplicación Android se inició');
const port = run('forward', 'tcp:0', `localabstract:webview_devtools_remote_${pid}`);
const endpoint = `http://127.0.0.1:${port}`;
for (let attempt = 0; attempt < 20; attempt++) {
  try {
    const response = await fetch(endpoint + '/json/list', {signal: AbortSignal.timeout(700)});
    if ((await response.json()).some(target => target.url?.startsWith('https://localhost'))) break;
  } catch { /* La WebView aún se está iniciando. */ }
  await wait(250);
}

const browser = await chromium.connectOverCDP(endpoint, {timeout: 12000});
const page = browser.contexts().flatMap(context => context.pages()).find(candidate => candidate.url().startsWith('https://localhost'));
assert.ok(page, 'WebView de la aplicación');
const errors = [];
page.on('pageerror', error => errors.push(error.message));
page.on('console', entry => { if (entry.type() === 'error') errors.push(entry.text()); });
const client = await page.context().newCDPSession(page);
const visibleLog = () => page.locator('gt-vehicle-log:not(.ion-page-hidden)');
const menu = page.getByRole('navigation', { name: 'Navegación principal' });
const go = async route => {
  if (new URL(page.url()).pathname === '/' + route) return;
  if (!(await menu.isVisible())) await page.getByRole('button', { name: 'Abrir navegación' }).click();
  await menu.locator('a[href="/' + route + '"]').click();
  await expect(page).toHaveURL(new RegExp('/' + route + '$'));
};
const heading = name => page.getByRole('heading', { name, exact: true });
const button = name => page.getByRole('button', { name, exact: true });
const bounds = async node => {
  await node.scrollIntoViewIfNeeded();
  const box = await node.boundingBox();
  assert.ok(box);
  return box;
};

try {
  await go('configuracion');
  await expect(heading('Configuración')).toBeVisible();
  if (await button('Cargar datos de presentación').count()) {
    await button('Cargar datos de presentación').click();
    await expect(page.getByRole('status')).toHaveText('Datos de presentación cargados.');
  }
  await go('inicio');
  await expect(heading('Toyota RAV4 Hybrid 2019')).toBeVisible();
  screenshot('01-inicio');
  console.log('Inicio Android muestra el vehículo principal y datos locales.');

  await go('combustible');
  await expect(visibleLog().locator('.workspace-card')).toHaveCount(30);
  await page.getByLabel('Vehículo', { exact: true }).selectOption({ label: 'Toyota RAV4 Hybrid 2019' });
  await expect(visibleLog().locator('.workspace-card')).toHaveCount(3);
  screenshot('02-combustible');
  await go('gastos');
  await page.getByLabel('Período').selectOption('all');
  await expect(page.getByText(/L\/100 km/)).toHaveCount(10);
  screenshot('03-gastos');
  await go('planes');
  await expect(visibleLog().locator('.workspace-card')).toHaveCount(10);
  await go('documentos');
  await expect(visibleLog().locator('.workspace-card')).toHaveCount(10);
  console.log('Android verifica 30 repostajes, 10 consumos y 10 registros de planes y documentos.');

  await go('garaje');
  const vehicle = button('Consultar Toyota RAV4 Hybrid 2019');
  const vehicleBox = await bounds(vehicle);
  const dpr = await page.evaluate(() => devicePixelRatio);
  const { width, height, x, y } = vehicleBox;
  const pressX = Math.round((x + width * .55) * dpr);
  const pressY = Math.round((y + height * .33) * dpr);
  run('shell', 'input', 'swipe', String(pressX), String(pressY), String(pressX), String(pressY), '680');
  const actions = page.getByRole('dialog', { name: 'Acciones del vehículo' });
  await expect(actions).toBeVisible();
  screenshot('04-long-press');
  await actions.getByRole('button', { name: 'Cerrar' }).click();
  console.log('Pulsación larga Android activa el menú contextual real.');

  await go('servicios');
  await expect(page.locator('.ap3-service-record')).toHaveCount(13);
  await expect(page.locator('gt-services ion-refresher.hydrated')).toBeAttached();
  const hero = await bounds(page.locator('gt-services .catalog-hero'));
  await drag(client, { x: hero.x + hero.width * .7, y: hero.y + hero.height / 2 }, { x: 0, y: 260 });
  await expect(page.locator('gt-services .list-feedback')).toHaveText('Servicios actualizados desde el almacenamiento local.');
  const row = page.locator('.ap3-service-record').filter({ hasText: 'Cambio de aceite y filtro' }).first();
  const box = await bounds(row);
  await drag(client, { x: box.x + box.width * .8, y: box.y + box.height * .28 }, { x: -box.width * .58, y: 0 });
  await expect.poll(() => row.evaluate(el => el.getOpenAmount())).toBeGreaterThan(20);
  await row.locator('ion-item-option').click();
  await expect(row.getByRole('button', { name: 'Confirmar eliminación' })).toBeVisible();
  screenshot('05-swipe');
  await row.getByRole('button', { name: 'Conservar servicio' }).click();
  console.log('Pull-to-refresh y swipe Android mostraron actualizaciones y confirmación. Se conservaron los 13 servicios.');

  await page.getByText('Explorar historial con inclinación', { exact: true }).click();
  await button('Activar sensor').click();
  await expect(button('Calibrar posición')).toBeVisible();
  await button('Calibrar posición').click();
  await expect(page.getByText('Posición neutral guardada para este recorrido.')).toBeVisible();
  run('emu', 'sensor', 'set', 'acceleration', '6:0:9.8');
  await expect(page.getByText(/2 de 13/)).toBeVisible();
  screenshot('06-acelerometro');
  run('emu', 'sensor', 'set', 'acceleration', '0:0:9.8');
  await button('Desactivar sensor').click();
  console.log('Acelerómetro de Android, calibración y cambio 1→2 con datos de sensor virtual. Háptica física fuera de este control.');

  await go('galeria');
  await expect(page.locator('.ap3-photo-card')).toHaveCount(10);
  await button('Ampliar Tablero y consola del RAV4').click();
  const viewer = page.locator('dialog[open]');
  const stage = viewer.locator('.ap3-photo-stage');
  await bounds(stage);
  await pinch(client, stage, true);
  await expect(viewer.locator('output')).not.toHaveText('100 %');
  screenshot('07-pinch');
  await pinch(client, stage, false);
  await expect(viewer.locator('output')).toHaveText('100 %');
  await viewer.getByRole('button', { name: 'Cerrar', exact: true }).click();
  console.log('Pinch Android verificó expansión y regreso a 100 %.');

  await go('configuracion');
  await page.getByLabel('Tema', { exact: true }).selectOption('dark');
  await expect(page.locator('html')).toHaveClass(/ion-palette-dark/);
  await go('inicio');
  screenshot('08-inicio-oscuro');
  await go('configuracion');
  await page.getByLabel('Tema', { exact: true }).selectOption('light');
  await expect(page.locator('html')).not.toHaveClass(/ion-palette-dark/);
  assert.deepEqual(errors, []);
  console.log('Tema claro/oscuro persistente en Android y cero errores de consola en este recorrido.');
} finally {
  await browser.close();
  run('forward', '--remove', `tcp:${port}`);
}
