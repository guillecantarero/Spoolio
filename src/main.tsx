import { activeFilterCount, emptyFilters, matchesProfile, matchesUnit, type FilterState } from './inventoryFilters';
import { FilterFields, FunnelIcon, OrderControl } from './InventoryControls';
import { SampleIcon } from './SampleIcon';
import { RetiredSpoolActions } from './RetiredSpoolActions';
import { Orders } from './Orders';
import { ShoppingList } from './ShoppingList';
import { RetireForm } from './RetireForm';
import { WorkIcon } from './WorkIcons';
import { useWork } from './useWork';
import { useBrands } from './useBrands';
import { BrandSettings } from './BrandSettings';
import { CatalogCard } from './CatalogCard';
import { FilamentForm } from './FilamentForm';
import { DeferredCard } from './DeferredCard';
import { catalogOrders, orderCatalog, validCatalogOrder, type CatalogOrder } from './catalogOrder';
import { PasswordSettings, type ChangePassword } from "./PasswordSettings";
import { RemoteSession } from './RemoteSession';
import { remoteMode, remoteClient } from './supabaseRepository';
import { SpoolLocationButton } from './SpoolLocationButton';
import { SpoolAmountButton } from './SpoolAmountButton';
import { DeviceSettings } from './DeviceSettings';
import { FilamentActionIcon } from './FilamentActionIcon';
import { nativeNfc } from './nfc';
import { FilamentScrollList } from './FilamentScrollList';
import { SaveIcon } from './SaveIcon';
import { NfcRadar } from './NfcRadar';
import { AddNfcIcon } from './AddNfcIcon';
import { RemoveNfcIcon } from './RemoveNfcIcon';
import { SpoolActionIcon } from './SpoolActionIcon';
import { NfcScanButton } from './NfcScanButton';
import { findSpoolByUid } from './domain';
import { orderInventory, orderOptions, validOrder, type InventoryOrder } from './inventoryOrder';
import { filamentName, matchesFilament, type NameLanguage } from './filamentNames';
import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { amounts, type Amount, type Command, type Filament, type Spool, type State } from './domain';
import { LocalDemoRepository, type Repository } from './repository';
import { VISUAL_DEMO } from './visualExamples';
import { BobinaIcono } from './BobinaIcono';
import { HeliceIcono } from './HeliceIcono';
import './style.css';
import './theme.css';
import { NavigationIcon, ScanShape } from './NavigationIcon';

const nfcPreview = import.meta.env.DEV && !nativeNfc && !remoteMode && new URLSearchParams(location.search).get('nfcPreview') === '1';
const previewUid = () => 'FA' + crypto.randomUUID().replaceAll('-', '').slice(0, 12).toUpperCase();
const repository = new LocalDemoRepository(localStorage);
const tabs = ['Mis bobinas', 'Inventario', 'Escanear', 'Catálogo', 'Pedidos'] as const;

type Tab = typeof tabs[number] | 'Configuración';
type Modal = { type: 'filament'; value?: Filament } | { type: 'spool'; value?: Spool; filamentId?: string; nfcUids?: string[] } | { type: 'retire'; value: Spool };
const nameOf = (s: State, id?: string) => s.places.find(p => p.id === id)?.name ?? '—';
const titleOf = (f: Filament) => `${f.brand} · ${f.material}${f.variant ? ' ' + f.variant : ''}`;
function Swatch({ filament, small = false, mounted = true }: { filament: Filament; small?: boolean; mounted?: boolean }) {
  return <BobinaIcono colores={filament.colors.map(c => c.hex)} montadaEnCarrete={mounted} translucido={filament.translucent} finishes={filament.finishes ?? []} finishColor={filament.finishColor} size={small ? 76 : 190} decorative/>;
}

const amountColors: Record<Amount, string> = { '≤100 %': '#37B86B', '<75 %': '#A2BA3B', '<50 %': '#E5A12B', '<25 %': '#E34D48' };

function RemainingBar({ amount }: { amount: Amount }) {
  const level = ({ '≤100 %': 100, '<75 %': 75, '<50 %': 50, '<25 %': 25 } as const)[amount];
  const color = amountColors[amount];
  return <div className="remaining-bar" role="meter" aria-label="Cantidad restante aproximada" aria-valuemin={0} aria-valuemax={100} aria-valuenow={level} aria-valuetext={`${amount}, aproximado`} title={`Cantidad aproximada: ${amount}`} style={{ '--remaining': `${level}%`, '--remaining-color': color } as React.CSSProperties}><span className="remaining-fill"/></div>;
}

function App({ initial, repository, remoteActor, logout, changePassword }: { initial: State; repository: Repository; remoteActor?: string; logout?: () => Promise<void>; changePassword?: ChangePassword }) {
  const [state, setState] = useState(initial);
  const [syncStatus, setSyncStatus] = useState(repository.status ?? '');
  React.useEffect(() => {
    const update = () => { const next = repository.peek?.(); if (next) setState(next); setSyncStatus(repository.status ?? ''); };
    update(); return repository.subscribe?.(update);
  }, [repository]);
  const [theme, setTheme] = useState<'dark' | 'light'>(() => localStorage.getItem('spoolio.theme') === 'light' ? 'light' : 'dark');
  React.useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#121212' : '#f5f5f5');
  }, [theme]);
  function toggleTheme() {
    const next = theme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem('spoolio.theme', next); setTheme(next); }
    catch { setError('No se pudo guardar la preferencia de apariencia.'); }
  }
  const [actor, setActor] = useState(remoteActor ?? '');
  const [removingNfc, setRemovingNfc] = useState(false);
  const [catalogOrder, setCatalogOrder] = useState(() => validCatalogOrder(localStorage.getItem('spoolio.catalogOrder')));
  function changeCatalogOrder(value: CatalogOrder) { try { localStorage.setItem('spoolio.catalogOrder', value); setCatalogOrder(value); } catch { setError('No se pudo guardar el orden.'); } }
  const [inventoryOrder, setInventoryOrder] = useState<InventoryOrder>(() => validOrder(localStorage.getItem('spoolio.inventoryOrder')));
  function changeOrder(value: InventoryOrder) {
    try { localStorage.setItem('spoolio.inventoryOrder', value); setInventoryOrder(value); }
    catch { setError('No se pudo guardar el orden.'); }
  }
  const [nameLanguage, setNameLanguage] = useState<NameLanguage>(() => localStorage.getItem('spoolio.nameLanguage') === 'en' ? 'en' : 'es');
  function changeNameLanguage(next: NameLanguage) {
    try { localStorage.setItem('spoolio.nameLanguage', next); setNameLanguage(next); }
    catch { setError('No se pudo guardar el idioma de los nombres.'); }
  }
  const [view, setView] = useState<'grid' | 'list'>(() => localStorage.getItem('spoolio.inventoryView') === 'list' ? 'list' : 'grid');
  function changeView(next: 'grid' | 'list') { try { localStorage.setItem('spoolio.inventoryView', next); setView(next); } catch { setError('No se pudo guardar la vista.'); } }
  React.useEffect(() => {
    if (!remoteActor && actor && !state.visualDemoInitialized) void save({ type: 'installVisualDemo' }, 'Ejemplos visuales añadidos. Puedes eliminarlos en Configuración.');
  }, [actor, state.visualDemoInitialized]);
  const [tab, setTab] = useState<Tab>('Inventario');
  const [settingsFrom, setSettingsFrom] = useState<Tab>('Inventario');
  const [shoppingOpen, setShoppingOpen] = useState(false);
  const shoppingWork = useWork(repository, actor);
  const brands = useBrands(repository, actor);
  const [filters, setFilters] = useState<FilterState>(emptyFilters);
  const [filterOpen, setFilterOpen] = useState(false);
  const [scanSession, setScanSession] = useState(0);
  React.useLayoutEffect(() => { document.documentElement.dataset.section = String(tab === 'Configuración' ? 5 : tabs.indexOf(tab)); }, [tab]);
  const [modal, setModal] = useState<Modal | null>(null);
  const [selected, setSelected] = useState('');
  const [history, setHistory] = useState<State['events']>([]);
  const [historyStatus, setHistoryStatus] = useState('');
  React.useEffect(() => {
    if (!selected || !repository.readHistory) return;
    let live = true; setHistory([]); setHistoryStatus('Cargando historial…');
    repository.readHistory(selected).then(events => { if (live) { setHistory(events); setHistoryStatus(''); } }, error => { if (live) setHistoryStatus('No se pudo cargar el historial: ' + error.message); });
    return () => { live = false; };
  }, [selected, repository, state.spools, state.events]);
  const [query, setQuery] = useState('');
  const [notification, setNotification] = useState<{ message: string } | null>(null);
  const notice = notification?.message ?? '';
  function setNotice(message: string) { setNotification(message ? { message } : null); }
  React.useEffect(() => {
    if (!notification) return;
    const timeout = window.setTimeout(() => setNotification(null), 5000);
    return () => window.clearTimeout(timeout);
  }, [notification]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [unknownUid, setUnknownUid] = useState('');
  async function handleScan(uid: string) {
    try {
    const latest = await repository.read(); setState(latest);
    const found = findSpoolByUid(latest, uid);
    setUnknownUid(''); setError(''); setNotice('');
    if (found) { setTab('Inventario'); setSelected(found.id); setNotice(found.retiredAt ? 'Esta etiqueta corresponde a una bobina retirada.' : 'Bobina identificada.'); }
    else { setUnknownUid(uid); setSelected(''); }
    } catch (e) { setError((e as Error).message); }
  }
  React.useEffect(() => {
    if (!actor || busy || modal) return;
    let live = true; let running = false;
    const refresh = async () => {
      if (running || document.visibilityState === 'hidden') return;
      running = true;
      try { const next = await repository.read(); if (live) setState(next); }
      catch (e) { if (live) setError((e as Error).message); }
      finally { running = false; }
    };
    window.addEventListener('storage', refresh); window.addEventListener('focus', refresh);
    const interval = remoteActor ? window.setInterval(refresh, 15000) : undefined;
    return () => { live = false; window.clearInterval(interval); window.removeEventListener('storage', refresh); window.removeEventListener('focus', refresh); };
  }, [repository, actor, remoteActor, busy, modal]);
  async function save(command: Command, message: string): Promise<boolean> {
    setBusy(true); setError(''); setNotice('');
    try { setState(await repository.execute(command, actor, modal?.type === 'filament' ? modal.value ?? null : null)); setNotice(message); return true; }
    catch (e) { setError((e as Error).message); return false; }
    finally { setBusy(false); }
  }
  const open = React.useCallback((value: Modal) => { setError(''); setNotification(null); setModal(value); }, []);
  const editCatalogFilament = React.useCallback((value: Filament) => open({ type: 'filament', value }), [open]);
  const addCatalogSpool = React.useCallback((filamentId: string) => open({ type: 'spool', filamentId }), [open]);
  const active = React.useMemo(() => state.spools.filter(s => !s.retiredAt), [state.spools]);
  const profilesById = React.useMemo(() => new Map(state.filaments.map(f => [f.id, f])), [state.filaments]);
  const unitCounts = React.useMemo(() => { const counts = new Map<string, number>(); for (const s of active) counts.set(s.filamentId, (counts.get(s.filamentId) ?? 0) + 1); return counts; }, [active]);
  const catalog = React.useMemo(() => orderCatalog(state.filaments.filter(f => matchesProfile(f, query, filters)), catalogOrder, nameLanguage), [state.filaments, query, filters, catalogOrder, nameLanguage]);
  const currentPlace = state.places.find(p => p.userId === actor)?.id;
  const selectedSpool = state.spools.find(s => s.id === selected);
  const selectedFilament = state.filaments.find(f => f.id === selectedSpool?.filamentId);
  function matches(f: Filament) { return matchesProfile(f, query, filters); }
  const filteredUnits = React.useMemo(() => active.filter(s => (tab !== 'Mis bobinas' || s.locationId === currentPlace) && matchesUnit(s, filters) && matches(profilesById.get(s.filamentId)!)), [active, tab, currentPlace, profilesById, query, filters]);
  const effectiveOrder = tab === 'Mis bobinas' && inventoryOrder === 'location' ? 'name' : inventoryOrder;
  const visible = React.useMemo(() => orderInventory(filteredUnits, state.filaments, state.places, effectiveOrder, nameLanguage), [filteredUnits, state.filaments, state.places, effectiveOrder, nameLanguage]);
  function changeTab(value: Tab) { setShoppingOpen(false); setFilters(emptyFilters()); setFilterOpen(false); if (value === 'Escanear') setScanSession(n => n + 1); setUnknownUid(''); setTab(value); setSelected(''); setQuery(''); setNotice(''); setError(''); }

  if (!actor) return <div className="welcome"><div className="welcome-card"><div className="wordmark">◉ spoolio</div><span className="eyebrow">PRIMERA VERSIÓN · DEMOSTRACIÓN LOCAL</span><h1>Selecciona tu perfil</h1><div className="profiles">{state.users.map(u => <button key={u.id} onClick={async () => { try { const next = await repository.read(); setState(next); setActor(u.id); } catch (e) { setError((e as Error).message); } }}><span className="avatar">{u.name[0]}</span><span>Entrar como <strong>{u.name}</strong></span><span>→</span></button>)}</div><p className="fine">Acceso de demostración, sin contraseña. Las cuentas reales y la sincronización se conectarán más adelante.</p></div><div className="welcome-art" aria-hidden="true"><div className="reel reel-one"/><div className="reel reel-two"/><div className="reel reel-three"/></div></div>;

  return <div className="app"><aside><div className="wordmark">◉ spoolio</div><nav aria-label="Navegación principal">{tabs.map((t, i) => <button key={t} aria-label={t} aria-current={tab === t ? "page" : undefined} className={`nav-item nav-item-${i} ${tab === t ? "active" : ""}`} onClick={() => changeTab(t)}>{i === 2 ? <><ScanShape/><span className="scan-composite" aria-hidden="true"><BobinaIcono colores={["#A3A3A3"]} size={58} decorative/><NavigationIcon index={2}/></span></> : i === 4 ? <WorkIcon kind="orders"/> : <NavigationIcon index={i}/> }{i !== 2 && <span className="nav-label">{t}</span>}</button>)}</nav><div className="account"><span className="avatar">{state.users.find(u => u.id === actor)!.name[0]}</span><div><strong>{state.users.find(u => u.id === actor)!.name}</strong><small>Inventario compartido{!remoteActor && ' · demo'}</small></div></div></aside><main>

    <header><div><h1>{selectedSpool ? 'Ficha de bobina' : tab}</h1></div><div className="header-tools">{tab === 'Configuración' && <button className="header-icon" aria-label="Volver de configuración" onClick={() => changeTab(settingsFrom)}>←</button>}{!selected && tab === 'Catálogo' && <button className="add-filament-icon cart-header-icon" aria-label="Lista de la compra" title="Lista de la compra" onClick={() => setShoppingOpen(true)}><WorkIcon kind="cart"/>{!!shoppingWork.data?.shopping.filter(item => !item.data.purchased).length && <span className="cart-header-count" aria-hidden="true">{shoppingWork.data.shopping.filter(item => !item.data.purchased).length}</span>}</button>}{!selected && (tab === 'Mis bobinas' || tab === 'Inventario') && <button className="add-filament-icon add-spool-icon" aria-label="Añadir bobina" title="Añadir bobina" onClick={() => open({ type: 'spool' })}><FilamentActionIcon action="add"/></button>}{!selected && tab === 'Catálogo' && <button className="add-filament-icon" aria-label="Añadir filamento" title="Añadir filamento" onClick={() => open({ type: 'filament' })}><HeliceIcono colores={["#A3A3A3"]} size={48}/><svg className="add-filament-plus" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round"/></svg></button>}{!selected && tab === 'Configuración' && <button className="add-filament-icon theme-icon-button" onClick={toggleTheme} aria-label={theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'} title={theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}><svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">{theme === 'dark' ? <><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"/></> : <path d="M20.8 13.1A9 9 0 0 1 10.9 3.2 9 9 0 1 0 20.8 13.1Z"/>}</svg></button>}{tab !== 'Escanear' && tab !== 'Configuración' && <button className="header-icon" aria-label="Configuración" title="Configuración" onClick={() => { setSettingsFrom(tab); changeTab('Configuración'); }}><WorkIcon kind="settings"/></button>}</div></header>
    {remoteActor && syncStatus && <div className="sync-state" role="status">{syncStatus}</div>}
    {!selected && (tab === 'Inventario' || tab === 'Mis bobinas') && <div className="stats"><div><strong>{active.filter(s => s.locationId === currentPlace).length}</strong><span>contigo</span></div><div><strong>{active.length}</strong><span>total en inventario</span></div></div>}
    {notice && <div className="save-toast"><span role="status" aria-live="polite" aria-atomic="true">{notice}</span><button type="button" aria-label="Cerrar notificación" onClick={() => setNotice('')}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></button></div>}{error && !modal && <div className="error" role="alert">{error}</div>}
    {selectedSpool && selectedFilament ? <section className="detail"><button className="text-button" onClick={() => setSelected('')}>← Volver al inventario</button><div className="detail-top"><Swatch filament={selectedFilament} mounted={selectedSpool.mounted}/><div><span className="eyebrow">{titleOf(selectedFilament)}</span><h2>{filamentName(selectedFilament, nameLanguage)}</h2><p>Unidad {selectedSpool.id.slice(0, 8)}</p><div className={`detail-sample ${selectedFilament.sample ? 'is-made' : ''}`} role="img" aria-label={selectedFilament.sample ? 'Muestra hecha' : 'Muestra pendiente'}><SampleIcon made={selectedFilament.sample}/><span>{selectedFilament.sample ? 'Muestra hecha' : 'Muestra pendiente'}</span></div>{selectedFilament.translucent && <p>Translúcido</p>}{selectedSpool.demoSet && <p className="fine">Unidad de prueba visual</p>}</div></div>{selectedSpool.retiredAt ? <RetiredSpoolActions key={selectedSpool.id} spool={selectedSpool} busy={busy} onRestore={() => save({ type: 'restoreSpool', id: selectedSpool.id, version: selectedSpool.version }, 'Bobina recuperada y puesta en servicio.')} onDelete={async () => { if (await save({ type: 'deleteSpool', id: selectedSpool.id, version: selectedSpool.version }, 'Bobina e historial eliminados.')) setSelected(''); }}/> : <div className="spool-actions"><SpoolLocationButton key={selectedSpool.id} places={state.places} locationId={selectedSpool.locationId} currentPlace={currentPlace} busy={busy} onMove={locationId => save({ type: 'updateSpool', id: selectedSpool.id, version: selectedSpool.version, locationId, mounted: selectedSpool.mounted, amount: selectedSpool.amount }, '')}/><SpoolAmountButton amount={selectedSpool.amount} busy={busy} onSelect={amount => save({ type: 'updateSpool', id: selectedSpool.id, version: selectedSpool.version, locationId: selectedSpool.locationId, mounted: selectedSpool.mounted, amount }, '')}/><button className="spool-action" disabled={busy} aria-label="Editar bobina" title="Editar bobina" onClick={() => open({ type: 'spool', value: selectedSpool })}><SpoolActionIcon action="edit"/></button><button className="spool-action retire-action" disabled={busy} aria-label="Retirar bobina" title="Retirar bobina" onClick={() => open({ type: 'retire', value: selectedSpool })}><SpoolActionIcon action="retire"/></button></div>}<h3>Etiquetas NFC</h3>{(selectedSpool.nfcUids ?? []).length ? <ul className="registered-nfc-list">{selectedSpool.nfcUids!.map(uid => <li key={uid}><code>{uid}</code>{removingNfc && <button type="button" className="remove-nfc-tag" disabled={busy} aria-label={`Quitar etiqueta ${uid}`} title="Quitar etiqueta" onClick={async () => { if (await save({ type: 'unlinkNfc', id: selectedSpool.id, version: selectedSpool.version, uid }, 'Etiqueta retirada de la bobina.')) setRemovingNfc(false); }}>×</button>}</li>)}</ul> : <p>Sin etiquetas asociadas.</p>}{!selectedSpool.retiredAt && <div className="nfc-tag-actions"><NfcScanButton className="add-nfc-button" label="Añadir etiqueta NFC" disabled={busy} onRead={async uid => { await save({ type: 'linkNfc', id: selectedSpool.id, version: selectedSpool.version, uid }, 'Etiqueta asociada a la bobina.'); }}><AddNfcIcon/></NfcScanButton><button type="button" className="add-nfc-button remove-nfc-toggle" disabled={busy || !selectedSpool.nfcUids?.length} aria-label="Quitar etiquetas NFC" title="Quitar etiquetas NFC" aria-pressed={removingNfc} onClick={() => setRemovingNfc(value => !value)}><RemoveNfcIcon/></button></div>}<h3>Historial</h3><p className="fine">{remoteActor ? 'Fechas registradas por el servidor.' : 'Las fechas de esta demo proceden del reloj del dispositivo.'}</p>{historyStatus && <p role="status">{historyStatus}</p>}<ol className="timeline">{(repository.readHistory ? history : state.events).filter(e => e.spoolId === selectedSpool.id).slice().reverse().map(e => <li key={e.id}><strong>{e.type === 'alta' ? `Registrada en ${nameOf(state, e.to)}` : e.type === 'traslado' ? `${nameOf(state, e.from)} → ${nameOf(state, e.to)}` : e.type === 'retirada' ? `Retirada: ${e.detail}` : e.detail}</strong><small>{state.users.find(u => u.id === e.actorId)?.name} · {new Date(e.at).toLocaleString('es-ES')}</small></li>)}</ol></section> : <>
    {(tab === 'Inventario' || tab === 'Mis bobinas' || tab === 'Catálogo') && <div className="filters compact-search"><label className="search"><span className="sr-only">Buscar</span><input placeholder="Buscar marca, material, color o hexadecimal…" value={query} onChange={e => setQuery(e.target.value)}/></label></div>}
    {(tab === 'Inventario' || tab === 'Mis bobinas') && <><div className="inventory-toolbar"><span>{visible.length} unidades</span><button type="button" className={`compact-filter-button${activeFilterCount(filters, true) ? ' has-filters' : ''}`} aria-label="Filtrar bobinas" title="Filtrar bobinas" onClick={() => setFilterOpen(true)}><FunnelIcon/>{!!activeFilterCount(filters, true) && <span className="filter-count">{activeFilterCount(filters, true)}</span>}</button><OrderControl value={effectiveOrder} options={Object.fromEntries(Object.entries(orderOptions).filter(([key]) => tab !== 'Mis bobinas' || key !== 'location'))} onChange={value => changeOrder(value as InventoryOrder)} label="Ordenar bobinas"/><button type="button" className="view-toggle" aria-label={view === 'grid' ? 'Cambiar a vista lista' : 'Cambiar a vista cuadrícula'} title={view === 'grid' ? 'Vista cuadrícula · cambiar a lista' : 'Vista lista · cambiar a cuadrícula'} onClick={() => changeView(view === 'grid' ? 'list' : 'grid')}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{view === 'grid' ? <><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></> : <path d="M3 5h18M3 12h18M3 19h18"/>}</svg></button></div><div className={`inventory-items inventory-${view}`}>{visible.map(s => { const f = profilesById.get(s.filamentId)!; return <button className="spool-card" key={s.id} onClick={() => setSelected(s.id)}><div className="card-art"><Swatch filament={f} mounted={s.mounted}/>{!s.nfcUids?.length && <span className="missing-nfc" role="img" aria-label="Sin etiqueta NFC" title="Sin etiqueta NFC"><WorkIcon kind="missing"/></span>}</div><div className="card-body"><small>{f.brand}</small><span className="card-material">{f.material} {f.variant}</span><h2>{filamentName(f, nameLanguage)}</h2>{tab === 'Inventario' && <span className="spool-location">{nameOf(state, s.locationId)}</span>}<span className="sr-only">{s.mounted ? 'Montada en carrete' : 'Refill'} · {f.translucent ? 'Translúcido' : 'Opaco'}</span></div><RemainingBar amount={s.amount}/></button>; })}</div>{!visible.length && <Empty title={active.length ? 'No hay bobinas con estos filtros' : 'Sin bobinas'} text={active.length ? "Cambia o limpia los filtros para ver más bobinas." : "Escanea una etiqueta o añade una bobina desde el botón superior."}/>}</>}
    {tab === 'Catálogo' && <>{shoppingWork.error && <div role="alert" className="error">{shoppingWork.error} <button type="button" onClick={() => void shoppingWork.refresh()}>Actualizar lista</button></div>}<div className="inventory-toolbar"><span>{catalog.length} perfiles</span><button type="button" className={`compact-filter-button${activeFilterCount(filters, false) ? ' has-filters' : ''}`} aria-label="Filtrar filamentos" title="Filtrar filamentos" onClick={() => setFilterOpen(true)}><FunnelIcon/>{!!activeFilterCount(filters, false) && <span className="filter-count">{activeFilterCount(filters, false)}</span>}</button><OrderControl value={catalogOrder} options={catalogOrders} onChange={value => changeCatalogOrder(value as CatalogOrder)} label="Ordenar filamentos"/></div><div className="grid catalog-grid">{catalog.map((f, index) => <DeferredCard key={f.id} eager={index < 8} label={filamentName(f, nameLanguage)}>{() => <CatalogCard f={f} count={unitCounts.get(f.id) ?? 0} nameLanguage={nameLanguage} cartQuantity={shoppingWork.data?.shopping.find(item => item.id === f.id && !item.data.purchased)?.data.quantity ?? 0} cartBusy={shoppingWork.busy || !shoppingWork.data} onCart={(delta) => { const item = shoppingWork.data?.shopping.find(entry => entry.id === f.id); if (delta < 0 && (!item || item.data.purchased)) return; void shoppingWork.save({ kind: 'shopping', id: f.id, version: item?.version ?? 0, data: { label: item?.data.label ?? `${f.brand} · ${f.material} ${f.variant} · ${f.name}`.slice(0,160), quantity: Math.max(1, (item && !item.data.purchased ? item.data.quantity : 0) + delta), notes: item?.data.notes ?? '', purchased: delta < 0 && item?.data.quantity === 1 } }); }} onEdit={editCatalogFilament} onAdd={addCatalogSpool}/>}</DeferredCard>)}</div>{!catalog.length && <Empty title="Sin filamentos" text="Añade un filamento al catálogo." action={() => open({ type: 'filament' })} actionText="Crear filamento"/>}</>}
    {tab === 'Escanear' && <section className="scan-hub">
      {!unknownUid && <NfcRadar key={scanSession} onRead={handleScan} paused={!!modal}/>}
      {unknownUid && !modal && <section className="new-tag-panel"><h2>Etiqueta nueva</h2><div className="new-tag-actions">
        <NfcScanButton className="scan-choice" label="Escanear la otra etiqueta" readUid={nfcPreview ? async () => previewUid() : undefined} onRead={async uid => {
          if (uid === unknownUid) throw new Error('Es la misma etiqueta. Acerca la del otro lateral.');
          const latest = await repository.read(); setState(latest);
          const found = findSpoolByUid(latest, uid);
          if (found) { setUnknownUid(''); setTab('Inventario'); setSelected(found.id); setNotice('La segunda etiqueta ya pertenece a esta bobina. No se ha asociado la primera.'); return; }
          open({ type: 'spool', nfcUids: [unknownUid, uid] });
        }}><AddNfcIcon/><span>Escanear otra etiqueta</span></NfcScanButton>
        <button type="button" className="scan-choice" aria-label="Añadir bobina con una etiqueta" onClick={() => open({ type: 'spool', nfcUids: [unknownUid] })}><FilamentActionIcon action="add"/><span>Añadir bobina</span></button>
      </div></section>}
      {nfcPreview && <section className="nfc-preview-tools"><p>Prueba web temporal · NFC simulado</p><div className="actions"><button type="button" onClick={() => void handleScan(previewUid())}>Simular etiqueta nueva</button><button type="button" disabled={!state.spools.some(s => s.nfcUids?.length)} onClick={() => { const uid = state.spools.find(s => s.nfcUids?.length)?.nfcUids?.[0]; if (uid) void handleScan(uid); }}>Simular etiqueta conocida</button></div><p className="fine">Escanear otra etiqueta simula un segundo UID. Guarda una bobina para probar la etiqueta conocida.</p></section>}
    </section>}
    {tab === 'Pedidos' && <Orders repository={repository} actor={actor}/>}
    {tab === 'Configuración' && <div className="settings"><DeviceSettings/><BrandSettings brands={brands}/><section className="panel"><h2>Nombres de filamentos</h2><label>Idioma de los nombres<select aria-label="Idioma de los nombres" value={nameLanguage} onChange={e => changeNameLanguage(e.target.value as NameLanguage)}><option value="es">Español</option><option value="en">English</option></select></label><p className="fine">Busca en ambos idiomas. Si falta una traducción, se muestra el nombre disponible. Los menús siguen en español.</p></section><section className="panel"><h2>{remoteActor ? 'Tu cuenta' : 'Tu perfil de demostración'}</h2><form onSubmit={async e => { e.preventDefault(); const data = new FormData(e.currentTarget); await save({ type: 'rename', name: String(data.get('name')) }, 'Nombre actualizado.'); }}><label>Nombre visible<input key={actor + state.users.find(u => u.id === actor)!.name} name="name" required maxLength={80} defaultValue={state.users.find(u => u.id === actor)!.name}/></label><button disabled={busy} className="primary">Guardar nombre</button></form><button className="text-button" onClick={async () => { try { if (logout) await logout(); else { setActor(''); setSelected(''); } } catch (e) { setError((e as Error).message); } }}>{remoteActor ? 'Cerrar sesión' : 'Cambiar perfil'}</button></section>{changePassword && <PasswordSettings changePassword={changePassword} onSaved={() => setNotice("Contraseña actualizada.")}/>}{!remoteActor && <section className="panel"><h2>Datos locales</h2><p>No hay conexión a una base de datos ni sincronización entre dispositivos. Los datos sobreviven a una recarga, pero se pierden si borras el almacenamiento del navegador.</p><div className="actions"><button onClick={async () => { try { const work = await repository.readWork?.(); const url = URL.createObjectURL(new Blob([JSON.stringify({ ...state, work }, null, 2)], { type: 'application/json' })); const a = document.createElement('a'); a.href = url; a.download = 'spoolio-demo.json'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); } catch (e) { setError((e as Error).message); } }}>Exportar copia JSON</button><button disabled={busy || !state.spools.some(s => s.demoSet === VISUAL_DEMO)} onClick={async () => { if (window.confirm('¿Eliminar las unidades de prueba visual y sus movimientos? Tus otras unidades se conservarán.')) await save({ type: 'removeVisualDemo' }, 'Ejemplos visuales eliminados.'); }}>Eliminar ejemplos visuales</button></div><p className="fine">Ejemplos temporales inspirados en Bambu Lab. Aurora multicolor translúcido es ficticio. Los colores de prueba son orientativos. Los perfiles usados por unidades que hayas creado se conservan al limpiar.</p></section>}<section className="panel"><h2>Unidades retiradas</h2>{!state.spools.some(s => s.retiredAt) && <p>Aquí podrás consultar las unidades retiradas y sus movimientos.</p>}{state.spools.filter(s => s.retiredAt).map(s => <button className="history-row" key={s.id} onClick={() => setSelected(s.id)}>{filamentName(profilesById.get(s.filamentId)!, nameLanguage)}<span>{s.reason} →</span></button>)}</section></div>}
    </>}
    
  </main>{filterOpen && <ModalShell title={tab === 'Catálogo' ? 'Filtrar filamentos' : 'Filtrar bobinas'} close={() => setFilterOpen(false)}><FilterFields resultCount={tab === 'Catálogo' ? catalog.length : visible.length} value={filters} onChange={setFilters} filaments={state.filaments} places={state.places} includeUnits={tab !== 'Catálogo'} showLocation={tab === 'Inventario'} onClose={() => setFilterOpen(false)}/></ModalShell>}{shoppingOpen && <ModalShell title="Lista de la compra" close={() => setShoppingOpen(false)}><ShoppingList work={shoppingWork} filaments={state.filaments} spools={state.spools}/></ModalShell>}{modal && <ModalShell title={modal.type === 'filament' ? modal.value ? 'Editar filamento' : 'Nuevo filamento' : modal.type === 'retire' ? 'Retirar bobina' : modal.value ? 'Editar bobina' : 'Añadir bobina'} close={() => { if (!busy) { setModal(null); setError(''); } }}>{error && <div className="error" role="alert">{error}</div>}{modal.type === 'filament' ? <FilamentForm value={modal.value} busy={busy} onSave={async f => { if (await save({ type: 'saveFilament', filament: f }, 'Filamento guardado.')) setModal(null); }} profiles={state.filaments} brands={brands.data.brands} hasAssociatedSpools={!!modal.value && state.spools.some(s => s.filamentId === modal.value!.id)} onDelete={modal.value ? async () => { if (await save({ type: 'deleteFilament', id: modal.value!.id }, 'Perfil eliminado.')) setModal(null); } : undefined}/> : modal.type === 'spool' ? <SpoolForm initialUids={modal.nfcUids} nameLanguage={nameLanguage} state={state} value={modal.value} filamentId={modal.filamentId} locationId={currentPlace!} busy={busy} onSave={async c => { if (await save(c, 'Bobina guardada.')) { setModal(null); setUnknownUid(''); if (!modal.value && tab === 'Escanear') setTab('Inventario'); } }}/> : <RetireForm lastActive={active.filter(spool => spool.filamentId === modal.value.filamentId).length === 1} busy={busy} cartBusy={shoppingWork.busy} cartError={shoppingWork.error} onAddToCart={async () => {
  if (!shoppingWork.data) { setError('La lista de la compra no está disponible. Actualízala e inténtalo de nuevo.'); return false; }
  const filament = state.filaments.find(item => item.id === modal.value.filamentId)!;
  const item = shoppingWork.data.shopping.find(entry => entry.id === filament.id);
  return shoppingWork.save({ kind: 'shopping', id: filament.id, version: item?.version ?? 0, data: {
    label: item?.data.label ?? `${filament.brand} · ${filament.material} ${filament.variant} · ${filament.name}`.slice(0, 160),
    quantity: (item && !item.data.purchased ? item.data.quantity : 0) + 1,
    notes: item?.data.notes ?? '', purchased: false
  } });
}} onRetire={async reason => {
  if (await save({ type: 'retire', id: modal.value.id, version: modal.value.version, reason }, 'Bobina retirada. Su historial se conserva.')) { setModal(null); setSelected(''); }
}}/>}</ModalShell>}</div>;
}

function Empty({ title, text, action, actionText }: { title: string; text: string; action?: () => void; actionText?: string }) { return <section className="empty"><div className="empty-icon">◎</div><h2>{title}</h2><p>{text}</p>{action && <button className="primary" onClick={action}>{actionText}</button>}</section>; }
function ModalShell({ title, close, children }: { title: string; close: () => void; children: React.ReactNode }) {
  const ref = React.useRef<HTMLDialogElement>(null);
  React.useEffect(() => { ref.current?.showModal(); }, []);
  return <dialog ref={ref} onCancel={e => { e.preventDefault(); close(); }} aria-labelledby="modal-title"><div className="modal-heading"><button type="button" className="modal-back" aria-label="Volver atrás" onClick={close}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M19 12H5m7-7-7 7 7 7"/></svg></button><h2 id="modal-title">{title}</h2><button aria-label="Cerrar" onClick={close}>×</button></div>{children}</dialog>;
}
function SpoolForm({ initialUids, nameLanguage, state, value, filamentId, locationId, busy, onSave }: { initialUids?: string[]; nameLanguage: NameLanguage; state: State; value?: Spool; filamentId?: string; locationId: string; busy: boolean; onSave: (c: Command) => void }) {
  const [uids, setUids] = useState<string[]>(initialUids ?? []);
  const [chosen, setChosen] = useState(value?.filamentId ?? filamentId ?? '');
  const [mounted, setMounted] = useState(value?.mounted ?? true);
  const [chosenLocation, setChosenLocation] = useState(value?.locationId ?? locationId);
  const [search, setSearch] = useState('');
  const [amountIndex, setAmountIndex] = useState<number>(3 - amounts.indexOf(value?.amount ?? amounts[0]));
  const levels = [...amounts].reverse();
  const filament = state.filaments.find(f => f.id === chosen);
  const options = state.filaments.filter(f => matchesFilament(f, search));
  return <form onSubmit={e => { e.preventDefault(); const fields = { locationId: chosenLocation, mounted, amount: levels[amountIndex], filamentId: chosen }; onSave(value ? { type: 'updateSpool', id: value.id, version: value.version, ...fields } : { type: 'createSpool', nfcUids: uids, ...fields }); }}><fieldset disabled={busy}><div className="filament-picker"><label>Buscar filamento<input type="search" placeholder="Marca, material o nombre en español o inglés" value={search} onChange={e => setSearch(e.target.value)}/></label><FilamentScrollList>{options.map(f => <button type="button" key={f.id} aria-pressed={chosen === f.id} onClick={() => setChosen(f.id)}><HeliceIcono colores={f.colors.map(c => c.hex)} translucido={f.translucent} finishes={f.finishes ?? []} finishColor={f.finishColor} size={52}/><span className="filament-option-description"><strong>{filamentName(f, nameLanguage)}</strong><span>{titleOf(f)}</span></span></button>)}{!options.length && <p role="status">No hay filamentos con esa búsqueda.</p>}</FilamentScrollList></div>{filament && <div className="filament-preview"><Swatch filament={filament} mounted={mounted}/></div>}<div className={`spool-editor-controls${value ? ' editing-spool-controls' : ''}`}>{!value && <div className="spool-editor-location"><span className="control-label">Ubicación</span><SpoolLocationButton compact places={state.places} locationId={chosenLocation} busy={busy} onMove={async id => { setChosenLocation(id); return true; }}/></div>}<div className="spool-editor-format"><span className="control-label">Formato</span><button type="button" className="format-toggle" aria-label="Montada en carrete" aria-pressed={mounted} title={mounted ? 'Cambiar a refill sin carrete' : 'Cambiar a montada en carrete'} onClick={() => setMounted(!mounted)}><BobinaIcono colores={['#A3A3A3']} montadaEnCarrete={!mounted} size={82} decorative/></button></div><div className="amount-control" style={{ '--amount-color': amountColors[levels[amountIndex]] } as React.CSSProperties}><label>Cantidad aproximada<input type="range" min="0" max="3" step="1" value={amountIndex} aria-valuetext={levels[amountIndex]} onChange={e => setAmountIndex(Number(e.target.value))}/></label><div className="amount-stops">{levels.map((level, i) => <button type="button" key={level} aria-label={`Cantidad ${level}`} aria-pressed={i === amountIndex} onClick={() => setAmountIndex(i)}><span className="amount-dot"/><span>{level}</span></button>)}</div></div></div>{!value && <section className="nfc-registration"><h3>Etiquetas NFC</h3><p className="fine">Lee la primera etiqueta y después la del otro lateral. Si alguna está estropeada o no disponible, puedes guardar sin ella y añadirla más tarde.</p>{uids.map(uid => <div key={uid}><code>{uid}</code><button type="button" aria-label={`Quitar etiqueta ${uid}`} onClick={() => setUids(uids.filter(u => u !== uid))}>×</button></div>)}<NfcScanButton className="add-nfc-button" label={uids.length === 0 ? 'Leer primera etiqueta' : uids.length === 1 ? 'Leer segunda etiqueta' : 'Leer otra etiqueta'} onRead={uid => { if (uids.includes(uid)) throw new Error('Es la misma etiqueta. Acerca la del otro lateral.'); const known = findSpoolByUid(state, uid); if (known) throw new Error('Esta etiqueta ya está asociada a una bobina. Consúltala desde Escanear.'); setUids([...uids, uid]); }}><AddNfcIcon/></NfcScanButton><p className="fine">{uids.length} etiquetas leídas. Guardar sin las demás es válido.</p></section>}<div className="form-actions"><button className="save-icon-button" disabled={!filament} aria-label="Guardar bobina" title="Guardar bobina"><SaveIcon/></button></div></fieldset></form>;
}

const root = createRoot(document.getElementById('root')!);
try { root.render(remoteMode ? <RemoteSession client={remoteClient()}>{(state, actor, repo, logout, changePassword) => <App key={actor} initial={state} remoteActor={actor} repository={repo} logout={logout} changePassword={changePassword}/>}</RemoteSession> : <App initial={repository.read()} repository={repository}/>); }
catch (e) { root.render(<main><h1>No se puede abrir Spoolio</h1><p role="alert">{(e as Error).message}</p></main>); }
