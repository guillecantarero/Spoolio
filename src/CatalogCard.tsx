import { memo } from 'react';
import type { Filament } from './domain';
import { filamentName, type NameLanguage } from './filamentNames';
import { HeliceIcono } from './HeliceIcono';
import { FilamentActionIcon } from './FilamentActionIcon';
function variantLabel(f: Filament) {
  const variant = f.variant.trim();
  if (!f.translucent) return variant || 'Sin variante';
  return !variant || /transl[uú]c/i.test(variant) ? 'Translúcido' : `${variant} · Translúcido`;
}
export const CatalogCard = memo(function CatalogCard({ f, count, nameLanguage, onEdit, onAdd }: { f: Filament; count: number; nameLanguage: NameLanguage; onEdit: (filament: Filament) => void; onAdd: (id: string) => void }) { return <article className="catalog-card" key={f.id}><div className="catalog-head"><HeliceIcono colores={f.colors.map(c => c.hex)} translucido={f.translucent}/><span className="pill">{f.material}</span></div><small>{f.brand}</small><h2>{filamentName(f, nameLanguage)}</h2><p className="fine">{variantLabel(f)}</p><div className="hexes">{f.colors.map((c, i) => <span key={i}>{c.hex}</span>)}</div><p className="muted">{count} unidades activas</p><div className="sample-status"><span>Muestra</span><span className={`sample-indicator ${f.sample ? 'is-made' : ''}`} role="img" aria-label={f.sample ? 'Muestra hecha' : 'Muestra pendiente'} title={f.sample ? 'Muestra hecha' : 'Muestra pendiente'}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/>{f.sample ? <path d="m7 12 3 3 7-7"/> : <path d="M8 12h8"/>}</svg></span></div><div className="card-actions"><button aria-label="Editar" title="Editar filamento" onClick={() => onEdit(f)}><FilamentActionIcon action="edit"/></button><button aria-label="Añadir unidad" title="Añadir unidad" onClick={() => onAdd(f.id)}><FilamentActionIcon action="add"/></button></div></article>; });
