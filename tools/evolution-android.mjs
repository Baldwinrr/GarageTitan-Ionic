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
const menu = page.getByRole('navigation', { name: 'Navegación principal', includeHidden: true });
const menuIsOpen = () => page.locator('ion-menu').evaluate(element => element.isOpen());
page.setDefaultTimeout(12000);
const go = async route => {
  if (new URL(page.url()).pathname === '/' + route) return;
  if (!(await menuIsOpen())) await page.getByRole('button', { name: 'Abrir navegación' }).click();
  await expect.poll(menuIsOpen).toBe(true);
  const link = menu.locator('a[href="/' + route + '"]');
  await link.click();
  await expect(page).toHaveURL(new RegExp('/' + route + '$'));
  await expect(link).toHaveAttribute('aria-current', 'page');
  await expect.poll(menuIsOpen).toBe(false);
};
const heading = name => page.getByRole('heading', { name, exact: true });
const button = name => page.getByRole('button', { name, exact: true });
const bounds = async node => {
  await node.scrollIntoViewIfNeeded();
  const box = await node.boundingBox();
  assert.ok(box);
  return box;
};

async function runCore() {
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

  if (process.argv.includes('--ap4')) {
    await go('garaje');
    const vehicleRow = page.locator('.ap3-record').filter({ hasText: 'Nissan Kicks 2021' });
    if (await vehicleRow.count()) {
      // Restaura este único registro ficticio si se interrumpió un ensayo anterior.
      await button('Eliminar Nissan Kicks 2021').click();
      await vehicleRow.getByRole('button', { name: 'Confirmar eliminación' }).click();
      await expect(vehicleRow).toHaveCount(0);
    }
    await button('Añadir vehículo').click();
    const vehicleEditor = page.getByRole('dialog', { name: 'Añadir vehículo' });
    await vehicleEditor.getByLabel('Nombre').fill('Nissan Kicks 2021');
    await vehicleEditor.getByLabel('Kilometraje').fill('65000');
    await vehicleEditor.getByRole('button', { name: 'Guardar vehículo' }).click();
    const addedVehicle = button('Consultar Nissan Kicks 2021');
    await expect(addedVehicle).toBeVisible();
    await vehicleRow.getByRole('button', { name: 'Editar', exact: true }).click();
    const km = page.getByRole('dialog', { name: 'Editar vehículo' }).getByLabel('Kilometraje');
    await km.press('ControlOrMeta+a');
    await km.press('Backspace');
    await km.fill('65100');
    await expect(km).toHaveValue('65100');
    await button('Guardar vehículo').click();
    await expect(vehicleRow).toContainText('65,100 km');

    await go('servicios');
    await button('Nuevo servicio').click();
    let editor = page.getByRole('dialog', { name: 'Nuevo servicio' });
    await editor.locator('select[name=vehicle]').selectOption({ label: 'Nissan Kicks 2021' });
    await editor.getByLabel('Concepto').fill('Reemplazo de filtro de habitáculo');
    await editor.getByRole('button', { name: 'Guardar servicio' }).click();
    const addedService = page.locator('.ap3-service-record').filter({ hasText: 'Reemplazo de filtro de habitáculo' });
    await expect(addedService).toContainText('Nissan Kicks 2021');
    await button('Editar Reemplazo de filtro de habitáculo').click();
    editor = page.getByRole('dialog', { name: 'Editar servicio' });
    await editor.getByLabel('Taller').fill('Taller del Oeste');
    await editor.getByRole('button', { name: 'Guardar servicio' }).click();
    await page.reload();
    await expect(addedService).toBeVisible();
    await button('Detalles de Reemplazo de filtro de habitáculo').click();
    const detail = page.getByRole('dialog', { name: 'Detalle del servicio' });
    await expect(detail).toContainText('Taller del Oeste');
    await detail.getByRole('button', { name: 'Cerrar' }).click();
    const serviceBox = await bounds(addedService);
    await drag(client, { x: serviceBox.x + serviceBox.width * .80, y: serviceBox.y + serviceBox.height * .28 },
      { x: -serviceBox.width * .58, y: 0 });
    await expect.poll(() => addedService.evaluate(el => el.getOpenAmount())).toBeGreaterThan(20);
    await addedService.locator('ion-item-option').click();
    await addedService.getByRole('button', { name: 'Confirmar eliminación' }).click();
    await expect(addedService).toHaveCount(0);
    await page.reload();
    await expect(page.locator('.ap3-service-record')).toHaveCount(13);
    await go('garaje');
    await button('Eliminar Nissan Kicks 2021').click();
    await vehicleRow.getByRole('button', { name: 'Confirmar eliminación' }).click();
    await expect(addedVehicle).toHaveCount(0);
    console.log('Android: alta, edición y persistencia de un vehículo y su mantenimiento; borrado del servicio por swipe y conservación de los 13 originales.');
  }
}

try {
  if (!process.argv.includes('--records-only')) await runCore();
  if (process.argv.includes('--ap4') || process.argv.includes('--records-only')) {
    for (const [route, kind, name, label, fields] of [
      ['combustible', 'repostaje', 'Estación Los Próceres', 'Estación',
        [['Kilometraje', '96500'], ['Litros', '32,125'], ['Importe en pesos (RD$)', '2500,50']]],
      ['planes', 'plan', 'Revisión de frenos anual', 'Nombre del plan', [['Cada cuántos meses', '12']]],
      ['documentos', 'documento', 'Constancia del taller', 'Nombre del documento', []],
    ]) {
      await go(route);
      for (const title of [name, name + ' actualizado']) {
        const fixture = visibleLog().locator('.workspace-card').filter({ has: heading(title) });
        if (await fixture.count()) {
          await fixture.getByRole('button', { name: 'Eliminar ' + title }).click();
          await fixture.getByRole('button', { name: 'Confirmar eliminación' }).click();
          await expect(fixture).toHaveCount(0);
        }
      }
      await button('Añadir ' + kind).click();
      const form = page.getByRole('dialog');
      await form.getByLabel('Vehículo del registro').selectOption({ label: 'Toyota RAV4 Hybrid 2019' });
      await form.getByLabel(label).fill(name);
      for (const [field, value] of fields) await form.getByLabel(field).fill(value);
      await form.getByRole('button', { name: 'Guardar ' + kind }).click();
      await expect(heading(name)).toBeVisible();
      await button('Editar ' + name).click();
      const field = form.getByLabel(label);
      await field.press('ControlOrMeta+a');
      await field.press('Backspace');
      await field.fill(name + ' actualizado');
      await expect(field).toHaveValue(name + ' actualizado');
      await form.getByRole('button', { name: 'Guardar ' + kind }).click();
      await expect(heading(name + ' actualizado')).toBeVisible();
      await page.reload();
      await expect(heading(name + ' actualizado')).toBeVisible();
      const row = visibleLog().locator('.workspace-card').filter({ hasText: name + ' actualizado' });
      await row.getByRole('button', { name: 'Eliminar ' + name + ' actualizado' }).click();
      await row.getByRole('button', { name: 'Confirmar eliminación' }).click();
      await expect(row).toHaveCount(0);
      console.log('Android: alta, edición, relectura y eliminación de ' + kind + ' vinculados al RAV4.');
    }
  }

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
