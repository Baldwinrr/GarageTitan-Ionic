import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { readFile } from 'node:fs/promises';
import { PDFDocument } from 'pdf-lib';
import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate';

async function sample(page: Page) {
  await page.goto('/configuracion');
  await page.getByRole('button', { name: 'Cargar datos de presentación' }).click();
  await expect(page.getByRole('status')).toHaveText('Datos de presentación cargados.');
}

test('catálogo de presentación, panel, filtros y persistencia con datos reales de la rama', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', entry => { if (entry.type() === 'error') errors.push(entry.text()); });
  await page.goto('/');
  await expect(page).toHaveURL(/inicio$/);
  await sample(page);
  await page.goto('/inicio');
  await expect(page.getByRole('heading', { name: 'Toyota RAV4 Hybrid 2019' })).toBeVisible();
  await page.getByLabel('Seleccionar vehículo principal').selectOption({ label: 'Hyundai Tucson 2019' });
  await expect(page.getByRole('status')).toHaveText('Vehículo principal guardado.');
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Hyundai Tucson 2019' })).toBeVisible();
  await page.screenshot({ path: 'evidence/evolucion-inicio-web.png' });
  await page.goto('/garaje');
  await expect(page.locator('ion-card.ap3-record')).toHaveCount(10);
  const rav4 = page.locator('ion-card.ap3-record').filter({ hasText: 'Toyota RAV4 Hybrid 2019' });
  await rav4.getByRole('button', { name: 'Archivar' }).click();
  await expect(page.locator('ion-card.ap3-record')).toHaveCount(9);
  await page.getByLabel('Vehículos', { exact: true }).selectOption('true');
  await expect(rav4).toBeVisible();
  await rav4.getByRole('button', { name: 'Reactivar' }).click();
  await expect(rav4).toHaveCount(0);
  await page.goto('/servicios');
  await expect(page.locator('.ap3-service-record')).toHaveCount(13);
  await page.getByText('Filtrar historial', { exact: true }).click();
  await page.getByLabel('Buscar', { exact: true }).fill('pastillas');
  await expect(page.locator('.ap3-service-record')).toHaveCount(1);
  await page.getByRole('button', { name: /Detalles de Reemplazo de pastillas/ }).click();
  await expect(page.getByRole('dialog', { name: 'Detalle del servicio' })).toContainText('Centro automotriz Santiago Oeste');
  await page.getByRole('button', { name: 'Cerrar', exact: true }).click();
  await page.goto('/galeria');
  await expect(page.locator('.ap3-photo-card')).toHaveCount(10);
  await page.goto('/combustible');
  await expect(page.locator('.workspace-card')).toHaveCount(30);
  await page.getByLabel('Vehículo', { exact: true }).selectOption({ label: 'Toyota RAV4 Hybrid 2019' });
  await expect(page.locator('.workspace-card')).toHaveCount(3);
  await page.goto('/gastos');
  await page.getByLabel('Período').selectOption('all');
  await expect(page.getByText(/L\/100 km/)).toHaveCount(10);
  await page.goto('/planes');
  await expect(page.locator('.workspace-card')).toHaveCount(10);
  await expect(page.getByText(/Próximo|Vencido/).first()).toBeVisible();
  await page.goto('/documentos');
  await expect(page.locator('.workspace-card')).toHaveCount(10);
  await expect(page.getByRole('button', { name: 'Abrir Ficha de control vehicular.pdf' })).toHaveCount(10);
  expect(errors).toEqual([]);
});

test('ZIP y PDF reales, cancelación, corrupción y restauración de fotos, adjunto y preferencia', async ({ page }, info) => {
  await sample(page);
  await page.goto('/documentos');
  const card = page.locator('.workspace-card').filter({ hasText: 'Toyota RAV4 Hybrid 2019' });
  const pdf = await PDFDocument.create();
  pdf.addPage();
  const bytes = await pdf.save();
  await card.locator('input[type=file]').setInputFiles({ name: 'Comprobante.pdf', mimeType: 'application/pdf', buffer: Buffer.from(bytes) });
  await expect(card.getByRole('button', { name: 'Abrir Comprobante.pdf' })).toBeVisible();
  await page.goto('/configuracion');
  await page.getByLabel('Tema', { exact: true }).selectOption('dark');
  await expect(page.locator('html')).toHaveClass(/ion-palette-dark/);
  const downloadZip = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Exportar ZIP' }).click();
  await expect(page.getByRole('status')).toHaveText('Respaldo ZIP guardado.');
  const zipPath = info.outputPath('garagetitan.zip');
  await (await downloadZip).saveAs(zipPath);
  expect((await readFile(zipPath)).subarray(0, 2).toString()).toBe('PK');
  const downloadPdf = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Guardar PDF' }).click();
  const pdfPath = info.outputPath('historial.pdf');
  await (await downloadPdf).saveAs(pdfPath);
  const result = await PDFDocument.load(await readFile(pdfPath));
  expect(result.getTitle()).toContain('Historial de mantenimiento');
  expect(result.getPageCount()).toBeGreaterThanOrEqual(1);
  const input = page.locator('gt-settings input[type=file]');
  await input.setInputFiles({ name: 'invalido.zip', mimeType: 'application/zip', buffer: Buffer.from('PK archivo roto') });
  await expect(page.getByRole('status')).toContainText('No se pudo abrir el ZIP.');
  await expect(page.getByRole('dialog', { name: 'Confirmar restauración' })).toHaveCount(0);
  const tampered = unzipSync(await readFile(zipPath));
  const payload = JSON.parse(strFromU8(tampered['data.json']!));
  payload.vehicles[0].name = payload.vehicles[0].name.replace(/^./, 'F');
  tampered['data.json'] = strToU8(JSON.stringify(payload));
  await input.setInputFiles({ name: 'alterado.zip', mimeType: 'application/zip', buffer: Buffer.from(zipSync(tampered)) });
  await expect(page.getByRole('status')).toContainText('SHA-256 no coincide');
  await page.getByLabel('Tema', { exact: true }).selectOption('light');
  await expect(page.locator('html')).not.toHaveClass(/ion-palette-dark/);
  await input.setInputFiles(zipPath);
  const dialog = page.getByRole('dialog', { name: 'Confirmar restauración' });
  await expect(dialog).toContainText('10 vehículos, 13 servicios, 30 repostajes, 10 fotos y 11 adjuntos');
  await dialog.getByRole('button', { name: 'Cancelar' }).click();
  await expect(page.locator('html')).not.toHaveClass(/ion-palette-dark/);
  await input.setInputFiles(zipPath);
  await dialog.getByRole('button', { name: 'Restaurar datos' }).click();
  await expect(page.getByRole('status')).toHaveText('Copia restaurada.');
  await page.reload();
  await expect(page.locator('html')).toHaveClass(/ion-palette-dark/);
  await page.goto('/galeria');
  await expect(page.locator('.ap3-photo-card')).toHaveCount(10);
  await page.goto('/documentos');
  const download = page.waitForEvent('download');
  await card.getByRole('button', { name: 'Abrir Comprobante.pdf' }).click();
  const attachmentPath = info.outputPath('comprobante.pdf');
  await (await download).saveAs(attachmentPath);
  expect(await readFile(attachmentPath)).toEqual(Buffer.from(bytes));
});

test('alta, edición y eliminación de combustible, planes y documentos conservan integridad', async ({ page }) => {
  await sample(page);
  await page.goto('/combustible');
  await page.getByRole('button', { name: 'Añadir repostaje' }).click();
  let editor = page.getByRole('dialog');
  await editor.getByLabel('Kilometraje').fill('96500');
  await editor.getByLabel('Litros').fill('32,125');
  await editor.getByLabel('Importe en pesos (RD$)').fill('2500,50');
  await editor.getByLabel('Estación').fill('Avenida 27 de Febrero');
  await editor.getByRole('button', { name: 'Guardar repostaje' }).click();
  await expect(page.getByRole('heading', { name: 'Avenida 27 de Febrero' })).toBeVisible();
  await page.getByRole('button', { name: 'Editar Avenida 27 de Febrero' }).click();
  await editor.getByLabel('Kilometraje').fill('1');
  await editor.getByRole('button', { name: 'Guardar repostaje' }).click();
  await expect(editor.getByRole('alert')).toContainText('secuencia histórica');
  await editor.getByLabel('Kilometraje').fill('96510');
  await editor.getByRole('button', { name: 'Guardar repostaje' }).click();
  await expect(page.getByText(/96[,.]510 km/)).toBeVisible();
  await page.getByRole('button', { name: 'Eliminar Avenida 27 de Febrero' }).click();
  await page.getByRole('button', { name: 'Confirmar eliminación' }).click();
  await expect(page.getByRole('heading', { name: 'Avenida 27 de Febrero' })).toHaveCount(0);
  for (const [path, kind, heading, titleInput, fields] of [
    ['/planes', 'plan', 'Revisión anual de batería', 'Nombre del plan', [['Cada cuántos meses', '12']]],
    ['/documentos', 'documento', 'Comprobante de renovación', 'Nombre del documento', []],
  ] as const) {
    await page.goto(path);
    await page.getByRole('button', { name: 'Añadir ' + kind }).click();
    editor = page.getByRole('dialog');
    await editor.getByLabel(titleInput).fill(heading);
    for (const [name, value] of fields) await editor.getByLabel(name).fill(value);
    await editor.getByRole('button', { name: 'Guardar ' + kind }).click();
    await expect(page.getByRole('heading', { name: heading })).toBeVisible();
    await page.getByRole('button', { name: 'Editar ' + heading }).click();
    await editor.getByLabel(titleInput).fill(heading + ' actualizado');
    await editor.getByRole('button', { name: 'Guardar ' + kind }).click();
    await expect(page.getByRole('heading', { name: heading + ' actualizado' })).toBeVisible();
    await page.getByRole('button', { name: 'Eliminar ' + heading + ' actualizado' }).click();
    await page.getByRole('button', { name: 'Confirmar eliminación' }).click();
    await expect(page.getByRole('heading', { name: heading + ' actualizado' })).toHaveCount(0);
  }
});

test('migración de AP3 conserva originales y una actualización concurrente se refleja al recargar', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('garagetitan-ionic-vehicles-v1', JSON.stringify([{ id: 'ap3-legacy', name: 'Mazda CX-5', km: 85670 }]));
    localStorage.setItem('garagetitan-ionic-workshop-v1', JSON.stringify({
      services: [{ id: 's', vehicleId: 'ap3-legacy', title: 'Cambio de batería', date: '2026-04-04' }], photos: [],
    }));
    localStorage.setItem('garagetitan-ionic-theme', 'dark');
  });
  await page.goto('/garaje');
  await expect(page.getByRole('button', { name: 'Consultar Mazda CX-5' })).toBeVisible();
  await expect(page.locator('html')).toHaveClass(/ion-palette-dark/);
  await page.getByRole('button', { name: 'Editar', exact: true }).click();
  await page.getByLabel('Marca').fill('Mazda');
  const odometer = page.getByRole('dialog').getByLabel('Kilometraje');
  await expect(odometer).toHaveValue('85670');
  await odometer.press('ControlOrMeta+a');
  await odometer.press('Backspace');
  await odometer.fill('86000');
  await expect(odometer).toHaveValue('86000');
  await page.getByRole('button', { name: 'Guardar vehículo' }).click();
  await expect(page.getByText('86,000 km')).toBeVisible();
  await page.reload();
  await expect(page.getByText('86,000 km')).toBeVisible();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('garagetitan-ionic-vehicles-v1')!)[0].km)).toBe(85670);
  await page.getByRole('button', { name: 'Consultar Mazda CX-5' }).click();
  await expect(page.getByRole('heading', { name: 'Cambio de batería' })).toBeVisible();
});

test('diseño de los módulos nuevos con axe y tableta sin desbordamiento horizontal', async ({ page }) => {
  await sample(page);
  for (const route of ['inicio', 'combustible', 'gastos', 'planes', 'documentos', 'configuracion']) {
    await page.goto('/' + route);
    await expect(page.locator('h1')).toBeVisible();
    for (const dark of [false, true]) {
      const theme = page.getByRole('button', { name: 'Tema oscuro' });
      if ((await theme.getAttribute('aria-pressed')) !== String(dark)) await theme.click();
      await expect(theme).toHaveAttribute('aria-pressed', String(dark));
      const scan = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
      expect(scan.violations.map(row => ({ id: row.id, targets: row.nodes.map(node => node.target) })), route + ' tema oscuro ' + dark).toEqual([]);
    }
  }
  await page.setViewportSize({ width: 1180, height: 800 });
  await page.goto('/inicio');
  const menu = page.getByRole('navigation', { name: 'Navegación principal' });
  await menu.getByRole('link', { name: 'Planes de mantenimiento' }).click();
  await expect(menu).toBeVisible();
  await expect(page.locator('ion-split-pane')).toHaveClass(/split-pane-visible/);
  await page.screenshot({ path: 'evidence/evolucion-tableta-web.png' });
  await page.setViewportSize({ width: 360, height: 720 });
  await page.goto('/documentos');
  await page.addStyleTag({ content: 'html { font-size: 200% }' });
  const overflow = await page.locator('gt-vehicle-log gt-frame ion-content').evaluate(async element => {
    const scroll = await (element as HTMLIonContentElement).getScrollElement();
    return scroll.scrollWidth - scroll.clientWidth;
  });
  expect(overflow).toBeLessThanOrEqual(1);
});

test('los gastos por categoría usan el intervalo seleccionado y el historial conserva el anual', async ({ page }) => {
  await sample(page);
  await page.goto('/gastos');
  await page.getByLabel('Mes de referencia').fill('1990-01');
  await expect(page.getByText('No hay gastos por categoría para este período.')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Gastos por mes · 1990' })).toBeVisible();
  await page.getByLabel('Período').selectOption('all');
  await expect(page.getByText('No hay gastos por categoría para este período.')).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Gastos por mes · 1990' })).toBeVisible();
});

test('un formulario abierto no sobrescribe una edición guardada en otra ventana', async ({ page, context }) => {
  await sample(page);
  await page.goto('/garaje');
  const initial = page.locator('.ap3-record').filter({ hasText: 'Toyota RAV4 Hybrid 2019' });
  await initial.getByRole('button', { name: 'Editar', exact: true }).click();
  const local = page.getByRole('dialog', { name: 'Editar vehículo' });
  await local.getByLabel('Nombre').fill('Edición antigua');
  const second = await context.newPage();
  await second.goto('/garaje');
  await second.locator('.ap3-record').filter({ hasText: 'Toyota RAV4 Hybrid 2019' }).getByRole('button', { name: 'Editar', exact: true }).click();
  await second.getByRole('dialog').getByLabel('Nombre').fill('Toyota RAV4 Touring 2019');
  await second.getByRole('button', { name: 'Guardar vehículo' }).click();
  await expect(second.getByText('Vehículo guardado.')).toBeVisible();
  await local.getByRole('button', { name: 'Guardar vehículo' }).click();
  await expect(local.getByRole('alert')).toContainText('Los datos cambiaron');
  await local.getByRole('button', { name: 'Cancelar edición' }).click();
  await page.reload();
  await expect(page.getByRole('button', { name: 'Consultar Toyota RAV4 Touring 2019' })).toBeVisible();
});
