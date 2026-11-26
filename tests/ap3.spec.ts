import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { drag, hold, pinch } from './ap3-touch';

const targets = ['ion-card', 'ion-list', 'ion-refresher'];

async function vehicle(page: Page) {
  await page.goto('/garaje');
  await page.getByRole('button', {name:'Añadir vehículo'}).click();
  await page.getByLabel('Nombre').fill('Cobre QA');
  await page.getByLabel('Kilometraje').fill('42600');
  await page.getByRole('button', { name: 'Guardar vehículo' }).click();
  const row = page.getByRole('button', { name: 'Consultar Cobre QA' });
  await expect(row).toBeVisible();
  return row;
}

test.use({ hasTouch: true, isMobile: true });

test('tres interfaces hidratadas, CRUD de servicios y navegación lateral', async ({page}) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  const row = await vehicle(page);
  await expect(row).toBeVisible();
  for (const [route, screen, extra] of [
    ['garaje', 'gt-garage', 'ion-item-sliding'],
    ['servicios', 'gt-services', null],
    ['galeria', 'gt-gallery', null],
  ]) {
    await page.goto('/' + route);
    for (const tag of extra ? [...targets, extra] : targets)
      await expect(page.locator(`${screen} ${tag}.hydrated`).first()).toBeAttached();
  }
  const menu = page.locator('ion-menu');
  await page.locator('gt-gallery ion-menu-button').click();
  await expect(menu).toHaveClass(/show-menu/);
  await menu.getByRole('link', {name:'Servicios', exact:true}).click();
  await expect(page).toHaveURL(/servicios$/);
  await expect(menu).not.toHaveClass(/show-menu/);
  await page.getByRole('button',{name:'Nuevo servicio'}).click();
  const form = page.getByRole('dialog',{name:'Nuevo servicio'});
  await form.getByLabel('Vehículo').selectOption({label:'Cobre QA'});
  await form.getByLabel('Concepto').fill('Cambio de aceite QA');
  await form.getByLabel('Fecha', { exact: true }).fill('2026-11-22');
  await form.getByRole('button',{name:'Guardar servicio'}).click();
  await expect(page.getByRole('status')).toHaveText('Servicio guardado.');
  await page.reload();
  await expect(page.getByRole('heading',{name:'Cambio de aceite QA'})).toBeVisible();
  expect((await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze()).violations.map(v => v.id)).toEqual([]);
  expect(errors).toEqual([]);
});

test('Servicios desliza una fila, permite conservarla y persiste su eliminación al confirmar', async ({page, context}) => {
  await vehicle(page);
  await page.goto('/servicios');
  await page.getByRole('button', {name:'Nuevo servicio'}).click();
  const form = page.getByRole('dialog', {name:'Nuevo servicio'});
  await form.getByLabel('Vehículo').selectOption({label:'Cobre QA'});
  await form.getByLabel('Concepto').fill('Servicio temporal QA');
  await form.getByLabel('Fecha', { exact: true }).fill('2026-11-22');
  await form.getByRole('button', {name:'Guardar servicio'}).click();
  const row = page.locator('gt-services ion-item-sliding').filter({hasText:'Servicio temporal QA'});
  await expect(row).toBeVisible();
  const client = await context.newCDPSession(page);
  async function revealDelete() {
    const box = (await row.boundingBox())!;
    await drag(client, {x:box.x+box.width*.8,y:box.y+box.height*.35}, {x:-box.width*.57,y:0});
    await expect.poll(() => row.evaluate(el => (el as HTMLIonItemSlidingElement).getOpenAmount())).toBeGreaterThan(20);
    await row.locator('ion-item-option').click();
    await expect(row).not.toHaveClass(/item-sliding-closing|item-sliding-active-options-end/);
  }
  await revealDelete();
  await row.getByRole('button', {name:'Conservar servicio'}).click();
  await expect(row).toBeVisible();
  await revealDelete();
  await row.getByRole('button', {name:'Confirmar eliminación'}).click();
  await expect(page.getByRole('status')).toHaveText('Servicio eliminado.');
  await page.reload();
  await expect(page.getByText('Servicio temporal QA')).toHaveCount(0);
});

test('el gesto largo abre acciones; deslizamiento y confirmación eliminan una fila real', async ({page, context}) => {
  const row = await vehicle(page);
  await row.click();
  await expect(page).toHaveURL(/servicios\?vehiculo=/);
  await expect(page.getByRole('dialog', {name:'Acciones del vehículo'})).toHaveCount(0);
  await page.getByRole('link',{name:'Volver al garaje'}).click();
  const browser = await context.newCDPSession(page);
  await row.scrollIntoViewIfNeeded();
  await hold(browser, row);
  const dialog = page.getByRole('dialog',{name:'Acciones del vehículo'});
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button',{name:'Editar vehículo'}).click();
  const editor = page.getByRole('dialog', {name:'Editar vehículo'});
  await expect(editor.getByRole('button', {name:'Cerrar formulario'})).toBeFocused();
  await editor.getByLabel('Nombre').fill('Cambio descartado');
  await editor.getByRole('button', {name:'Cancelar edición'}).click();
  await expect(editor).toBeHidden();
  await expect(row).toContainText('Cobre QA');
  await row.scrollIntoViewIfNeeded();
  const box = (await row.boundingBox())!;
  const point = { x:box.x+box.width*.78, y:box.y+box.height*.5 };
  await drag(browser,point,{x:-box.width*.57,y:0});
  const sliding = page.locator('ion-item-sliding');
  expect(await sliding.evaluate(el => (el as HTMLIonItemSlidingElement).getOpenAmount())).toBeGreaterThan(20);
  await sliding.locator('ion-item-option').click();
  await page.getByRole('button',{name:'Conservar vehículo'}).click();
  await expect(row).toBeVisible();
  await expect(sliding).not.toHaveClass(/item-sliding-closing|item-sliding-active-options-end/);
  await drag(browser,point,{x:-box.width*.57,y:0});
  await sliding.locator('ion-item-option').click();
  await page.getByRole('button',{name:'Confirmar eliminación'}).click();
  await expect(row).toHaveCount(0);
  await page.reload();
  await expect(row).toHaveCount(0);
});

test('pull-to-refresh lee cambios persistidos y cierra el indicador Ionic', async ({page, context}) => {
  await vehicle(page);
  await page.reload();
  await expect(page.getByRole('heading',{name:'Mi garaje'})).toBeVisible();
  await page.evaluate(() => new Promise<void>((resolve, reject) => {
    const open = indexedDB.open('garagetitan-ionic');
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const tx = db.transaction('workspace', 'readwrite');
      const store = tx.objectStore('workspace');
      const read = store.get('current');
      read.onsuccess = () => {
        const snapshot = read.result;
        snapshot.data.vehicles[0].km = 43210;
        snapshot.revision++;
        store.put(snapshot, 'current');
      };
      tx.oncomplete = () => { db.close(); resolve(); };
      tx.onabort = () => { db.close(); reject(tx.error); };
    };
  }));
  await expect(page.getByText('42,600 km')).toBeVisible();
  await expect(page.locator('gt-garage ion-refresher.hydrated')).toBeAttached();
  const title = (await page.getByRole('heading', { name: 'Mi garaje' }).boundingBox())!;
  await drag(await context.newCDPSession(page), { x: title.x + title.width * .83, y: title.y + title.height / 2 }, {x:0,y:270});
  await expect(page.getByText('43,210 km')).toBeVisible();
  await expect(page.getByRole('status')).toContainText('actualizado desde el almacenamiento');
  await expect(page.locator('gt-garage ion-refresher')).not.toHaveClass(/refresher-refreshing|refresher-active/);
});

test('galería importa una imagen local, amplía y reduce con dos contactos', async ({page, context}) => {
  await vehicle(page);
  await page.goto('/galeria');
  await page.getByRole('button',{name:'Añadir foto'}).click();
  const form = page.getByRole('dialog', {name:'Añadir foto'});
  await form.getByLabel('Vehículo').selectOption({label:'Cobre QA'});
  await form.getByLabel('Título').fill('Inspección QA');
  await form.getByLabel('Imagen').setInputFiles('tests/fixtures/inspeccion-qa.png');
  await form.getByRole('button',{name:'Guardar foto'}).click();
  await expect(page.getByRole('status')).toHaveText('Foto guardada.');
  await page.reload();
  await expect(page.getByRole('button',{name:'Ampliar Inspección QA'})).toBeVisible();
  expect((await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze()).violations.map(v => v.id)).toEqual([]);
  await page.getByRole('button',{name:'Ampliar Inspección QA'}).click();
  const view = page.getByRole('dialog',{name:'Visor de fotografía'});
  const scale = view.locator('output');
  await expect(scale).toHaveText('100 %');
  const client = await context.newCDPSession(page);
  await pinch(client,view.locator('.ap3-photo-stage'),true);
  await expect(scale).toHaveText(/^(2\d\d|3\d\d) %$/);
  await pinch(client,view.locator('.ap3-photo-stage'),false);
  await expect(scale).toHaveText('100 %');
  await view.getByRole('button',{name:'Ampliar imagen'}).press('Enter');
  await expect(scale).toHaveText('150 %');
  await page.keyboard.press('Escape');
  await expect(view).toBeHidden();
});

test('split-pane en tablet, menú accesible y temas en las tres vistas', async ({page}) => {
  await vehicle(page);
  await page.setViewportSize({width:1024,height:768});
  for (const [route, heading] of [['garaje','Mi garaje'],['servicios','Servicios'],['galeria','Galería']]) {
    await page.goto('/' + route);
    await expect(page.locator('ion-split-pane')).toHaveClass(/split-pane-visible/);
    await expect(page.getByRole('heading',{name:heading,exact:true})).toBeVisible();
    await expect(page.getByRole('navigation',{name:'Navegación principal'})).toBeVisible();
    for (const dark of [false,true]) {
      const theme = page.getByRole('button',{name:'Tema oscuro'});
      if ((await theme.getAttribute('aria-pressed')) !== String(dark)) await theme.click();
      const result = await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();
      expect(result.violations.map(v => [v.id,v.nodes.map(n => n.target)]), route + ' ' + dark).toEqual([]);
    }
  }
});
