export const finishes = ['cf', 'gf', 'wood', 'marble', 'sparkle', 'galaxy', 'silk', 'metal', 'glow'] as const;
export type Finish = typeof finishes[number];
export const finishLabels: Record<Finish, string> = { cf: 'Fibra de carbono', gf: 'Fibra de vidrio', wood: 'Madera', marble: 'Mármol', sparkle: 'Sparkle', galaxy: 'Galaxia', silk: 'Silk', metal: 'Metal', glow: 'Glow' };
export function familyKey(brand: string, material: string, variant: string) { return [brand, material, variant].map(x => x.trim().toLocaleLowerCase('es')).join('\u0000'); }
export function uniqueFinishes(value: readonly string[] = []): Finish[] { return finishes.filter(f => value.includes(f)); }
