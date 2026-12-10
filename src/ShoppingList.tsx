import { useState } from 'react';
import { HeliceIcono } from './HeliceIcono';
import type { State } from './domain';
import type { WorkRecord, ShoppingData } from './work';
import type { useWork } from './useWork';

export function ShoppingList({ work, filaments, spools }: { work: ReturnType<typeof useWork>; filaments: State['filaments']; spools: State['spools'] }) {
  const { data, error, busy, save, refresh } = work;
  const [quantity, setQuantity] = useState<Record<string, { value: string; version: number }>>({});
  const items = (data?.shopping ?? []).filter(item => !item.data.purchased).sort((a,b) => a.data.label.localeCompare(b.data.label, 'es'));
  function clearDraft(id: string) { setQuantity(current => { const copy = { ...current }; delete copy[id]; return copy; }); }
  async function update(item: WorkRecord<ShoppingData>, next: number, version = item.version) {
    if (!Number.isInteger(next) || next < 0 || next > 100000) return;
    await save({ kind: 'shopping', id: item.id, version, data: { ...item.data, quantity: Math.max(1,next), purchased: next === 0 } });
    clearDraft(item.id);
  }
  return <section className="shopping-list">
    <div className="shopping-list-toolbar"><span>Lista compartida · {items.length} filamentos</span><button type="button" disabled={busy} onClick={() => void refresh()}>Actualizar</button></div>
    {error && <div role="alert" className="error">{error}<button type="button" onClick={() => void refresh()}>Reintentar</button></div>}
    {!data && !error && <p role="status">Cargando lista…</p>}
    {data && !items.length && <p>No hay filamentos en la lista de compra. Añádelos desde las tarjetas del catálogo.</p>}
    {items.map(item => { const filament = filaments.find(f => f.id === item.id); const activeCount = spools.filter(spool => spool.filamentId === item.id && !spool.retiredAt).length; return <article className="shopping-item" key={item.id}>
      <span className="shopping-filament-icon"><HeliceIcono colores={filament?.colors.map(c => c.hex) ?? ['#92979E']} translucido={filament?.translucent} finishes={filament?.finishes ?? []} finishColor={filament?.finishColor} size={48}/></span><div className="shopping-description"><strong className="shopping-name">{item.data.label}</strong><span>En inventario: {activeCount} {activeCount === 1 ? 'bobina activa' : 'bobinas activas'}</span></div>
      <label className="shopping-quantity">Cantidad<input aria-label={`Cantidad de ${item.data.label}`} type="number" min="1" max="100000" step="1" value={quantity[item.id]?.value ?? item.data.quantity} disabled={busy} onChange={event => setQuantity(current => ({ ...current, [item.id]: { value: event.target.value, version: current[item.id]?.version ?? item.version } }))} onBlur={() => { const draft = quantity[item.id]; if (!draft) return; const next = Number(draft.value); if (draft.value.trim() && Number.isInteger(next) && next >= 1 && next <= 100000 && next !== item.data.quantity) void update(item,next,draft.version); else clearDraft(item.id); }} onKeyDown={event => { if (event.key === 'Enter') { event.preventDefault(); event.currentTarget.blur(); } }}/></label>
      <button type="button" aria-label={`Eliminar ${item.data.label} de la compra`} title="Eliminar de la lista" disabled={busy} onClick={() => void update(item,0)}>×</button>
    </article>; })}
  </section>;
}
