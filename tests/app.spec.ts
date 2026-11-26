import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const names = ['Java', 'Kotlin', 'Python', 'JavaScript', 'C#'];
const definitions = ['bytecode', 'interoperar con Java', 'indentación', 'ECMAScript', 'genéricos'];

async function tab(page: Page, name: string, path: string) {
  await page.getByRole('tab', { name, exact: true }).click();
  await expect(page).toHaveURL(new RegExp(path + '$'));
  await expect(page.getByRole('tab', { name, exact: true })).toHaveAttribute('aria-selected', 'true');
}

test('perfil, catálogo y acordeones guardan correspondencia y navegan sin errores', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', entry => { if (entry.type() === 'error') errors.push(entry.text()); });
  await page.goto('/tabs/perfil');
  await expect(page.getByRole('heading', { name: 'Mi perfil' })).toBeVisible();
  await expect(page.getByRole('tab')).toHaveCount(3);
  const profile = page.locator('gt-profile ion-label');
  for (const text of ['Participante de demostración', 'Reservada', 'Programación de Dispositivos Móviles', 'UAPA']) {
    await expect(profile.filter({ hasText: text })).toBeVisible();
  }
  await expect(page.getByText('Trabajo individual')).toBeVisible();
  await page.screenshot({ path: 'evidence/perfil.png' });
  await tab(page, 'Lenguajes', 'lenguajes');
  await expect(page.locator('ion-item[data-language-row] h3')).toHaveText(names);
  await page.screenshot({ path: 'evidence/lenguajes.png' });
  await tab(page, 'Definiciones', 'definiciones');
  const headers = page.locator('ion-accordion ion-item[slot=header]');
  await expect(headers.locator('h3')).toHaveText(names);
  await expect(page.locator('ion-accordion.accordion-collapsed')).toHaveCount(5);
  await page.screenshot({ path: 'evidence/definiciones-cerradas.png' });
  for (const [index, word] of definitions.entries()) {
    const accordion = page.locator('ion-accordion').nth(index);
    const trigger = accordion.getByRole('button');
    await trigger.click();
    await expect(trigger).toHaveAttribute('aria-expanded', 'true');
    await expect(accordion.locator('[slot=content]')).toContainText(word);
    await expect(accordion.locator('[slot=content]')).toBeVisible();
    if (index === 0) await page.screenshot({ path: 'evidence/definiciones-abiertas.png' });
    await trigger.click();
    await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  }
  await headers.first().click();
  await headers.nth(1).click();
  await expect(page.locator('ion-accordion.accordion-expanded')).toHaveCount(1);
  await expect(headers.nth(1).getByRole('button')).toHaveAttribute('aria-expanded', 'true');
  await tab(page, 'Perfil', 'perfil');
  await tab(page, 'Definiciones', 'definiciones');
  await expect(headers).toHaveCount(5);
  await page.goto('/ruta-no-existente');
  await expect(page).toHaveURL(/\/inicio$/);
  expect(errors).toEqual([]);
});

test('recorrido por teclado, estado accesible y contraste en ambos temas', async ({ page }) => {
  await page.goto('/tabs/perfil');
  await expect(page.getByRole('heading', { name: 'Mi perfil' })).toBeVisible();
  const definitionTab = page.getByRole('tab', { name: 'Definiciones' });
  for (let step = 0; step < 12 && !(await definitionTab.evaluate(el => el.matches(':focus'))); step++) {
    await page.keyboard.press('Tab');
  }
  await expect(definitionTab).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/definiciones$/);
  const trigger = page.locator('ion-accordion').first().getByRole('button');
  await page.keyboard.press('Tab');
  for (let step = 0; step < 12 && !(await trigger.evaluate(el => el.matches(':focus'))); step++) {
    await page.keyboard.press('Tab');
  }
  await expect(trigger).toBeFocused();
  await page.keyboard.press('Space');
  await expect(trigger).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('Enter');
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  for (const [path, heading] of [
    ['/tabs/perfil', 'Mi perfil'],
    ['/tabs/lenguajes', 'Lenguajes'],
    ['/tabs/definiciones', 'Definiciones'],
    ['/garaje', 'Mi garaje'],
  ]) {
    await page.goto(path);
    await expect(page.getByRole('heading', { name: heading, exact: true })).toBeVisible();
    if (heading === 'Definiciones') {
      await trigger.click();
      await expect(trigger).toHaveAttribute('aria-expanded', 'true');
    }
    for (const dark of [false, true]) {
      const theme = page.getByRole('button', { name: 'Tema oscuro' });
      if ((await theme.getAttribute('aria-pressed')) !== String(dark)) await theme.click();
      await expect(theme).toHaveAttribute('aria-pressed', String(dark));
      if (dark) await expect(page.locator('html')).toHaveClass(/ion-palette-dark/);
      else await expect(page.locator('html')).not.toHaveClass(/ion-palette-dark/);
      const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
      expect(result.violations.map(v => ({ id: v.id, nodes: v.nodes.map(n => n.target) })), `${heading}, tema ${dark ? 'oscuro' : 'claro'}`).toEqual([]);
    }
    if (heading === 'Definiciones') await page.screenshot({ path: 'evidence/definiciones-oscuro.png' });
  }
  await page.reload();
  await expect(page.locator('html')).toHaveClass(/ion-palette-dark/);
});

test('el contenido conserva ancho, foco y desplazamiento con texto ampliado y tableta', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 720 });
  await page.goto('/tabs/lenguajes');
  await page.addStyleTag({ content: 'html {font-size: 200%}' });
  await expect(page.getByRole('heading', { name: 'Lenguajes', exact: true })).toBeVisible();
  await expect(page.locator('ion-item[data-language-row] h3')).toHaveText(names);
  const themeButton = await page.getByRole('button', { name: 'Tema oscuro' }).boundingBox();
  expect(themeButton!.x + themeButton!.width).toBeLessThanOrEqual(360);
  const last = page.locator('ion-item[data-language-row]').last();
  await last.scrollIntoViewIfNeeded();
  await expect(last).toBeInViewport();
  const overflow = await page.locator('gt-languages ion-content').evaluate(async el => {
    const scroll = await (el as HTMLElement & { getScrollElement(): Promise<HTMLElement> }).getScrollElement();
    return scroll.scrollWidth - scroll.clientWidth;
  });
  expect(overflow).toBeLessThanOrEqual(1);
  expect((await page.getByRole('tab', { name: 'Lenguajes' }).boundingBox())!.height).toBeGreaterThanOrEqual(48);
  await page.screenshot({ path: 'evidence/fuente-200.png' });
  await tab(page, 'Definiciones', 'definiciones');
  const lastAccordion = page.locator('ion-accordion').last();
  await lastAccordion.getByRole('button').click();
  await expect(lastAccordion.getByRole('button')).toHaveAttribute('aria-expanded', 'true');
  await lastAccordion.locator('[slot=content]').scrollIntoViewIfNeeded();
  await expect(lastAccordion.locator('[slot=content]')).toBeInViewport();
  await tab(page, 'Lenguajes', 'lenguajes');
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.reload();
  await expect(page.locator('gt-languages .page-inner')).toBeVisible();
  expect((await page.locator('gt-languages .page-inner').boundingBox())!.width).toBeLessThanOrEqual(900);
  await page.screenshot({ path: 'evidence/tableta.png' });
});

test('garaje secundario crea, edita y elimina con persistencia y confirmación', async ({ page }) => {
  await page.goto('/tabs/perfil');
  await page.getByRole('link', { name: /Mi garaje/ }).click();
  await expect(page).toHaveURL(/\/garaje$/);
  await expect(page.getByRole('tab')).toHaveCount(0);
  await expect(page.getByText('Añade tu primer vehículo para iniciar el registro.')).toBeVisible();
  await page.getByRole('button', {name:'Añadir vehículo'}).click();
  await page.getByLabel('Nombre').fill('Ford Escape de prueba');
  await page.getByLabel('Kilometraje').fill('178450');
  await page.getByRole('button', { name: 'Guardar vehículo' }).click();
  await expect(page.getByRole('status')).toHaveText('Vehículo guardado.');
  await page.reload();
  const record = page.locator('.ap3-record').filter({ hasText: 'Ford Escape de prueba' });
  await expect(record).toContainText('178,450 km');
  await record.getByRole('button', { name: 'Editar' }).click();
  await page.getByLabel('Kilometraje').fill('180000');
  await page.getByRole('button', { name: 'Guardar vehículo' }).click();
  await expect(record).toContainText('180,000 km');
  await record.getByRole('button', { name: 'Eliminar' }).click();
  await record.getByRole('button', { name: 'Conservar vehículo' }).click();
  await expect(record).toBeVisible();
  await record.getByRole('button', { name: 'Eliminar' }).click();
  await record.getByRole('button', { name: 'Confirmar eliminación' }).click();
  await expect(record).toHaveCount(0);
  await page.getByRole('link', { name: 'Volver al inicio' }).click();
  await expect(page).toHaveURL(/inicio$/);
});

test('un garaje ilegible conserva los datos originales y avisa', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('garagetitan-ionic-vehicles-v1', 'dato ilegible'));
  await page.goto('/garaje');
  await expect(page.getByRole('alert')).toHaveText(/Los datos originales se conservaron/);
  await expect(page.getByRole('button', { name: 'Guardar vehículo' })).toHaveCount(0);
  expect(await page.evaluate(() => localStorage.getItem('garagetitan-ionic-vehicles-v1'))).toBe('dato ilegible');
});
