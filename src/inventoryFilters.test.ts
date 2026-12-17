import { expect, it } from 'vitest';
import { activeFilterCount, emptyFilters, matchesProfile, matchesUnit } from './inventoryFilters';
import { visualExamples } from './visualExamples';

it('combina todos los criterios con búsqueda sin modificar los datos', () => {
  const { filaments, spools } = visualExamples('me', '2026-12-17T12:00:00Z');
  filaments[0].sample = true;
  spools[0].nfcUids = ['04ABCC'];
  const filters = { ...emptyFilters(), brand: 'Bambu Lab', material: 'PLA', variant: 'Basic', sample: 'made' as const, nfc: 'with' as const, locationId: 'me', format: 'mounted' as const };
  const select = () => spools.filter(s => matchesUnit(s, filters) && matchesProfile(filaments.find(f => f.id === s.filamentId)!, 'Orange', filters));
  expect(select().map(s => s.id)).toEqual([spools[0].id]);
  expect(activeFilterCount(filters, true)).toBe(7);
  expect(activeFilterCount(filters, false)).toBe(4);
  filters.material = 'PETG';
  expect(select()).toEqual([]);
  expect(spools).toHaveLength(30);
});

it('distingue sin variante, sin NFC, muestra pendiente y refill', () => {
  const { filaments, spools } = visualExamples('me', '2026-12-17T12:00:00Z');
  const f = { ...filaments[0], variant: '' };
  const filters = { ...emptyFilters(), variant: '', nfc: 'without' as const, sample: 'pending' as const, format: 'refill' as const };
  expect(matchesProfile(f, '', filters)).toBe(true);
  expect(matchesProfile(filaments[0], '', filters)).toBe(false);
  expect(matchesUnit({ ...spools[0], mounted: false }, filters)).toBe(true);
  expect(matchesUnit({ ...spools[0], mounted: false, nfcUids: ['AA'] }, filters)).toBe(false);
  expect(matchesUnit(spools[0], filters)).toBe(false);
  expect(activeFilterCount(filters, true)).toBe(4);
  expect(activeFilterCount(emptyFilters(), true)).toBe(0);
  expect(matchesProfile({ ...f, variant: '__none__' }, '', { ...emptyFilters(), variant: '__none__' })).toBe(true);
});
