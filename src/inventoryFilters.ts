import type { Filament, Spool } from './domain';
import { matchesFilament } from './filamentNames';

export type FilterState = {
  brand: string; material: string; variant: string | null; locationId: string;
  nfc: 'all' | 'with' | 'without'; sample: 'all' | 'made' | 'pending';
  format: 'all' | 'mounted' | 'refill';
};
export const emptyFilters = (): FilterState => ({ brand: '', material: '', variant: null, locationId: '', nfc: 'all', sample: 'all', format: 'all' });
export function activeFilterCount(filters: FilterState, includeUnits: boolean): number {
  return [filters.brand, filters.material, filters.variant !== null, filters.sample !== 'all',
    includeUnits && filters.locationId, includeUnits && filters.nfc !== 'all', includeUnits && filters.format !== 'all']
    .filter(Boolean).length;
}
export function matchesProfile(f: Filament, query: string, filters: FilterState): boolean {
  return matchesFilament(f, query) && (!filters.brand || f.brand === filters.brand)
    && (!filters.material || f.material === filters.material)
    && (filters.variant === null || (f.variant || '') === filters.variant)
    && (filters.sample === 'all' || f.sample === (filters.sample === 'made'));
}
export function matchesUnit(s: Spool, filters: FilterState): boolean {
  return (!filters.locationId || s.locationId === filters.locationId)
    && (filters.nfc === 'all' || (filters.nfc === 'with' ? !!s.nfcUids?.length : !s.nfcUids?.length))
    && (filters.format === 'all' || s.mounted === (filters.format === 'mounted'));
}
