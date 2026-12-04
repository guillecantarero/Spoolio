import type { Filament } from './domain';
import { filamentName, type NameLanguage } from './filamentNames';
export const catalogOrders = { name: 'Nombre · A–Z', nameDesc: 'Nombre · Z–A', brand: 'Fabricante · A–Z', material: 'Material · A–Z', variant: 'Variante · A–Z' } as const;
export type CatalogOrder = keyof typeof catalogOrders;
export function validCatalogOrder(value: string | null): CatalogOrder {
  return value && Object.hasOwn(catalogOrders, value) ? value as CatalogOrder : 'name';
}
export function orderCatalog(profiles: Filament[], order: CatalogOrder, language: NameLanguage) {
  const compare = new Intl.Collator(language, { sensitivity: 'base', numeric: true }).compare;
  return profiles.slice().sort((a, b) => {
    const primary = order === 'brand' ? compare(a.brand, b.brand) : order === 'material' ? compare(a.material, b.material) : order === 'variant' ? compare(a.variant, b.variant) : 0;
    return primary || compare(filamentName(a, language), filamentName(b, language)) * (order === 'nameDesc' ? -1 : 1) || compare(a.brand, b.brand) || a.id.localeCompare(b.id);
  });
}
