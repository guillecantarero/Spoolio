import { CatalogCard } from './CatalogCard';
import { DeferredCard } from './DeferredCard';
import { catalogOrders, orderCatalog, validCatalogOrder, type CatalogOrder } from './catalogOrder';
import { PasswordSettings, type ChangePassword } from "./PasswordSettings";
import { RemoteSession } from './RemoteSession';
import { remoteMode, remoteClient } from './supabaseRepository';
import { SpoolLocationButton } from './SpoolLocationButton';
import { DeviceSettings } from './DeviceSettings';
import { FilamentActionIcon } from './FilamentActionIcon';
import { NfcRadar } from './NfcRadar';
import { AddNfcIcon } from './AddNfcIcon';
import { SpoolActionIcon } from './SpoolActionIcon';
import { NfcScanButton } from './NfcScanButton';
import { findSpoolByUid } from './domain';
import { orderInventory, orderOptions, validOrder, type InventoryOrder } from './inventoryOrder';
import { filamentName, matchesFilament, type NameLanguage } from './filamentNames';
import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { amounts, type Amount, type Command, type Distribution, type Filament, type Spool, type State } from './domain';
import { LocalDemoRepository, type Repository } from './repository';
import { VISUAL_DEMO } from './visualExamples';
import { BobinaIcono } from './BobinaIcono';
import { HeliceIcono } from './HeliceIcono';
import './style.css';
import './theme.css';
import { NavigationIcon, ScanShape } from './NavigationIcon';

const repository = new LocalDemoRepository(localStorage);
const tabs = ['Mis bobinas', 'Inventario', 'Escanear', 'Catálogo', 'Configuración'] as const;

type Tab = typeof tabs[number];
type Modal = { type: 'filament'; value?: Filament; thenSpool?: boolean; nfcUids?: string[] } | { type: 'spool'; value?: Spool; filamentId?: string; nfcUids?: string[] } | { type: 'retire'; value: Spool };
const nameOf = (s: State, id?: string) => s.places.find(p => p.id === id)?.name ?? '—';
const titleOf = (f: Filament) => `${f.brand} · ${f.material}${f.variant ? ' ' + f.variant : ''}`;
function Swatch({ filament, small = false, mounted = true }: { filament: Filament; small?: boolean; mounted?: boolean }) {
  return <BobinaIcono colores={filament.colors.map(c => c.hex)} montadaEnCarrete={mounted} translucido={filament.translucent} size={small ? 76 : 190} decorative/>;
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
  const [scanSession, setScanSession] = useState(0);
  React.useLayoutEffect(() => { document.documentElement.dataset.section = String(tabs.indexOf(tab)); }, [tab]);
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
  const [place, setPlace] = useState('');
  const [material, setMaterial] = useState('');
  const [brand, setBrand] = useState('');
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
  const [linkTarget, setLinkTarget] = useState('');
  async function handleScan(uid: string) {
    try {
    const latest = await repository.read(); setState(latest);
    const found = findSpoolByUid(latest, uid);
    setUnknownUid(''); setLinkTarget(''); setError(''); setNotice('');
    if (found) { setSelected(found.id); setNotice(found.retiredAt ? 'Esta etiqueta corresponde a una bobina retirada.' : 'Bobina identificada.'); }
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
  const catalog = React.useMemo(() => orderCatalog(state.filaments.filter(f => matchesFilament(f, query) && (!material || f.material === material) && (!brand || f.brand === brand)), catalogOrder, nameLanguage), [state.filaments, query, material, brand, catalogOrder, nameLanguage]);
  const currentPlace = state.places.find(p => p.userId === actor)?.id;
  const selectedSpool = state.spools.find(s => s.id === selected);
  const selectedFilament = state.filaments.find(f => f.id === selectedSpool?.filamentId);
  function matches(f: Filament) { return matchesFilament(f, query) && (!material || f.material === material) && (!brand || f.brand === brand); }
  const filteredUnits = React.useMemo(() => active.filter(s => (tab !== 'Mis bobinas' || s.locationId === currentPlace) && (!place || tab === 'Mis bobinas' || s.locationId === place) && matches(profilesById.get(s.filamentId)!)), [active, tab, currentPlace, place, profilesById, query, material, brand]);
  const effectiveOrder = tab === 'Mis bobinas' && inventoryOrder === 'location' ? 'name' : inventoryOrder;
  const visible = React.useMemo(() => orderInventory(filteredUnits, state.filaments, state.places, effectiveOrder, nameLanguage), [filteredUnits, state.filaments, state.places, effectiveOrder, nameLanguage]);
  function changeTab(value: Tab) { if (value === 'Escanear') setScanSession(n => n + 1); setUnknownUid(''); setTab(value); setSelected(''); setQuery(''); setPlace(''); setMaterial(''); setBrand(''); setNotice(''); setError(''); }

  if (!actor) return <div className="welcome"><div className="welcome-card"><div className="wordmark">◉ spoolio</div><span className="eyebrow">PRIMERA VERSIÓN · DEMOSTRACIÓN LOCAL</span><h1>Selecciona tu perfil</h1><div className="profiles">{state.users.map(u => <button key={u.id} onClick={async () => { try { setState(await repository.read()); setActor(u.id); } catch (e) { setError((e as Error).message); } }}><span className="avatar">{u.name[0]}</span><span>Entrar como <strong>{u.name}</strong></span><span>→</span></button>)}</div><p className="fine">Acceso de demostración, sin contraseña. Las cuentas reales y la sincronización se conectarán más adelante.</p></div><div className="welcome-art" aria-hidden="true"><div className="reel reel-one"/><div className="reel reel-two"/><div className="reel reel-three"/></div></div>;

  return <div className="app"><aside><div className="wordmark">◉ spoolio</div><nav aria-label="Navegación principal">{tabs.map((t, i) => <button key={t} aria-label={t} aria-current={tab === t ? "page" : undefined} className={`nav-item nav-item-${i} ${tab === t ? "active" : ""}`} onClick={() => changeTab(t)}>{i === 2 ? <><ScanShape/><span className="scan-composite" aria-hidden="true"><BobinaIcono colores={["#A3A3A3"]} size={58} decorative/><NavigationIcon index={2}/></span></> : <NavigationIcon index={i}/>}{i !== 2 && <span className="nav-label">{t}</span>}</button>)}</nav><div className="account"><span className="avatar">{state.users.find(u => u.id === actor)!.name[0]}</span><div><strong>{state.users.find(u => u.id === actor)!.name}</strong><small>Inventario compartido{!remoteActor && ' · demo'}</small></div></div></aside><main>

    <header><div><h1>{selectedSpool ? 'Ficha de bobina' : tab}</h1></div>{!selected && (tab === 'Mis bobinas' || tab === 'Inventario') && <button className="add-filament-icon add-spool-icon" aria-label="Añadir bobina" title="Añadir bobina" onClick={() => open({ type: 'spool' })}><FilamentActionIcon action="add"/></button>}{!selected && tab === 'Catálogo' && <button className="add-filament-icon" aria-label="Añadir filamento" title="Añadir filamento" onClick={() => open({ type: 'filament' })}><HeliceIcono colores={["#A3A3A3"]} size={48}/><svg className="add-filament-plus" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round"/></svg></button>}{!selected && tab === 'Configuración' && <button className="add-filament-icon theme-icon-button" onClick={toggleTheme} aria-label={theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'} title={theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}><svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">{theme === 'dark' ? <><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"/></> : <path d="M20.8 13.1A9 9 0 0 1 10.9 3.2 9 9 0 1 0 20.8 13.1Z"/>}</svg></button>}</header>
    {remoteActor && syncStatus && <div className="sync-state" role="status">{syncStatus}</div>}
    {!selected && (tab === 'Inventario' || tab === 'Mis bobinas') && <div className="stats"><div><strong>{active.filter(s => s.locationId === currentPlace).length}</strong><span>contigo</span></div><div><strong>{active.length}</strong><span>total en inventario</span></div></div>}
    {notice && <div className="save-toast"><span role="status" aria-live="polite" aria-atomic="true">{notice}</span><button type="button" aria-label="Cerrar notificación" onClick={() => setNotice('')}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></button></div>}{error && !modal && <div className="error" role="alert">{error}</div>}
    {selectedSpool && selectedFilament ? <section className="detail"><button className="text-button" onClick={() => setSelected('')}>← Volver al inventario</button><div className="detail-top"><Swatch filament={selectedFilament} mounted={selectedSpool.mounted}/><div><span className="eyebrow">{titleOf(selectedFilament)}</span><h2>{filamentName(selectedFilament, nameLanguage)}</h2><p>Unidad {selectedSpool.id.slice(0, 8)}</p>{selectedFilament.translucent && <p>Translúcido</p>}{selectedSpool.demoSet && <p className="fine">Unidad de prueba visual</p>}</div></div><div className="facts"><div><small>Ubicación actual</small><strong>{nameOf(state, selectedSpool.locationId)}</strong></div><div><small>Formato</small><strong>{selectedSpool.mounted ? 'Montada en carrete' : 'Refill sin montar'}</strong></div><div><small>Cantidad aproximada</small><strong>{selectedSpool.amount}</strong></div></div>{selectedSpool.retiredAt ? <div className="notice">Unidad retirada · {selectedSpool.reason}. Su historial se conserva.</div> : <div className="spool-actions"><SpoolLocationButton key={selectedSpool.id} places={state.places} locationId={selectedSpool.locationId} currentPlace={currentPlace} busy={busy} onMove={locationId => save({ type: 'updateSpool', id: selectedSpool.id, version: selectedSpool.version, locationId, mounted: selectedSpool.mounted, amount: selectedSpool.amount }, '')}/><button className="spool-action" disabled={busy} aria-label="Editar bobina" title="Editar bobina" onClick={() => open({ type: 'spool', value: selectedSpool })}><SpoolActionIcon action="edit"/></button><button className="spool-action retire-action" disabled={busy} aria-label="Retirar bobina" title="Retirar bobina" onClick={() => open({ type: 'retire', value: selectedSpool })}><SpoolActionIcon action="retire"/></button></div>}<h3>Etiquetas NFC</h3>{(selectedSpool.nfcUids ?? []).length ? <ul>{selectedSpool.nfcUids!.map(uid => <li key={uid}><code>{uid}</code></li>)}</ul> : <p>Sin etiquetas asociadas.</p>}{!selectedSpool.retiredAt && <NfcScanButton className="add-nfc-button" label="Añadir etiqueta NFC" disabled={busy} onRead={async uid => { await save({ type: 'linkNfc', id: selectedSpool.id, version: selectedSpool.version, uid }, 'Etiqueta asociada a la bobina.'); }}><AddNfcIcon/></NfcScanButton>}<h3>Historial</h3><p className="fine">{remoteActor ? 'Fechas registradas por el servidor.' : 'Las fechas de esta demo proceden del reloj del dispositivo.'}</p>{historyStatus && <p role="status">{historyStatus}</p>}<ol className="timeline">{(repository.readHistory ? history : state.events).filter(e => e.spoolId === selectedSpool.id).slice().reverse().map(e => <li key={e.id}><strong>{e.type === 'alta' ? `Registrada en ${nameOf(state, e.to)}` : e.type === 'traslado' ? `${nameOf(state, e.from)} → ${nameOf(state, e.to)}` : e.type === 'retirada' ? `Retirada: ${e.detail}` : e.detail}</strong><small>{state.users.find(u => u.id === e.actorId)?.name} · {new Date(e.at).toLocaleString('es-ES')}</small></li>)}</ol></section> : <>
    {(tab === 'Inventario' || tab === 'Mis bobinas' || tab === 'Catálogo') && <><div className="filters"><label className="search"><span className="sr-only">Buscar</span><input placeholder="Buscar marca, material, color o hexadecimal…" value={query} onChange={e => setQuery(e.target.value)}/></label><select aria-label="Filtrar por marca" value={brand} onChange={e => setBrand(e.target.value)}><option value="">Todas las marcas</option>{[...new Set(state.filaments.map(f => f.brand))].map(v => <option key={v}>{v}</option>)}</select><select aria-label="Filtrar por material" value={material} onChange={e => setMaterial(e.target.value)}><option value="">Todos los materiales</option>{[...new Set(state.filaments.map(f => f.material))].map(v => <option key={v}>{v}</option>)}</select>{tab === 'Inventario' && <select aria-label="Filtrar por ubicación" value={place} onChange={e => setPlace(e.target.value)}><option value="">Todas las ubicaciones</option>{state.places.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select>}</div></>}
    {(tab === 'Inventario' || tab === 'Mis bobinas') && <><div className="inventory-toolbar"><span>{visible.length} unidades</span><select className="order-select" aria-label="Ordenar por" value={effectiveOrder} onChange={e => changeOrder(e.target.value as InventoryOrder)}>{Object.entries(orderOptions).filter(([value]) => tab !== 'Mis bobinas' || value !== 'location').map(([value, label]) => <option key={value} value={value}>Ordenar: {label}</option>)}</select><div className="view-switch" role="group" aria-label="Vista del inventario"><button aria-pressed={view === 'grid'} aria-label="Vista cuadrícula" onClick={() => changeView('grid')}>▦ <span>Cuadrícula</span></button><button aria-pressed={view === 'list'} aria-label="Vista lista" onClick={() => changeView('list')}>☰ <span>Lista</span></button></div></div><div className={`inventory-items inventory-${view}`}>{visible.map(s => { const f = profilesById.get(s.filamentId)!; return <button className="spool-card" key={s.id} onClick={() => setSelected(s.id)}><div className="card-art"><Swatch filament={f} mounted={s.mounted}/></div><div className="card-body"><small>{f.brand}</small><span className="card-material">{f.material} {f.variant}</span><h2>{filamentName(f, nameLanguage)}</h2>{tab === 'Inventario' && <span className="spool-location">{nameOf(state, s.locationId)}</span>}<span className="sr-only">{s.mounted ? 'Montada en carrete' : 'Refill'} · {f.translucent ? 'Translúcido' : 'Opaco'}</span></div><RemainingBar amount={s.amount}/></button>; })}</div>{!visible.length && <Empty title={active.length ? 'No hay bobinas con estos filtros' : 'Sin bobinas'} text="Usa el botón central para escanear o añadir manualmente."/>}</>}
    {tab === 'Catálogo' && <><div className="inventory-toolbar"><span>{catalog.length} perfiles</span><select className="order-select" aria-label="Ordenar filamentos por" value={catalogOrder} onChange={e => changeCatalogOrder(e.target.value as CatalogOrder)}>{Object.entries(catalogOrders).map(([value, label]) => <option key={value} value={value}>Ordenar: {label}</option>)}</select></div><div className="grid catalog-grid">{catalog.map((f, index) => <DeferredCard key={f.id} eager={index < 8} label={filamentName(f, nameLanguage)}>{() => <CatalogCard f={f} count={unitCounts.get(f.id) ?? 0} nameLanguage={nameLanguage} onEdit={editCatalogFilament} onAdd={addCatalogSpool}/>}</DeferredCard>)}</div>{!catalog.length && <Empty title="Sin filamentos" text="Añade un filamento al catálogo." action={() => open({ type: 'filament' })} actionText="Crear filamento"/>}</>}
    {tab === 'Escanear' && <section className="scan-hub">{!unknownUid && <NfcRadar key={scanSession} onRead={handleScan} paused={!!modal}/>}{unknownUid && <section className="panel"><h2>Etiqueta nueva</h2><p>UID: <code>{unknownUid}</code></p><button className="primary" onClick={() => open({ type: 'spool', nfcUids: [unknownUid] })}>Crear bobina con esta etiqueta</button><label>O asociar a una bobina existente<select value={linkTarget} onChange={e => setLinkTarget(e.target.value)}><option value="">Selecciona una bobina</option>{active.map(spool => <option key={spool.id} value={spool.id}>{filamentName(state.filaments.find(f => f.id === spool.filamentId)!, nameLanguage)} · {nameOf(state, spool.locationId)} · {spool.id.slice(0, 8)}</option>)}</select></label><button disabled={busy || !linkTarget} onClick={async () => { const target = state.spools.find(s => s.id === linkTarget); if (target && await save({ type: 'linkNfc', id: target.id, version: target.version, uid: unknownUid }, 'Etiqueta asociada.')) { setSelected(target.id); setUnknownUid(''); } }}>Asociar etiqueta</button></section>}</section>}
    {tab === 'Configuración' && <div className="settings"><DeviceSettings/><section className="panel"><h2>Nombres de filamentos</h2><label>Idioma de los nombres<select aria-label="Idioma de los nombres" value={nameLanguage} onChange={e => changeNameLanguage(e.target.value as NameLanguage)}><option value="es">Español</option><option value="en">English</option></select></label><p className="fine">Busca en ambos idiomas. Si falta una traducción, se muestra el nombre disponible. Los menús siguen en español.</p></section><section className="panel"><h2>{remoteActor ? 'Tu cuenta' : 'Tu perfil de demostración'}</h2><form onSubmit={async e => { e.preventDefault(); const data = new FormData(e.currentTarget); await save({ type: 'rename', name: String(data.get('name')) }, 'Nombre actualizado.'); }}><label>Nombre visible<input key={actor + state.users.find(u => u.id === actor)!.name} name="name" required maxLength={80} defaultValue={state.users.find(u => u.id === actor)!.name}/></label><button disabled={busy} className="primary">Guardar nombre</button></form><button className="text-button" onClick={async () => { try { if (logout) await logout(); else { setActor(''); setSelected(''); } } catch (e) { setError((e as Error).message); } }}>{remoteActor ? 'Cerrar sesión' : 'Cambiar perfil'}</button></section>{changePassword && <PasswordSettings changePassword={changePassword} onSaved={() => setNotice("Contraseña actualizada.")}/>}{!remoteActor && <section className="panel"><h2>Datos locales</h2><p>No hay conexión a una base de datos ni sincronización entre dispositivos. Los datos sobreviven a una recarga, pero se pierden si borras el almacenamiento del navegador.</p><div className="actions"><button onClick={() => { const url = URL.createObjectURL(new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' })); const a = document.createElement('a'); a.href = url; a.download = 'spoolio-demo.json'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); }}>Exportar copia JSON</button><button disabled={busy || !state.spools.some(s => s.demoSet === VISUAL_DEMO)} onClick={async () => { if (window.confirm('¿Eliminar las unidades de prueba visual y sus movimientos? Tus otras unidades se conservarán.')) await save({ type: 'removeVisualDemo' }, 'Ejemplos visuales eliminados.'); }}>Eliminar ejemplos visuales</button></div><p className="fine">Ejemplos temporales inspirados en Bambu Lab. Aurora multicolor translúcido es ficticio. Los colores de prueba son orientativos. Los perfiles usados por unidades que hayas creado se conservan al limpiar.</p></section>}<section className="panel"><h2>Unidades retiradas</h2>{!state.spools.some(s => s.retiredAt) && <p>Aquí podrás consultar las unidades retiradas y sus movimientos.</p>}{state.spools.filter(s => s.retiredAt).map(s => <button className="history-row" key={s.id} onClick={() => setSelected(s.id)}>{filamentName(profilesById.get(s.filamentId)!, nameLanguage)}<span>{s.reason} →</span></button>)}</section></div>}
    </>}
    
  </main>{modal && <ModalShell title={modal.type === 'filament' ? modal.value ? 'Editar filamento' : 'Nuevo filamento' : modal.type === 'retire' ? 'Retirar bobina' : modal.value ? 'Editar bobina' : 'Añadir bobina'} close={() => { if (!busy) { setModal(null); setError(''); } }}>{error && <div className="error" role="alert">{error}</div>}{modal.type === 'filament' ? <FilamentForm value={modal.value} busy={busy} onSave={async f => { if (await save({ type: 'saveFilament', filament: f }, 'Filamento guardado.')) setModal(modal.thenSpool ? { type: 'spool', filamentId: f.id, nfcUids: modal.nfcUids } : null); }} onDelete={modal.value && !state.spools.some(s => s.filamentId === modal.value!.id) ? async () => { if (await save({ type: 'deleteFilament', id: modal.value!.id }, 'Perfil eliminado.')) setModal(null); } : undefined}/> : modal.type === 'spool' ? <SpoolForm initialUids={modal.nfcUids} nameLanguage={nameLanguage} state={state} value={modal.value} filamentId={modal.filamentId} locationId={currentPlace!} busy={busy} newFilament={uids => open({ type: 'filament', thenSpool: true, nfcUids: uids })} onSave={async c => { if (await save(c, 'Bobina guardada.')) { setModal(null); setUnknownUid(''); if (!modal.value && tab === 'Escanear') setTab('Inventario'); } }}/> : <form onSubmit={async e => { e.preventDefault(); const reason = new FormData(e.currentTarget).get('reason') as 'agotada' | 'retirada manual'; if (await save({ type: 'retire', id: modal.value.id, version: modal.value.version, reason }, 'Bobina retirada. Su historial se conserva.')) { setModal(null); setSelected(''); } }}><p>Dejará de aparecer en Inventario y Mis bobinas. Conservaremos el filamento del catálogo, la muestra y el historial.</p><label>Motivo<select name="reason"><option value="agotada">Filamento agotado</option><option value="retirada manual">Otra retirada manual</option></select></label><button className="primary" disabled={busy}>Confirmar retirada</button></form>}</ModalShell>}</div>;
}

function Empty({ title, text, action, actionText }: { title: string; text: string; action?: () => void; actionText?: string }) { return <section className="empty"><div className="empty-icon">◎</div><h2>{title}</h2><p>{text}</p>{action && <button className="primary" onClick={action}>{actionText}</button>}</section>; }
function ModalShell({ title, close, children }: { title: string; close: () => void; children: React.ReactNode }) {
  const ref = React.useRef<HTMLDialogElement>(null);
  React.useEffect(() => { ref.current?.showModal(); }, []);
  return <dialog ref={ref} onCancel={e => { e.preventDefault(); close(); }} aria-labelledby="modal-title"><div className="modal-heading"><h2 id="modal-title">{title}</h2><button aria-label="Cerrar" onClick={close}>×</button></div>{children}</dialog>;
}
function FilamentForm({ value, busy, onSave, onDelete }: { value?: Filament; busy: boolean; onSave: (f: Filament) => void; onDelete?: () => void }) {
  const [colors, setColors] = useState(value?.colors ?? [{ hex: '#527E68', name: '' }]);
  const [distribution, setDistribution] = useState<Distribution>(value?.distribution ?? 'unicolor');
  const [translucent, setTranslucent] = useState(value?.translucent ?? false);
  const visibleColors = distribution === 'unicolor' ? colors.slice(0, 1) : colors;
  return <form onSubmit={e => { e.preventDefault(); const d = new FormData(e.currentTarget); onSave({ id: value?.id ?? crypto.randomUUID(), brand: String(d.get('brand')), material: String(d.get('material')), variant: String(d.get('variant')), name: String(d.get('name')), nameEn: String(d.get('nameEn')), distribution, colors: visibleColors, translucent, demoSet: value?.demoSet, sample: d.get('sample') === 'on' }); }}><fieldset disabled={busy}><div className="form-grid"><label>Marca<input name="brand" required maxLength={100} defaultValue={value?.brand} placeholder="Ej. Bambu Lab"/></label><label>Material<input name="material" required maxLength={100} defaultValue={value?.material} placeholder="Ej. PLA"/></label></div><label>Variante (opcional)<input name="variant" maxLength={100} defaultValue={value?.variant} placeholder="Basic, Matte, Silk…"/></label><label>Nombre en español<input name="name" required maxLength={120} defaultValue={value?.name} placeholder="Ej. Naranja"/></label><label>Nombre en inglés (opcional)<input name="nameEn" maxLength={120} defaultValue={value?.nameEn} placeholder="Ej. Orange"/></label><div className="filament-appearance-controls"><div role="group" aria-label="Distribución del color" className="filament-distribution"><button type="button" aria-label="Color sólido" aria-pressed={distribution === 'unicolor'} onClick={() => setDistribution('unicolor')}><HeliceIcono colores={['#E89B52']} size={64}/><span>Sólido</span></button><button type="button" aria-label="Gradiente" aria-pressed={distribution !== 'unicolor'} onClick={() => setDistribution('gradiente')}><HeliceIcono colores={['#8862CF', '#E58DA8', '#EDC76B']} size={64}/><span>Gradiente</span></button></div><button type="button" className="filament-translucent" aria-label="Filamento translúcido" aria-pressed={translucent} onClick={() => setTranslucent(!translucent)}><HeliceIcono colores={distribution === 'unicolor' ? ['#E89B52'] : ['#8862CF', '#E58DA8', '#EDC76B']} translucido size={64}/><span>Translúcido</span></button></div><div className="filament-preview" aria-label="Previsualización del filamento"><BobinaIcono colores={visibleColors.map(c => c.hex)} montadaEnCarrete translucido={translucent} size={150}/><BobinaIcono colores={visibleColors.map(c => c.hex)} montadaEnCarrete={false} translucido={translucent} size={150}/></div><p className="fine">{distribution === 'unicolor' ? 'Un único color para el filamento sólido.' : 'Los colores se representarán en este orden.'}</p>{visibleColors.map((c, i) => <div className="color-row" key={i}><input aria-label={`Selector de color ${i + 1}`} type="color" value={/^#[0-9a-f]{6}$/i.test(c.hex) ? c.hex : '#000000'} onChange={e => setColors(colors.map((v, n) => n === i ? { ...v, hex: e.target.value } : v))}/><label><span className="sr-only">Hexadecimal {i + 1}</span><input aria-label={`Hexadecimal ${i + 1}`} required pattern="#[0-9a-fA-F]{6}" value={c.hex} onChange={e => setColors(colors.map((v, n) => n === i ? { ...v, hex: e.target.value } : v))}/></label>{distribution !== 'unicolor' && <button type="button" aria-label={`Subir color ${i + 1}`} disabled={i === 0} onClick={() => { const copy = [...colors]; [copy[i - 1], copy[i]] = [copy[i], copy[i - 1]]; setColors(copy); }}><svg className="color-action-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 19V5m-6 6 6-6 6 6"/></svg></button>}<button type="button" aria-label={`Eliminar color ${i + 1}`} disabled={visibleColors.length === 1} onClick={() => setColors(colors.filter((_, n) => n !== i))}><svg className="color-action-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></button></div>)}{distribution !== 'unicolor' && <button type="button" onClick={() => setColors([...colors, { hex: '#D796A4', name: '' }])}>＋ Añadir color</button>}<label className="check"><input type="checkbox" name="sample" defaultChecked={value?.sample}/> Muestra hecha</label><div className="actions"><button className="primary">Guardar filamento</button>{onDelete && <button type="button" className="danger" onClick={onDelete}>Eliminar perfil sin unidades</button>}</div></fieldset></form>;
}
function SpoolForm({ initialUids, nameLanguage, state, value, filamentId, locationId, busy, newFilament, onSave }: { initialUids?: string[]; nameLanguage: NameLanguage; state: State; value?: Spool; filamentId?: string; locationId: string; busy: boolean; newFilament: (uids: string[]) => void; onSave: (c: Command) => void }) {
  const [uids, setUids] = useState<string[]>(initialUids ?? []);
  const [chosen, setChosen] = useState(value?.filamentId ?? filamentId ?? '');
  const [mounted, setMounted] = useState(value?.mounted ?? true);
  const [search, setSearch] = useState('');
  const [amountIndex, setAmountIndex] = useState<number>(3 - amounts.indexOf(value?.amount ?? amounts[0]));
  const levels = [...amounts].reverse();
  const filament = state.filaments.find(f => f.id === chosen);
  const options = state.filaments.filter(f => matchesFilament(f, search));
  return <form onSubmit={e => { e.preventDefault(); const d = new FormData(e.currentTarget); const fields = { locationId: value?.locationId ?? String(d.get('location')), mounted, amount: levels[amountIndex], filamentId: chosen }; onSave(value ? { type: 'updateSpool', id: value.id, version: value.version, ...fields } : { type: 'createSpool', nfcUids: uids, ...fields }); }}><fieldset disabled={busy}><div className="filament-picker"><label>Buscar filamento<input type="search" placeholder="Marca, material o nombre en español o inglés" value={search} onChange={e => setSearch(e.target.value)}/></label><div className="filament-options" role="group" aria-label="Resultados de filamentos">{options.map(f => <button type="button" key={f.id} aria-pressed={chosen === f.id} onClick={() => setChosen(f.id)}><HeliceIcono colores={f.colors.map(c => c.hex)} translucido={f.translucent} size={52}/><span className="filament-option-description"><strong>{filamentName(f, nameLanguage)}</strong><span>{titleOf(f)}</span></span></button>)}{!options.length && <p role="status">No hay filamentos con esa búsqueda.</p>}</div></div>{!value && <button type="button" className="text-button" onClick={() => newFilament(uids)}>＋ Crear un filamento nuevo</button>}{filament && <div className="filament-preview"><Swatch filament={filament} mounted={mounted}/></div>}{!value && <label>Ubicación<select name="location" defaultValue={locationId}>{state.places.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>}<div className="spool-editor-controls"><div><span className="control-label">Formato</span><button type="button" className="format-toggle" aria-label="Montada en carrete" aria-pressed={mounted} title={mounted ? 'Cambiar a refill sin carrete' : 'Cambiar a montada en carrete'} onClick={() => setMounted(!mounted)}><BobinaIcono colores={['#A3A3A3']} montadaEnCarrete={!mounted} size={82} decorative/></button></div><div className="amount-control" style={{ '--amount-color': amountColors[levels[amountIndex]] } as React.CSSProperties}><label>Cantidad aproximada<input type="range" min="0" max="3" step="1" value={amountIndex} aria-valuetext={levels[amountIndex]} onChange={e => setAmountIndex(Number(e.target.value))}/></label><div className="amount-stops">{levels.map((level, i) => <button type="button" key={level} aria-label={`Cantidad ${level}`} aria-pressed={i === amountIndex} onClick={() => setAmountIndex(i)}><span className="amount-dot"/><span>{level}</span></button>)}</div></div></div>{!value && <section className="nfc-registration"><h3>Etiquetas NFC</h3><p className="fine">Lee la primera etiqueta y después la del otro lateral. Si alguna está estropeada o no disponible, puedes guardar sin ella y añadirla más tarde.</p>{uids.map(uid => <div key={uid}><code>{uid}</code><button type="button" aria-label={`Quitar etiqueta ${uid}`} onClick={() => setUids(uids.filter(u => u !== uid))}>×</button></div>)}<NfcScanButton className="add-nfc-button" label={uids.length === 0 ? 'Leer primera etiqueta' : uids.length === 1 ? 'Leer segunda etiqueta' : 'Leer otra etiqueta'} onRead={uid => { if (uids.includes(uid)) throw new Error('Es la misma etiqueta. Acerca la del otro lateral.'); const known = findSpoolByUid(state, uid); if (known) throw new Error('Esta etiqueta ya está asociada a una bobina. Consúltala desde Escanear.'); setUids([...uids, uid]); }}><AddNfcIcon/></NfcScanButton><p className="fine">{uids.length} etiquetas leídas. Guardar sin las demás es válido.</p></section>}<button className="primary" disabled={!filament}>Guardar bobina</button></fieldset></form>;
}

const root = createRoot(document.getElementById('root')!);
try { root.render(remoteMode ? <RemoteSession client={remoteClient()}>{(state, actor, repo, logout, changePassword) => <App key={actor} initial={state} remoteActor={actor} repository={repo} logout={logout} changePassword={changePassword}/>}</RemoteSession> : <App initial={repository.read()} repository={repository}/>); }
catch (e) { root.render(<main><h1>No se puede abrir Spoolio</h1><p role="alert">{(e as Error).message}</p></main>); }
