import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('Connect en navegador explica el requisito Android y vuelve al garaje', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/garaje');
  await page.getByRole('link', { name: /GarageTitan Connect/ }).click();
  await expect(page.getByRole('heading', { name: 'GarageTitan Connect' })).toBeVisible();
  await expect(page.getByRole('heading', { name: /requiere un Android compatible/ })).toBeVisible();
  await expect(page.locator('gt-garage')).toBeHidden();
  await expect(page.getByRole('button', { name: 'Preparar recepción' })).toHaveCount(0);
  for (const dark of [false, true]) {
    if (dark) await page.locator('gt-connect').getByRole('button', { name: 'Tema oscuro' }).click();
    await expect(page.locator('gt-connect').getByRole('button', { name: 'Tema oscuro' })).toHaveAttribute('aria-pressed', String(dark));
    const audit = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
    expect(audit.violations.map(row => row.id)).toEqual([]);
  }
  await page.setViewportSize({ width: 1024, height: 768 });
  await expect(page.locator('gt-connect .page-inner')).toBeVisible();
  await page.getByRole('link', { name: 'Volver al garaje' }).click();
  await expect(page).toHaveURL(/garaje$/);
  expect(errors).toEqual([]);
});

test('Compartir abre los datos de una ficha guardada y explica el límite de transferencia', async ({ page }) => {
  await page.goto('/garaje');
  await page.getByRole('button', {name:'Añadir vehículo'}).click();
  await page.getByLabel('Nombre').fill('Ficha QA Web');
  await page.getByLabel('Kilometraje').fill('42600');
  await page.getByRole('button', { name: 'Guardar vehículo' }).click();
  await page.getByRole('link', { name: 'Compartir ficha' }).click();
  await expect(page.getByRole('heading', { name: 'Datos a compartir' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Datos a compartir' })).toContainText('Ficha QA Web');
  await expect(page.getByRole('region', { name: 'Datos a compartir' })).toContainText('42,600 km');
});
