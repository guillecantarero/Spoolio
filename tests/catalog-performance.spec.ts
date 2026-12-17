import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
const catalog = JSON.parse(readFileSync('supabase/catalog/catalogo-verificado.json', 'utf8')) as { colors: string[] }[];
import { emptyState } from '../src/domain';

test('catálogo completo: coste de apertura y acceso al último perfil', async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 915 });
  await page.addInitScript(({ state, profiles }) => {
    localStorage.setItem('spoolio.demo.v1', JSON.stringify({ ...state, visualDemoInitialized: true, visualDemoAmountsV1: true, filaments: profiles.map(f => ({ ...f, colors: f.colors.map(hex => ({ hex, name: '' })) })) }));
  }, { state: emptyState(), profiles: catalog });
  await page.goto('/');
  await page.getByRole('button', { name: /Entrar como Mi perfil/ }).click();
  const samples: number[] = [];
  for (let i = 0; i < 5; i++) {
    await page.getByRole('navigation').getByRole('button', { name: 'Inventario', exact: true }).click();
    samples.push(await page.evaluate(async () => {
      const start = performance.now();
      (document.querySelector('nav button[aria-label="Catálogo"]') as HTMLButtonElement).click();
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      return performance.now() - start;
    }));
  }
  console.log(JSON.stringify({ catalogOpenMs: samples, medianMs: samples.slice().sort((a,b)=>a-b)[2], nodes: await page.locator('main *').count(), cards: await page.locator('.catalog-card').count() }));
  await expect(page.getByRole('heading', { name: 'Catálogo', exact: true })).toBeVisible();
  expect(await page.locator('.catalog-card').count()).toBeLessThan(30);
  await page.locator('.deferred-card').last().scrollIntoViewIfNeeded();
  await expect(page.locator('.deferred-card').last().locator('.catalog-card')).toBeVisible();
  await page.getByLabel('Ordenar filamentos', { exact: true }).click();
  await page.getByRole('button', { name: 'Fabricante · A–Z', exact: true }).click();
  await page.reload();
  await page.getByRole('button', { name: /Entrar como Mi perfil/ }).click();
  await page.getByRole('navigation').getByRole('button', { name: 'Catálogo', exact: true }).click();
  await expect(page.getByLabel('Ordenar filamentos', { exact: true })).toHaveAttribute('title', /Fabricante/);
  await page.screenshot({ path: 'test-results/catalog-mobile.png' });
});
