import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

for (const [name, viewport] of [
  ['teléfono', { width: 360, height: 800 }],
  ['tableta', { width: 1280, height: 800 }],
] as const) {
  test(`AP4 presenta el estado y el aviso de red en ${name} en ambos temas`, async ({ page, context }) => {
    await page.setViewportSize(viewport);
    await page.goto('/configuracion');
    await expect(page.getByText('En línea', { exact: true })).toBeVisible();
    const dot = page.locator('gt-network-indicator .ap4-network > span');
    await expect(dot).toHaveCSS('background-color', 'rgb(0, 143, 71)');
    await page.getByRole('checkbox', { name: 'Activar laboratorio AP4' }).check();
    await expect(page.getByText('0 pendientes', { exact: true })).toBeVisible();
    await context.setOffline(true);
    await expect(page.getByText('Sin conexión', { exact: true })).toBeVisible();
    await expect(page.getByText('Estás sin conexión. Tus datos se guardarán localmente y se sincronizarán cuando recuperes la conexión')).toBeVisible();
    for (const dark of [false, true]) {
      if (dark) await page.getByRole('button', { name: 'Tema oscuro' }).click();
      await expect(dot).toHaveCSS('background-color', 'rgb(225, 38, 60)');
      const result = await new AxeBuilder({ page }).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();
      expect(result.violations.map(row => [row.id, row.nodes.map(node => node.target)])).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(viewport.width);
    }
    await context.setOffline(false);
    await expect(page.getByText('En línea', { exact: true })).toBeVisible();
    await expect(dot).toHaveCSS('background-color', 'rgb(0, 143, 71)');
  });
}
