import { test, expect } from '@playwright/test';
import { applyCommand, emptyState, type State } from '../src/domain';

test('avisa al agotar la última bobina y ofrece añadirla a la compra', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  let state: State = { ...emptyState(), visualDemoInitialized: true };
  const filament = { id: 'yellow', brand: 'Bambu Lab', material: 'PLA', variant: 'Basic', name: 'Amarillo limón', distribution: 'unicolor' as const, colors: [{ hex: '#F6D82B', name: '' }], translucent: false, sample: false };
  state = applyCommand(state, { type: 'saveFilament', filament }, 'me');
  state = applyCommand(state, { type: 'createSpool', filamentId: filament.id, locationId: 'me', mounted: true, amount: '≤100 %' }, 'me');
  state = applyCommand(state, { type: 'createSpool', filamentId: filament.id, locationId: 'me', mounted: false, amount: '≤100 %' }, 'me');
  await page.addInitScript(data => localStorage.setItem('spoolio.demo.v1', JSON.stringify(data)), state);
  await page.goto('/');
  await page.getByRole('button', { name: 'Entrar como Mi perfil' }).click();
  await expect(page.locator('.spool-card')).toHaveCount(2);
  await page.locator('.spool-card').first().click();
  await page.getByRole('button', { name: 'Retirar bobina' }).click();
  await page.getByRole('button', { name: 'Confirmar retirada' }).click();
  await expect(page.getByText('No quedan existencias')).toHaveCount(0);
  await expect(page.locator('.spool-card')).toHaveCount(1);

  await page.getByRole('navigation').getByRole('button', { name: 'Catálogo' }).click();
  const card = page.locator('.catalog-card').filter({ has: page.getByRole('heading', { name: 'Amarillo limón' }) });
  await card.getByRole('button', { name: /Añadir .* a la compra/ }).click();
  await expect(card.locator('.catalog-cart-add')).toHaveClass(/is-in-cart/);
  expect(await card.locator('.catalog-cart-add svg').evaluate(svg => getComputedStyle(svg).color)).toBe(await page.evaluate(() => { const probe = document.createElement('span'); probe.style.color = 'var(--accent)'; document.body.append(probe); const color = getComputedStyle(probe).color; probe.remove(); return color; }));
  await page.getByRole('button', { name: 'Lista de la compra' }).click();
  await expect(page.locator('.shopping-item')).toContainText('En inventario: 1 bobina activa');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.getByRole('button', { name: 'Cerrar' }).click();

  await page.getByRole('navigation').getByRole('button', { name: 'Inventario' }).click();
  await page.locator('.spool-card').first().click();
  await page.getByRole('button', { name: 'Retirar bobina' }).click();
  await page.getByRole('button', { name: 'Confirmar retirada' }).click();
  await expect(page.getByText('No quedan existencias')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.getByRole('button', { name: 'Añadir a la cesta y retirar' }).click();
  await expect(page.locator('.spool-card')).toHaveCount(0);
  await page.getByRole('navigation').getByRole('button', { name: 'Catálogo' }).click();
  await page.getByRole('button', { name: 'Lista de la compra' }).click();
  await expect(page.locator('.shopping-quantity input')).toHaveValue('2');
  await expect(page.locator('.shopping-item')).toContainText('En inventario: 0 bobinas activas');
});

test('Configuración usa los colores neutros de cada tema', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Entrar como Mi perfil' }).click();
  await page.getByRole('button', { name: 'Configuración' }).click();
  for (const theme of ['dark', 'light']) {
    await expect(page.locator('html')).toHaveAttribute('data-section', '5');
    const colors = await page.evaluate(() => {
      const root = getComputedStyle(document.documentElement);
      return { ink: root.getPropertyValue('--ink').trim(), page: root.getPropertyValue('--page').trim(), title: getComputedStyle(document.querySelector('main header h1')!).color, panel: getComputedStyle(document.querySelector('.settings .panel')!).backgroundColor };
    });
    const expected = await page.evaluate(() => {
      const test = document.createElement('span'); document.body.append(test);
      test.style.color = 'var(--ink)'; const ink = getComputedStyle(test).color;
      test.style.backgroundColor = 'var(--page)'; const background = getComputedStyle(test).backgroundColor; test.remove();
      return { ink, background };
    });
    expect(colors.title).toBe(expected.ink);
    expect(colors.panel).toBe(expected.background);
    if (theme === 'dark') await page.getByRole('button', { name: 'Cambiar a modo claro' }).click();
  }
});

test('permite agotar la última bobina sin añadirla a la compra', async ({ page }) => {
  let state: State = { ...emptyState(), visualDemoInitialized: true };
  state = applyCommand(state, { type: 'saveFilament', filament: { id: 'red', brand: 'Bambu Lab', material: 'PLA', variant: 'Basic', name: 'Rojo', distribution: 'unicolor', colors: [{ hex: '#E43D3D', name: '' }], translucent: false, sample: false } }, 'me');
  state = applyCommand(state, { type: 'createSpool', filamentId: 'red', locationId: 'me', mounted: true, amount: '≤100 %' }, 'me');
  await page.addInitScript(data => localStorage.setItem('spoolio.demo.v1', JSON.stringify(data)), state);
  await page.goto('/');
  await page.getByRole('button', { name: 'Entrar como Mi perfil' }).click();
  await page.locator('.spool-card').click();
  await page.getByRole('button', { name: 'Retirar bobina' }).click();
  await page.getByRole('button', { name: 'Confirmar retirada' }).click();
  await page.getByRole('button', { name: 'Retirar sin añadir' }).click();
  await expect(page.locator('.spool-card')).toHaveCount(0);
  await page.getByRole('navigation').getByRole('button', { name: 'Catálogo' }).click();
  await page.getByRole('button', { name: 'Lista de la compra' }).click();
  await expect(page.locator('.shopping-item')).toHaveCount(0);
});
