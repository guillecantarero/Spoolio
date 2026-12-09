export const initialBrands = ['Bambu Lab', 'Winkle', 'Overture', 'SUNLU', 'eSUN', 'Polymaker', 'Anycubic', 'Creality', 'ELEGOO', 'Jayo'] as const;

export type BrandState = { brands: string[]; canManage: boolean };

export function canonicalBrand(name: string) {
  const trimmed = name.trim();
  if (/^bambu(?:\s+lab)?$/i.test(trimmed)) return 'Bambu Lab';
  return initialBrands.find(brand => brand.toLocaleLowerCase('es') === trimmed.toLocaleLowerCase('es')) ?? trimmed;
}

export function orderedBrands(names: readonly string[]) {
  return [...new Map(names.map(name => canonicalBrand(name)).filter(Boolean).map(name => [name.toLocaleLowerCase('es'), name])).values()]
    .sort((a, b) => a.localeCompare(b, 'es'));
}
