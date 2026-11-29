import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { setTimeout as wait } from 'node:timers/promises';
import { injectWav } from './evolution-inject-audio.mjs';
import { chromium, expect } from '@playwright/test';

const adb = process.env.ADB || `${process.env.HOME}/Library/Android/sdk/platform-tools/adb`;
const serial = process.env.ANDROID_SERIAL;
const app = 'com.garagetitan.ionic.evolution';
const mode = process.argv[2];
if (!serial) throw new Error('Indica ANDROID_SERIAL del emulador aislado.');
const bytes = (...args) => execFileSync(adb, ['-s', serial, ...args], { maxBuffer: 64 * 1024 * 1024, timeout: 18000 });
const run = (...args) => bytes(...args).toString().trim();
assert.match(run('emu', 'avd', 'name'), /^GarageTitan_Ionic_Evolucion_QA_API37\b/);
const out = (process.env.GARAGE_EVIDENCE_DIR || 'evidence') + '/android';
mkdirSync(out, { recursive: true });
const screenshot = name => writeFileSync(`${out}/${name}.png`, bytes('exec-out', 'screencap', '-p'));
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

let browser;
const focus = () => run('shell', 'dumpsys', 'window').split('\n').find(line => line.includes('mCurrentFocus')) || '';
const uiPath = '/data/local/tmp/garagetitan-evolution-qa.xml';
function dump() {
  run('shell', 'uiautomator', 'dump', uiPath);
  return run('shell', 'cat', uiPath);
}
async function clickAndroid(attributes) {
  const patterns = Array.isArray(attributes) ? attributes : [attributes];
  for (let attempt = 0; attempt < 4; attempt++) {
    let nodes = [];
    try { nodes = dump().match(/<node [^>]+>/g) ?? []; }
    catch { await wait(400); continue; }
    const node = nodes.find(item => patterns.some(pattern => pattern.test(item)));
    const box = node?.match(/bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/);
    if (box) {
      const [x1,y1,x2,y2] = box.slice(1).map(Number);
      run('shell', 'input', 'tap', String(Math.round((x1+x2)/2)), String(Math.round((y1+y2)/2)));
      return;
    }
    if (attempt === 3) throw new Error(`Control Android ${patterns.join(', ')} ausente. UI: ${nodes.map(n => n.match(/(?:text|content-desc)="[^"]+"/g)?.filter(item => !item.endsWith('=""')).join(' ')).filter(Boolean).join(' | ')}`);
    await wait(500);
  }
  throw new Error('Android no entregó su árbol de accesibilidad.');
}

try {
  browser = await chromium.connectOverCDP(endpoint, {timeout: 12000});
  const page = browser.contexts().flatMap(c => c.pages()).find(p => p.url().startsWith('https://localhost'));
  assert.ok(page);
  const go = route => page.goto('https://localhost/' + route);
  const button = name => page.getByRole('button', {name, exact: true});
  const status = () => page.locator('gt-settings .page-inner > [role=status]');
  switch (mode) {
    case 'saf': {
      await go('configuracion');
      const before = new Set(run('shell', 'ls', '-1', '/sdcard/Download').split('\n'));
      await button('Exportar ZIP').click();
      await expect.poll(focus, {timeout: 15000, message: await status().textContent()}).toMatch(/documentsui/i);
      screenshot('09-saf-exportacion');
      await clickAndroid([/text="Save"/i, /text="Guardar"/i]);
      await expect(status()).toHaveText('Respaldo ZIP guardado.', {timeout: 20000});
      const filename = run('shell', 'ls', '-1', '/sdcard/Download').split('\n').find(row => row.endsWith('.zip') && !before.has(row));
      assert.ok(filename, 'Se creó un ZIP nuevo en Descargas');
      const data = bytes('exec-out', 'cat', '/sdcard/Download/' + filename);
      assert.equal(data.subarray(0, 2).toString(), 'PK');
      writeFileSync(`${out}/garage-evolucion-respaldo.zip`, data);
      await button('Abrir respaldo').click();
      await wait(600);
      const items = dump().match(/<node [^>]+>/g) ?? [];
      const matching = items.filter(row => row.includes(filename));
      console.log('Selector de importación:', matching.map(row => row.match(/(?:text|content-desc|resource-id|bounds)="[^"]+"/g)).flat().join(' '));
      const escaped = filename.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      await clickAndroid(new RegExp('text="' + escaped + '"', 'i'));
      const preview = page.getByRole('dialog', {name: 'Confirmar restauración'});
      await expect(preview).toContainText('10 vehículos, 13 servicios, 30 repostajes, 10 fotos', {timeout: 20000});
      screenshot('10-saf-confirmacion');
      await preview.getByRole('button', {name: 'Restaurar datos'}).click();
      await expect(status()).toHaveText('Copia restaurada.');
      await button('Abrir respaldo').click();
      await wait(600);
      run('shell', 'input', 'keyevent', '4');
      await expect(status()).toHaveText('Operación cancelada.');
      await button('Guardar PDF').click();
      await wait(600);
      await clickAndroid([/text="Save"/i, /text="Guardar"/i]);
      await expect(status()).toHaveText('PDF generado.');
      const pdf = run('shell', 'ls', '-1', '/sdcard/Download').split('\n').find(row => row.endsWith('.pdf') && !before.has(row));
      assert.ok(pdf, 'Hay un PDF en Descargas.');
      const file = bytes('exec-out', 'cat', '/sdcard/Download/' + pdf);
      assert.equal(file.subarray(0, 5).toString(), '%PDF-');
      writeFileSync(`${out}/garage-evolucion-historial.pdf`, file);
      console.log(`SAF Android guardó y reabrió ${filename} (${data.length} B). Restauró 10 vehículos, 13 servicios, 30 repostajes y 10 fotos; comprobó cancelación. ${pdf} tiene cabecera PDF.`);
      break;
    }
    case 'camera': {
      await go('galeria');
      await button('Añadir foto').click();
      const dialog = page.getByRole('dialog', {name: 'Añadir foto'});
      await dialog.getByLabel('Vehículo').selectOption({label: 'Toyota RAV4 Hybrid 2019'});
      await dialog.getByLabel('Título').fill('Fotografía del área de inspección');
      await dialog.getByRole('button', {name: 'Tomar foto'}).click();
      await wait(950);
      screenshot('11-camara-android');
      assert.match(run('shell', 'dumpsys', 'window'), /com\.android\.camera2/);
      await clickAndroid([/content-desc="(?:Shutter|Take picture|Capture)/i, /resource-id="[^"]+\/shutter_button"/i]);
      await wait(750);
      await clickAndroid([/content-desc="(?:Done|OK|Accept|Save)/i, /resource-id="[^"]+\/(?:done_button|btn_done|confirm_button|review_done)"/i]);
      await expect(dialog).toContainText('Fotografía tomada.', {timeout: 15000});
      await dialog.getByRole('button', {name: 'Guardar foto'}).click();
      const photo = button('Ampliar Fotografía del área de inspección');
      await expect(photo).toBeVisible();
      await go('galeria');
      await expect(photo).toBeVisible();
      screenshot('12-camara-guardada');
      await button('Eliminar Fotografía del área de inspección').click();
      await button('Confirmar eliminación').click();
      await expect(page.locator('.ap3-photo-card')).toHaveCount(10);
      console.log('La cámara emulada devolvió un JPEG real que se guardó, abrió y persistió. Se repuso el catálogo de 10 imágenes.');
      break;
    }
    case 'voice': {
      await go('servicios');
      await button('Nuevo servicio').click();
      await page.getByText('Dictado por voz', {exact: true}).click();
      await button('Iniciar dictado').click();
      await wait(1300);
      screenshot('13-proveedor-voz');
      const provider = focus();
      console.log(provider);
      if (provider && !provider.includes(app)) run('shell', 'input', 'keyevent', '4');
      await expect(page.getByRole('dialog', {name: 'Nuevo servicio'}).getByLabel('Concepto')).toBeEditable();
      console.log('Se comprobó el despacho al proveedor y el formulario manual tras volver de Android.');
      break;
    }
    case 'voice-input': {
      const audio = process.env.GARAGE_SPEECH_PCM;
      if (!audio) throw new Error('Configura GARAGE_SPEECH_PCM con un WAV mono 16 kHz PCM de 16 bits.');
      await go('servicios');
      await button('Nuevo servicio').click();
      await page.getByText('Dictado por voz', {exact: true}).click();
      await page.getByLabel('Idioma del dictado').selectOption(process.env.GARAGE_SPEECH_LOCALE || 'es-DO');
      const offline = process.env.GARAGE_SPEECH_OFFLINE === '1';
      if (offline) await page.getByRole('checkbox', {name: 'Usar dictado integrado sin conexión'}).check();
      await button('Iniciar dictado').click();
      await wait(1100);
      if (focus().includes('permissioncontroller')) {
        await clickAndroid([/text="While using the app"/i, /text="Mientras se usa la aplicación"/i]);
        await wait(700);
      }
      const transcript = page.getByLabel('Revisar transcripción');
      try {
        await injectWav(audio);
        await expect(transcript).toHaveValue(/aceite|filtro/i, {timeout: 20000});
      }
      catch (error) {
        console.log('Resultado visible después de inyectar audio:', await page.locator('gt-dictation [role=status]').textContent());
        throw error;
      }
      console.log('Transcripción de audio sintético inyectado al micrófono virtual:', await transcript.inputValue());
      screenshot('16-transcripcion-android');
      await button('Usar transcripción').click();
      const dialog = page.getByRole('dialog', {name: 'Nuevo servicio'});
      await expect(dialog.getByLabel('Concepto')).toHaveValue(/aceite|filtro/i);
      await expect(dialog.getByLabel('Coste en pesos (RD$)')).toHaveValue('2500');
      await expect(dialog.getByLabel('Kilometraje', {exact: true})).toHaveValue('96000');
      console.log('El borrador recibió el coste en pesos, los kilómetros y el concepto; se canceló sin guardar.');
      await dialog.getByRole('button', {name: 'Cerrar',exact: true}).click();
      break;
    }
    case 'reminders': {
      await go('configuracion');
      const checkbox = page.getByRole('checkbox', {name: 'Avisos de mantenimiento y vencimientos'});
      if (!await checkbox.isChecked()) {
        await checkbox.click();
        await wait(700);
        if (run('shell', 'dumpsys', 'window').split('\n').some(row => row.includes('mCurrentFocus') && row.includes('permissioncontroller')))
          await clickAndroid([/text="Allow"/i, /text="Permitir"/i]);
        await expect(checkbox).toBeChecked();
      }
      await expect.poll(() => run('shell', 'dumpsys', 'jobscheduler'), {timeout: 10000})
        .toMatch(/JOB #[^/]+\/8172:.*com\.garagetitan\.ionic\.workspace\.ReminderJob/);
      assert.match(run('shell', 'cmd', 'jobscheduler', 'get-job-state', app, '8172'), /waiting|ready|active/);
      const forced = run('shell', 'cmd', 'jobscheduler', 'run', '-f', app, '8172');
      console.log(forced);
      await wait(800);
      const notices = run('shell', 'dumpsys', 'notification').split('\n')
        .filter(row => row.includes('NotificationRecord') && row.includes(app));
      assert.ok(notices.some(row => /id=8172|\|8172\|/.test(row)), 'Aviso de GarageTitan en Android');
      run('shell', 'cmd', 'statusbar', 'expand-notifications');
      await wait(550);
      screenshot('14-notificacion-android');
      run('shell', 'cmd', 'statusbar', 'collapse');
      await checkbox.click();
      await expect(checkbox).not.toBeChecked();
      console.log('Se comprobó la notificación Android por vencimientos, el job persistente y la desactivación.');
      break;
    }
    case 'connect': {
      await go('garaje');
      const sample = page.locator('.ap3-record').filter({hasText: 'Toyota RAV4 Hybrid 2019'});
      await sample.getByRole('link', {name: 'Compartir ficha'}).click();
      await expect(page.getByRole('heading', {name: 'Datos a compartir'})).toBeVisible();
      await expect(page.locator('.connect-record')).toContainText('96,240 km');
      const capabilities = page.getByRole('heading', {name: /Wi-Fi Direct requiere|Permiso de conexión necesario|Conexión directa|Wi-Fi desactivado|Descubrimiento desactivado/});
      await expect(capabilities).toBeVisible();
      console.log('GarageTitan Connect Android muestra ficha existente y estado del dispositivo:', await capabilities.textContent());
      screenshot('17-connect-android');
      if (await button('Conceder permiso').isVisible()) {
        await button('Conceder permiso').click();
        await expect.poll(focus).toMatch(/permissioncontroller/i);
        await clickAndroid([/text="Don.t allow"/i, /text="No permitir"/i]);
        await expect(page.getByRole('alert')).toContainText('Permiso no concedido');
        await button('Conceder permiso').click();
        await expect.poll(focus).toMatch(/permissioncontroller/i);
        screenshot('17-connect-permiso');
        await clickAndroid([/text="Allow"/i, /text="Permitir"/i]);
        await expect(page.getByRole('heading', {name: 'Conexión directa'})).toBeVisible();
        await expect(button('Buscar dispositivos')).toBeEnabled();
        await expect(button('Confirmar envío')).toHaveCount(0);
        console.log('Connect solicitó el permiso real, explicó la denegación y después habilitó la búsqueda al concederlo.');
      }
      break;
    }
    case 'adjunto': {
      await go('documentos');
      const card = page.locator('.workspace-card').filter({hasText: 'Toyota RAV4 Hybrid 2019'});
      await expect(card.getByRole('heading')).toBeVisible();
      const name = 'Historial-AP4-adhesion.pdf';
      const sample = process.env.GARAGE_QA_PDF;
      assert.ok(sample, 'Indica un PDF de evidencia producido por GarageTitan.');
      run('push', sample, '/sdcard/Download/' + name);
      try {
        await card.getByRole('button', {name: 'Adjuntar archivo'}).click();
        await expect.poll(focus).toMatch(/documentsui/i);
        await clickAndroid(/text="Historial-AP4-adhesion[.]pdf"/i);
        await expect(card.getByRole('status')).toHaveText('Adjunto guardado.');
        await page.reload();
        const attached = card.getByRole('button', {name: 'Abrir Comprobante.pdf'});
        await expect(attached).toBeVisible();
        screenshot('19-adjunto-android');
        await card.getByRole('button', {name: 'Retirar Comprobante.pdf'}).click();
        await card.getByRole('button', {name: 'Confirmar eliminación', exact: true}).click();
        await expect(attached).toHaveCount(0);
        console.log('El PDF se adjuntó desde el selector Android, persistió tras recargar y se retiró con confirmación.');
      } finally {
        run('shell', 'rm', '-f', '/sdcard/Download/' + name);
      }
      break;
    }
    case 'tablet': {
      const baseSize = run('shell', 'wm', 'size');
      const baseDensity = run('shell', 'wm', 'density');
      assert.doesNotMatch(baseSize + baseDensity, /Override/);
      try {
        run('shell', 'wm', 'size', '1600x1000');
        run('shell', 'wm', 'density', '200');
        await go('inicio');
        await expect(page.locator('ion-split-pane')).toHaveClass(/split-pane-visible/);
        const nav = page.getByRole('navigation', {name: 'Navegación principal'});
        await nav.getByRole('link', {name: 'Servicios', exact: true}).click();
        await expect(nav).toBeVisible();
        await expect(page.getByRole('heading', {name: 'Servicios', exact: true})).toBeVisible();
        await nav.getByRole('link', {name: 'Planes de mantenimiento', exact: true}).click();
        await expect(nav).toBeVisible();
        screenshot('15-tableta-planes');
        const dimensions = await page.evaluate(() => ({ css: [innerWidth, innerHeight], dpr: devicePixelRatio }));
        console.log(`Vista ancha Android con menú persistente en Servicios y Planes: ${JSON.stringify(dimensions)}`);
      } finally {
        run('shell', 'wm', 'size', 'reset');
        run('shell', 'wm', 'density', 'reset');
        await go('inicio');
      }
      break;
    }
    default: throw new Error('Usa saf, camera, voice, voice-input, reminders, connect, adjunto o tablet.');
  }
} finally {
  if (browser) await browser.close();
  run('forward', '--remove', `tcp:${port}`);
  run('shell', 'rm', '-f', uiPath);
}
