import { useState } from 'react';
import type { Repository } from './repository';
import { useWork } from './useWork';
import { calculateCost, initialCost, money, pendingCollection, orderStatuses, type CostInputs, type OrderData, type WorkRecord } from './work';
import { SaveIcon } from './SaveIcon';
import { WorkIcon } from './WorkIcons';

const blankOrder = (): OrderData => ({ title: '', customer: '', quantity: 1, unitPrice: 0, cost: 0, dueDate: '', status: 'Pendiente', notes: '' });
const costLabels: [keyof CostInputs, string][] = [['quantity', 'Piezas del lote'], ['grams', 'Filamento total (g)'], ['perKg', 'Filamento (€/kg)'], ['hours', 'Impresión total (h)'], ['watts', 'Potencia media (W)'], ['perKwh', 'Electricidad (€/kWh)'], ['machineRate', 'Uso de máquina (€/h)'], ['laborHours', 'Trabajo manual total (h)'], ['laborRate', 'Trabajo manual (€/h)'], ['extras', 'Otros costes del lote (€)']];
const statusLabel = (status: OrderData['status']) => status === 'Entregado' ? 'Completado' : status;
const statusTone = (status: OrderData['status']) => status === 'Entregado' ? 'done' : status === 'Cancelado' ? 'cancelled' : 'pending';

export function Orders({ repository, actor }: { repository: Repository; actor: string }) {
  const { data, error, busy, save, refresh } = useWork(repository, actor);
  const [view, setView] = useState<'active' | 'history' | 'calculator'>('active');
  const [query, setQuery] = useState('');
  const [draft, setDraft] = useState<{ id: string; version: number; data: OrderData } | null>(null);
  const [inputs, setInputs] = useState<CostInputs>(initialCost);
  let cost: ReturnType<typeof calculateCost> | null = null;
  try { cost = calculateCost(inputs); } catch { /* Invalid drafts keep their fields and disable transfer. */ }
  const history = (o: WorkRecord<OrderData>) => ['Entregado', 'Cancelado'].includes(o.data.status);
  const records = (data?.orders ?? []).filter(o => (view === 'history' ? history(o) : !history(o)) && `${o.data.title} ${o.data.customer}`.toLocaleLowerCase().includes(query.toLocaleLowerCase())).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  function newOrder(value = blankOrder()) { setDraft({ id: crypto.randomUUID(), version: 0, data: value }); }
  return <section className="work-section">
    <div className="pending-collection" role="status"><span>Pendiente de cobro<small>Pedidos en curso · sin completados ni cancelados</small></span><strong>{data ? money(pendingCollection(data.orders)) : '—'}</strong></div>
    <div className="work-tabs" role="group" aria-label="Vistas de pedidos"><button aria-pressed={view === 'active'} onClick={() => { setView('active'); setDraft(null); }}>En curso</button><button aria-pressed={view === 'history'} onClick={() => { setView('history'); setDraft(null); }}>Historial</button><button aria-pressed={view === 'calculator'} onClick={() => { setView('calculator'); setDraft(null); }}><WorkIcon kind="calculator"/>Calculadora</button></div>
    {error && <div role="alert" className="error">{error}<button type="button" disabled={busy} onClick={() => void refresh()}>Reintentar carga</button></div>}
    {!data && !error && <p role="status">Cargando pedidos…</p>}
    {draft ? <form className="panel work-form" onSubmit={async e => { e.preventDefault(); if (await save({ kind: 'order', ...draft })) { setDraft(null); setView(['Entregado', 'Cancelado'].includes(draft.data.status) ? 'history' : 'active'); } }}>
      <div className="work-heading"><button type="button" className="text-button" aria-label="Volver a pedidos" disabled={busy} onClick={() => setDraft(null)}>←</button><h2>{draft.version ? 'Editar pedido' : 'Nuevo pedido'}</h2></div>
      <fieldset disabled={busy || !data}>
        <label>Descripción del pedido<input required maxLength={160} value={draft.data.title} onChange={e => setDraft({ ...draft, data: { ...draft.data, title: e.target.value } })}/></label>
        <label>Para quién<input required maxLength={160} value={draft.data.customer} onChange={e => setDraft({ ...draft, data: { ...draft.data, customer: e.target.value } })}/></label>
        <div className="form-grid"><label>Cantidad de piezas<input type="number" min="1" max="100000" step="1" required value={draft.data.quantity} onChange={e => setDraft({ ...draft, data: { ...draft.data, quantity: e.target.valueAsNumber } })}/></label><label>Precio por pieza (€)<input type="number" min="0" max="1000000000" step="0.01" required value={draft.data.unitPrice} onChange={e => setDraft({ ...draft, data: { ...draft.data, unitPrice: e.target.valueAsNumber } })}/></label></div>
        <p className="work-total">Total del pedido <strong>{money((draft.data.quantity || 0) * (draft.data.unitPrice || 0))}</strong></p>
        <label>Estado del pedido<select className="order-status-select" data-status={statusTone(draft.data.status)} aria-label="Estado del pedido" value={draft.data.status} onChange={e => setDraft({ ...draft, data: { ...draft.data, status: e.target.value as OrderData['status'] } })}>{orderStatuses.map(status => <option key={status} value={status}>{statusLabel(status)}</option>)}</select></label>
        <label>Notas del pedido<textarea maxLength={2000} rows={3} value={draft.data.notes} onChange={e => setDraft({ ...draft, data: { ...draft.data, notes: e.target.value } })}/></label>
        <div className="form-actions"><button className="save-icon-button" aria-label="Guardar pedido" title="Guardar pedido"><SaveIcon/></button></div>
      </fieldset>
    </form> : view === 'calculator' ? <section className="panel cost-calculator"><h2>Coste de producción</h2><p className="fine">Introduce los consumos del lote completo, incluidos soportes y desperdicio. Las tarifas las defines tú.</p><div className="form-grid">{costLabels.map(([key, label]) => <label key={key}>{label}<input type="number" min={key === 'quantity' ? 1 : 0} max={key === 'quantity' ? 100000 : 1000000000} step={key === 'quantity' ? 1 : 'any'} value={Number.isNaN(inputs[key]) ? '' : inputs[key]} onChange={e => setInputs({ ...inputs, [key]: e.target.valueAsNumber })}/></label>)}</div>
      {cost ? <><dl className="cost-breakdown"><div><dt>Material</dt><dd>{money(cost.material)}</dd></div><div><dt>Electricidad</dt><dd>{money(cost.energy)}</dd></div><div><dt>Máquina</dt><dd>{money(cost.machine)}</dd></div><div><dt>Mano de obra</dt><dd>{money(cost.labor)}</dd></div><div><dt>Extras</dt><dd>{money(cost.extras)}</dd></div></dl><div className="cost-result" role="status"><span>Total del lote<strong>{money(cost.total)}</strong></span><span>Por pieza<strong>{money(cost.unit)}</strong></span></div><p className="fine">Estimación de coste, sin margen comercial ni impuestos añadidos. Evita contar la electricidad también en la tarifa de máquina.</p><button className="primary" disabled={!data || busy} onClick={() => newOrder({ ...blankOrder(), quantity: inputs.quantity, cost: Math.round(cost!.total * 100) / 100 })}>Crear pedido con este coste</button></> : <p role="alert">Revisa las cantidades: deben ser números válidos y no negativos.</p>}
    </section> : <><div className="work-toolbar"><label className="work-search"><span className="sr-only">Buscar pedidos</span><input placeholder="Buscar pedido o cliente…" value={query} onChange={e => setQuery(e.target.value)}/></label><button className="header-icon" aria-label="Nuevo pedido" title="Nuevo pedido" disabled={!data} onClick={() => newOrder()}><WorkIcon kind="plus"/></button></div>
      {data && !records.length && <div className="empty"><WorkIcon kind="orders"/><h2>{view === 'history' ? 'Sin pedidos finalizados' : 'Sin pedidos en curso'}</h2><p>{query ? 'No hay resultados para esta búsqueda.' : 'Añade un pedido o calcula primero su coste.'}</p></div>}
      <div className="work-records">{records.map(order => <button key={order.id} className="work-record" onClick={() => setDraft({ id: order.id, version: order.version, data: { ...order.data } })}><div><span className="work-status" data-status={statusTone(order.data.status)}>{statusLabel(order.data.status)}</span><h2>{order.data.title}</h2><p>{order.data.customer} · {order.data.quantity} piezas</p><small>Registrado: {new Date(order.createdAt).toLocaleDateString('es-ES')}</small></div><div className="work-amount"><strong>{money(order.data.quantity * order.data.unitPrice)}</strong></div></button>)}</div></>}
  </section>;
}
