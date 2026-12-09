import { test, expect } from '@playwright/test';

test('segunda etiqueta repetida se rechaza; una conocida abre su ficha sin asociar la nueva', async ({ page }) => {
  await page.route('**/src/nfc.ts', route => route.fulfill({ contentType: 'application/javascript', body: `
    export const nativeNfc = true;
    let calls = 0;
    export async function scanUid() { return ['04CC0001', '04CC0001', '04CC0002', '04CC0001'][calls++]; }
    export async function cancelNfc() {}
  ` }));
  await page.goto('/');
  await page.getByRole('button', { name: 'Entrar como Mi perfil' }).click();
  const scan = page.getByRole('navigation').getByRole('button', { name: 'Escanear', exact: true });
  await scan.click();
  await page.getByRole('button', { name: 'Escanear la otra etiqueta' }).click();
  await expect(page.getByRole('alert')).toContainText('Es la misma etiqueta');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.getByRole('button', { name: 'Añadir bobina con una etiqueta' }).click();
  await expect(page.getByRole('dialog')).toContainText('04CC0001');
  await page.locator('.filament-options button').first().click();
  await page.getByRole('button', { name: 'Guardar bobina', exact: true }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await scan.click();
  await page.getByRole('button', { name: 'Escanear la otra etiqueta' }).click();
  await expect(page.getByRole('heading', { name: 'Ficha de bobina' })).toBeVisible();
  await expect(page.locator('.detail')).toContainText('04CC0001');
  await expect(page.locator('.detail')).not.toContainText('04CC0002');
});

test('preview temporal, formularios y acciones accesibles en móvil', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/?nfcPreview=1');
  await page.getByRole('button', { name: 'Entrar como Mi perfil' }).click();
  await page.getByRole('navigation').getByRole('button', { name: 'Escanear', exact: true }).click();
  await page.getByRole('button', { name: 'Simular etiqueta nueva' }).click();
  await expect(page.locator('.new-tag-actions button')).toHaveCount(2);
  await page.screenshot({ path: 'test-results/new-tag-preview.png', fullPage: true });
  await page.getByRole('button', { name: 'Escanear la otra etiqueta' }).click();
  await expect(page.locator('dialog .nfc-registration code')).toHaveCount(2);
  await expect(page.getByRole('button', { name: 'Crear un filamento nuevo' })).toHaveCount(0);
  const list = page.locator('.filament-options');
  await expect(list).toHaveCSS('overflow-y', 'scroll');
  expect(await list.evaluate(el => el.scrollHeight > el.clientHeight)).toBe(true);
  const scrollbar = page.getByRole('scrollbar', { name: 'Desplazar filamentos' });
  await expect(scrollbar).toBeVisible();
  await scrollbar.focus();
  await scrollbar.press('End');
  await expect.poll(() => list.evaluate(el => el.scrollTop)).toBeGreaterThan(0);
  await scrollbar.press('Home');
  await page.locator('.filament-options button').first().click();
  await expect(page.getByRole('button', { name: 'Guardar bobina', exact: true })).toHaveText('');
  await page.screenshot({ path: 'test-results/spool-form-preview.png', fullPage: true });
  await page.getByRole('button', { name: 'Guardar bobina', exact: true }).scrollIntoViewIfNeeded();
  await page.screenshot({ path: 'test-results/spool-save-preview.png', fullPage: true });
  await page.getByRole('button', { name: 'Guardar bobina', exact: true }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.getByRole('navigation').getByRole('button', { name: 'Escanear', exact: true }).click();
  await page.getByRole('button', { name: 'Simular etiqueta conocida' }).click();
  await expect(page.getByRole('heading', { name: 'Ficha de bobina' })).toBeVisible();
  await page.getByRole('navigation').getByRole('button', { name: 'Catálogo', exact: true }).click();
  await page.getByRole('button', { name: 'Añadir filamento', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Guardar filamento' })).toHaveText('');
  await page.screenshot({ path: 'test-results/filament-form-preview.png', fullPage: true });
  await page.getByRole('button', { name: 'Volver atrás' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.goto('/');
  await page.getByRole('button', { name: 'Entrar como Mi perfil' }).click();
  await page.getByRole('navigation').getByRole('button', { name: 'Escanear', exact: true }).click();
  await expect(page.locator('.nfc-preview-tools')).toHaveCount(0);
});
// Test-only bridge replacement. This verifies the UI; it does not validate radio hardware.
test('alta con dos etiquetas y consulta posterior por NFC', async ({ page }) => {
  await page.route('**/src/nfc.ts', route => route.fulfill({ contentType: 'application/javascript', body: `
    export const nativeNfc = true;
    let calls = 0;
    export async function scanUid() { return ['04AB0021', '04AB0022', '04AB0021'][calls++]; }
    export async function cancelNfc() {}
  ` }));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Entrar como Mi perfil' }).click();
  await page.getByRole('navigation').getByRole('button', { name: 'Escanear', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Etiqueta nueva' })).toBeVisible();
  await page.getByRole('button', { name: 'Escanear la otra etiqueta' }).click();
  await page.locator('.filament-options button').first().click();

  await expect(page.locator('dialog')).toContainText('04AB0022');
  await page.getByRole('button', { name: 'Guardar bobina', exact: true }).click();
  await expect(page.locator('dialog')).toHaveCount(0);
  await page.getByRole('navigation').getByRole('button', { name: 'Escanear', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Ficha de bobina' })).toBeVisible();
  await expect(page.getByRole('navigation').getByRole('button', { name: 'Inventario', exact: true })).toHaveAttribute('aria-current', 'page');
  await expect(page.locator('.detail')).toContainText('04AB0021');
  await expect(page.locator('.detail')).toContainText('04AB0022');
  await page.reload();
  await page.getByRole('button', { name: 'Entrar como Mi perfil' }).click();
  await page.getByRole('navigation').getByRole('button', { name: 'Escanear', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Ficha de bobina' })).toBeVisible();
  await page.screenshot({ path: 'test-results/nfc-linked-spool.png', fullPage: true });
});

test('escaneo inicia lectura y cambiar a inventario la cancela', async ({ page }) => {
  await page.route('**/src/nfc.ts', route => route.fulfill({ contentType: 'application/javascript', body: `
    export const nativeNfc = true;
    let rejectRead;
    export function scanUid() { window.nfcStarted = true; return new Promise((_, reject) => { rejectRead = reject; }); }
    export async function cancelNfc() { window.nfcCancelled = true; rejectRead?.(new Error('Cancelada')); }
  ` }));
  await page.goto('/');
  await page.getByRole('button', { name: 'Entrar como Mi perfil' }).click();
  await page.getByRole('navigation').getByRole('button', { name: 'Escanear', exact: true }).click();
  await expect(page.locator('.nfc-radar')).toHaveClass(/is-reading/);
  await expect(page.getByRole('status')).toContainText('Buscando etiqueta NFC');
  await expect(page.locator('.nfc-radar-control button')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Añadir manualmente' })).toHaveCount(0);
  await page.getByRole('navigation').getByRole('button', { name: 'Inventario', exact: true }).click();
  await page.getByRole('button', { name: 'Añadir bobina', exact: true }).click();
  await expect(page.locator('dialog')).toBeVisible();
  await expect.poll(() => page.evaluate(() => (window as unknown as { nfcCancelled: boolean }).nfcCancelled)).toBe(true);
  await expect(page.locator('.nfc-radar')).toHaveCount(0);
});

test('NFC fallido ofrece reintento y oculta el botón al volver a leer', async ({ page }) => {
  await page.route('**/src/nfc.ts', route => route.fulfill({ contentType: 'application/javascript', body: `
    export const nativeNfc = true;
    let calls = 0;
    export function scanUid() {
      if (++calls === 1) return Promise.reject(new Error('Activa NFC para leer etiquetas.'));
      return new Promise(() => {});
    }
    export async function cancelNfc() {}
  ` }));
  await page.goto('/');
  await page.getByRole('button', { name: 'Entrar como Mi perfil' }).click();
  await page.getByRole('navigation').getByRole('button', { name: 'Escanear', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('Activa NFC');
  await page.getByRole('button', { name: 'Volver a intentar' }).click();
  await expect(page.getByRole('status')).toContainText('Buscando etiqueta NFC');
  await expect(page.locator('.nfc-radar-control button')).toHaveCount(0);
  await expect(page.getByRole('alert')).toHaveCount(0);
});
