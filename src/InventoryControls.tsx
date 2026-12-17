import { useEffect, useRef } from 'react';
import type { Filament, Place } from './domain';
import { activeFilterCount, emptyFilters, type FilterState } from './inventoryFilters';
import type { CatalogOrder } from './catalogOrder';
import type { InventoryOrder } from './inventoryOrder';

export function FunnelIcon() { return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 5h18l-7 8v5l-4 2v-7L3 5Z"/></svg>; }
function OrderIcon({ order }: { order: InventoryOrder | CatalogOrder }) {
  return <svg viewBox="0 0 32 28" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M26 4v20m-4-4 4 4 4-4"/>
    {order === 'name' || order === 'nameDesc' ? <g fill="currentColor" stroke="none" fontSize="12" fontWeight="600"><text x="7" y="12">{order === 'name' ? 'A' : 'Z'}</text><text x="7" y="25">{order === 'name' ? 'Z' : 'A'}</text></g>
      : order === 'location' ? <><path d="M19 11c0 6-7 12-7 12S5 17 5 11a7 7 0 0 1 14 0Z"/><circle cx="12" cy="11" r="2"/></>
      : order === 'recent' ? <><circle cx="12" cy="14" r="9"/><path d="M12 8v6l4 2"/></>
      : order === 'amount' ? <path d="M4 6h5M4 14h10M4 22h15"/>
      : order === 'brand' ? <><path d="M3 5h9l9 9-10 10-8-8Z"/><circle cx="8" cy="10" r="1"/></>
      : order === 'material' ? <path d="m2 9 10-5 10 5-10 5ZM2 15l10 5 10-5M2 21l10 5 10-5"/>
      : <><path d="m12 4 9 10-9 10-9-10Z"/><path d="M12 4v20"/></>}
  </svg>;
}
export function OrderControl({ value, options, onChange, label }: {
  value: InventoryOrder | CatalogOrder; options: Record<string, string>;
  onChange: (value: string) => void; label: string;
}) {
  const menu = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const outside = (event: PointerEvent) => { if (menu.current && !menu.current.contains(event.target as Node)) menu.current.open = false; };
    const escape = (event: KeyboardEvent) => { if (event.key === 'Escape' && menu.current?.open) { menu.current.open = false; menu.current.querySelector('summary')?.focus(); } };
    document.addEventListener('pointerdown', outside); document.addEventListener('keydown', escape);
    return () => { document.removeEventListener('pointerdown', outside); document.removeEventListener('keydown', escape); };
  }, []);
  return <details className="compact-order" ref={menu}><summary aria-label={label} title={`${label}: ${options[value]}`}><OrderIcon order={value}/><span className="sr-only">{options[value]}</span></summary><div className="compact-order-menu" role="group" aria-label="Opciones de ordenación">{Object.entries(options).map(([key, text]) => <button key={key} type="button" aria-pressed={value === key} onClick={() => { onChange(key); if (menu.current) { menu.current.open = false; menu.current.querySelector('summary')?.focus(); } }}><OrderIcon order={key as InventoryOrder | CatalogOrder}/>{text}</button>)}</div></details>;
}
export function FilterFields({ value, onChange, filaments, places, includeUnits, showLocation, resultCount, onClose }: {
  value: FilterState; onChange: (value: FilterState) => void; filaments: Filament[]; places: Place[];
  includeUnits: boolean; showLocation: boolean; resultCount: number; onClose: () => void;
}) {
  const update = <K extends keyof FilterState>(key: K, next: FilterState[K]) => onChange({ ...value, [key]: next });
  const values = (key: 'brand' | 'material' | 'variant') => [...new Set(filaments.map(f => f[key]))].filter(Boolean).sort((a, b) => a.localeCompare(b, 'es'));
  return <div className="filter-fields">
    <p>Combina los criterios que necesites. Los resultados cambian al elegir cada opción.</p>
    <label>Marca<select value={value.brand} onChange={e => update('brand', e.target.value)}><option value="">Todas</option>{values('brand').map(item => <option key={item} value={item}>{item}</option>)}</select></label>
    <label>Material<select value={value.material} onChange={e => update('material', e.target.value)}><option value="">Todos</option>{values('material').map(item => <option key={item} value={item}>{item}</option>)}</select></label>
    <label>Variante<select value={value.variant === null ? 'all' : `value:${value.variant}`} onChange={e => update('variant', e.target.value === 'all' ? null : e.target.value.slice(6))}><option value="all">Todas</option><option value="value:">Sin variante</option>{values('variant').map(item => <option key={item} value={`value:${item}`}>{item}</option>)}</select></label>
    <label>Muestra<select value={value.sample} onChange={e => update('sample', e.target.value as FilterState['sample'])}><option value="all">Todas</option><option value="made">Hecha</option><option value="pending">Pendiente</option></select></label>
    {includeUnits && <>
      <label>Etiqueta NFC<select aria-label="Filtrar por NFC" value={value.nfc} onChange={e => update('nfc', e.target.value as FilterState['nfc'])}><option value="all">Todas</option><option value="with">Con NFC</option><option value="without">Sin NFC</option></select></label>
      {showLocation && <label>Ubicación<select value={value.locationId} onChange={e => update('locationId', e.target.value)}><option value="">Todas</option>{places.map(place => <option key={place.id} value={place.id}>{place.name}</option>)}</select></label>}
      <label>Formato<select value={value.format} onChange={e => update('format', e.target.value as FilterState['format'])}><option value="all">Todos</option><option value="mounted">En carrete</option><option value="refill">Refill</option></select></label>
    </>}
    <p role="status">{resultCount} {includeUnits ? (resultCount === 1 ? 'bobina' : 'bobinas') : (resultCount === 1 ? 'filamento' : 'filamentos')} {resultCount === 1 ? 'coincide' : 'coinciden'} con los filtros.</p>
    <div className="filter-actions"><button type="button" disabled={!activeFilterCount(value, includeUnits)} onClick={() => onChange(emptyFilters())}>Limpiar filtros</button><button type="button" className="primary" onClick={onClose}>Ver resultados</button></div>
  </div>;
}
