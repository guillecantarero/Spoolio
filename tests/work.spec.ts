import { test, expect } from '@playwright/test';

test('navegación, indicador NFC y filtro en ambas vistas', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Entrar como Mi perfil' }).click();
  await expect(page.locator('.spool-card')).toHaveCount(30);
  await page.evaluate(() => { const data = JSON.parse(localStorage.getItem('spoolio.demo.v1')!); data.spools.find((s: { locationId: string }) => s.locationId === 'me').nfcUids = ['04ABCC']; localStorage.setItem('spoolio.demo.v1', JSON.stringify(data)); });
  await page.reload();
  await page.getByRole('button', { name: 'Entrar como Mi perfil' }).click();
  await expect(page.getByRole('img', { name: 'Sin etiqueta NFC', exact: true })).toHaveCount(29);
  for (const tab of ['Inventario', 'Mis bobinas']) {
    await page.getByRole('navigation').getByRole('button', { name: tab, exact: true }).click();
    await page.getByLabel('Filtrar por NFC', { exact: true }).selectOption('with');
    await expect(page.locator('.spool-card')).toHaveCount(1);
    await expect(page.locator('.missing-nfc')).toHaveCount(0);
    await page.getByLabel('Filtrar por NFC', { exact: true }).selectOption('without');
    await expect(page.locator('.spool-card')).toHaveCount(tab === 'Inventario' ? 29 : 9);
  }
  await page.screenshot({ path: 'test-results/work-nfc-filter.png', fullPage: true });
  await expect(page.getByRole('navigation').getByRole('button', { name: 'Configuración' })).toHaveCount(0);
  for (const tab of ['Mis bobinas', 'Inventario', 'Catálogo', 'Pedidos']) {
    await page.getByRole('navigation').getByRole('button', { name: tab, exact: true }).click();
    await page.getByRole('button', { name: 'Configuración', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Configuración', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Volver de configuración' }).click();
    await expect(page.getByRole('heading', { name: tab, exact: true })).toBeVisible();
  }
  await page.getByRole('navigation').getByRole('button', { name: 'Escanear', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Configuración', exact: true })).toHaveCount(0);
});

test('calculadora, pedido persistente, edición e historial', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Entrar como Mi perfil' }).click();
  await page.getByRole('navigation').getByRole('button', { name: 'Pedidos', exact: true }).click();
  await page.getByRole('button', { name: 'Calculadora', exact: true }).click();
  await page.getByLabel('Piezas del lote', { exact: true }).fill('5');
  await page.getByLabel('Filamento total (g)', { exact: true }).fill('250');
  await page.getByLabel('Filamento (€/kg)', { exact: true }).fill('20');
  await page.getByLabel('Impresión total (h)', { exact: true }).fill('10');
  await page.getByLabel('Potencia media (W)', { exact: true }).fill('100');
  await page.getByLabel('Electricidad (€/kWh)', { exact: true }).fill('0.3');
  await page.getByLabel('Uso de máquina (€/h)', { exact: true }).fill('0.5');
  await page.getByLabel('Trabajo manual total (h)', { exact: true }).fill('0.5');
  await page.getByLabel('Trabajo manual (€/h)', { exact: true }).fill('12');
  await page.getByLabel('Otros costes del lote (€)', { exact: true }).fill('2');
  await expect(page.locator('.cost-result')).toContainText('18,30');
  await expect(page.locator('.cost-result')).toContainText('3,66');
  await page.screenshot({ path: 'test-results/work-calculator.png', fullPage: true });
  await page.getByRole('button', { name: 'Crear pedido con este coste' }).click();
  await expect(page.getByLabel('Coste total estimado (€)', { exact: true })).toHaveValue('18.3');
  await page.getByLabel('Descripción del pedido').fill('Soportes de pared');
  await page.getByLabel('Para quién', { exact: true }).fill('Ana');
  await page.getByLabel('Precio por pieza (€)', { exact: true }).fill('9');
  await page.getByLabel('Fecha prevista', { exact: true }).fill('2026-12-20');
  await page.getByLabel('Notas del pedido').fill('PLA negro, 5 piezas');
  await page.getByRole('button', { name: 'Guardar pedido' }).click();
  await expect(page.locator('.work-record')).toContainText('45,00');
  await page.screenshot({ path: 'test-results/work-orders.png', fullPage: true });
  await page.reload();
  await page.getByRole('button', { name: 'Entrar como Juan' }).click();
  await page.getByRole('navigation').getByRole('button', { name: 'Pedidos', exact: true }).click();
  await page.locator('.work-record').click();
  await expect(page.getByLabel('Notas del pedido')).toHaveValue('PLA negro, 5 piezas');
  await page.getByLabel('Estado del pedido', { exact: true }).selectOption('Entregado');
  await page.getByRole('button', { name: 'Guardar pedido' }).click();
  await expect(page.getByRole('button', { name: 'Historial', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.work-record')).toContainText('Entregado');
  await page.getByRole('button', { name: 'En curso', exact: true }).click();
  await expect(page.locator('.work-record')).toHaveCount(0);
});

test('lista de compra desde catálogo, edición y conservación de comprados', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Entrar como Mi perfil' }).click();
  await page.getByRole('navigation').getByRole('button', { name: 'Catálogo', exact: true }).click();
  await page.setViewportSize({ width: 320, height: 720 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('button', { name: 'Lista de la compra', exact: true }).click();
  await page.getByRole('button', { name: 'Añadir a la compra' }).click();
  await page.getByLabel('Elegir del catálogo (opcional)', { exact: true }).selectOption('visual-orange');
  await page.getByLabel('Unidades a comprar', { exact: true }).fill('3');
  await page.getByLabel('Notas de compra').fill('Refill para el próximo pedido');
  await page.getByRole('button', { name: 'Guardar compra' }).click();
  await expect(page.locator('.shopping-item')).toContainText('3 unidades');
  await page.screenshot({ path: 'test-results/work-shopping.png', fullPage: true });
  await page.getByRole('button', { name: /Marcar comprado:/ }).click();
  await expect(page.locator('.shopping-item')).toHaveCount(0);
  await page.getByRole('button', { name: 'Comprados', exact: true }).click();
  await expect(page.locator('.shopping-item')).toContainText('Refill para el próximo pedido');
  await page.getByRole('button', { name: /Volver a pendientes:/ }).click();
  await page.reload();
  await page.getByRole('button', { name: 'Entrar como Mi perfil' }).click();
  await page.getByRole('navigation').getByRole('button', { name: 'Catálogo', exact: true }).click();
  await page.getByRole('button', { name: 'Lista de la compra', exact: true }).click();
  await expect(page.locator('.shopping-item')).toContainText('3 unidades');
});
