import { RemoteCache, type Revisions } from './remoteCache';
import { validateWork, type WorkCommand, type WorkState } from './work';
import { createClient } from '@supabase/supabase-js';
import type { Command, Filament, State } from './domain';
import type { Repository } from './repository';
import type { BrandState } from './brands';

const url = import.meta.env.VITE_SUPABASE_URL?.trim();
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim();
export const remoteMode = import.meta.env.VITE_DATA_MODE === 'supabase';
export function remoteClient() {
  if (!url || !key) throw new Error('Falta configurar Supabase. Revisa las variables locales del proyecto.');
  if (!/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/i.test(url)) throw new Error('La URL debe ser la dirección HTTPS del proyecto Supabase.');
  if (key.startsWith('sb_secret_')) throw new Error('Usa una clave pública, nunca una clave secreta en la app.');
  if (key.startsWith('eyJ')) {
    try { if (JSON.parse(atob(key.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).role !== 'anon') throw new Error(); }
    catch { throw new Error('La clave debe ser publishable o anon, nunca service_role.'); }
  }
  return createClient(url, key, { auth: { persistSession: true, autoRefreshToken: true } });
}
export type Client = ReturnType<typeof remoteClient>;
export async function changeAccountPassword(client: Client, current: string, next: string) {
  const { error } = await client.auth.updateUser({ password: next, current_password: current });
  if (!error) return;
  if (error.code === 'invalid_credentials') throw new Error('La contraseña actual no es correcta.');
  if (error.code === 'weak_password') throw new Error('La nueva contraseña no cumple los requisitos de seguridad. Usa una más larga y variada.');
  if (error.code === 'same_password') throw new Error('La nueva contraseña debe ser distinta de la actual.');
  throw new Error('No se pudo cambiar la contraseña. Revisa la contraseña actual y la conexión e inténtalo de nuevo.');
}

export class SupabaseRepository implements Repository {
  async readBrands(_actor: string): Promise<BrandState> { return this.serial(async () => {
    const { data, error } = await this.client.rpc('sp_brand_read', { p_inventory: this.inventoryId });
    if (this.missing(error)) throw new Error('Falta aplicar la migración de marcas en Supabase.');
    if (error) throw this.failure(error);
    return data as BrandState;
  }); }
  async addBrand(name: string, _actor: string): Promise<BrandState> { return this.serial(async () => {
    const { data, error } = await this.client.rpc('sp_brand_add', { p_inventory: this.inventoryId, p_name: name });
    if (error) throw this.failure(error);
    return data as BrandState;
  }); }
  async readWork(): Promise<WorkState> { return this.serial(async () => {
    const { data, error } = await this.client.rpc('sp_work_read', { p_inventory: this.inventoryId });
    if (this.missing(error)) throw new Error('Pedidos y compras aún no están activados en el servidor. Falta aplicar la migración 202612040001_work.sql.');
    if (error) throw this.failure(error);
    if (this.disposed) throw new Error('La sesión ha cambiado.');
    return data as WorkState;
  }); }
  async saveWork(command: WorkCommand, _actor: string): Promise<WorkState> { return this.serial(async () => {
    validateWork(command);
    const { data, error } = await this.client.rpc('sp_work_save', { p_inventory: this.inventoryId, p_command: command });
    if (this.missing(error)) throw new Error('Pedidos y compras aún no están activados en el servidor. Falta aplicar la migración 202612040001_work.sql.');
    if (error) throw this.failure(error);
    if (this.disposed) throw new Error('La sesión ha cambiado.');
    return data as WorkState;
  }); }
  private state: State | null = null;
  private revisions: Revisions | null = null;
  private modern = true;
  private tail: Promise<unknown> = Promise.resolve();
  private listeners = new Set<() => void>();
  private historyCache = new Map<string, State['events']>();
  private disposed = false;
  status = 'Actualizando…';
  onDenied?: () => void;
  constructor(private client: Client, public inventoryId = '', private cache?: RemoteCache) {
    const cached = cache?.read();
    if (cached && (!inventoryId || cached.inventoryId === inventoryId)) { this.inventoryId = cached.inventoryId; this.state = cached.state; this.revisions = cached.revisions; this.status = 'Mostrando copia guardada · actualizando…'; }
  }
  peek() { return this.state; }
  subscribe = (listener: () => void) => { this.listeners.add(listener); return () => { this.listeners.delete(listener); }; };
  private emit() { this.listeners.forEach(fn => fn()); }
  clear() { this.cache?.clear(); this.state = null; this.revisions = null; this.historyCache.clear(); }
  dispose() { this.disposed = true; this.listeners.clear(); }
  private serial<T>(work: () => Promise<T>): Promise<T> {
    const next = this.tail.then(() => { if (this.disposed) throw new Error('La sesión ha cambiado.'); return work(); });
    this.tail = next.catch(() => {}); return next;
  }
  private missing(error: { code?: string } | null) { return error?.code === 'PGRST202' || error?.code === '42883'; }
  private failure(error: { code?: string; message: string }): Error {
    if (this.disposed) return new Error('La sesión ha cambiado.');
    if (error.code === '42501' || error.code === 'PGRST301' || error.code === 'PGRST303') { this.clear(); this.onDenied?.(); }
    this.status = 'No se ha podido actualizar · los datos pueden estar desactualizados'; this.emit();
    if (error.code === '23505') return new Error('Esta etiqueta o identificador ya está registrado.');
    if (error.code === '23503') return new Error('La operación tiene referencias no válidas o datos asociados que deben conservarse.');
    return new Error(error.message || 'No se pudo conectar al inventario.');
  }
  private accept(data: State | ({ inventoryId: string; revisions: Revisions } & Partial<State>), modern: boolean): State {
    if (this.disposed) throw new Error('La sesión ha cambiado.');
    const previous = this.state;
    if (modern) {
      const update = data as { inventoryId: string; revisions: Revisions } & Partial<State>;
      if (this.revisions?.inventory !== update.revisions.inventory) this.historyCache.clear();
      this.inventoryId = update.inventoryId; this.revisions = update.revisions;
      const changed = !this.state || !!(update.filaments || update.spools || update.users || update.places);
      if (changed) this.state = { schema: 1, visualDemoInitialized: true, ...this.state, ...update, events: [] } as State;
    } else { this.state = data as State; this.revisions = null; this.historyCache.clear(); }
    if (this.cache && (!this.state!.users.some(u => u.id === this.cache!.actor) || !this.state!.places.some(p => p.userId === this.cache!.actor))) {
      throw this.failure({ code: '42501', message: 'Falta configurar tu usuario o ubicación.' });
    }
    if (previous !== this.state) this.cache?.write(this.inventoryId, this.state!, this.revisions);
    this.status = ''; this.emit();
    return this.state!;
  }
  async read(): Promise<State> { return this.serial(async () => {
    if (this.modern) {
      const { data, error } = await this.client.rpc('sp_sync', { p_inventory: this.inventoryId || null, p_known: this.revisions });
      if (!error) return this.accept(data, true);
      if (!this.missing(error)) throw this.failure(error);
      this.modern = false;
    }
    if (!this.inventoryId) {
      const { data, error } = await this.client.from('sp_inventories').select('id').limit(2);
      if (error) throw this.failure(error);
      if (data.length !== 1) throw this.failure({ code: '42501', message: 'Tu cuenta debe estar asociada a un inventario. Pide al administrador que revise tu acceso.' });
      this.inventoryId = data[0].id;
    }
    const { data, error } = await this.client.rpc('sp_snapshot', { p_inventory: this.inventoryId });
    if (error) throw this.failure(error);
    return this.accept(data, false);
  }); }
  async execute(command: Command, _actorId: string, expected?: Filament | null): Promise<State> { return this.serial(async () => {
    // Always wait for the server transaction; there is no offline write queue.
    if (!this.inventoryId) throw new Error('Espera a que se conecte el inventario.');
    if (command.type === 'restoreSpool' || command.type === 'deleteSpool') {
      const { data, error } = await this.client.rpc('sp_retired_spool', { p_inventory: this.inventoryId, p_spool: command.id, p_version: command.version, p_action: command.type, p_known: this.modern ? this.revisions : null });
      if (this.missing(error)) throw new Error('Falta aplicar la migración 202612170001_retired_spools.sql en Supabase para recuperar o eliminar bobinas.');
      if (error) throw this.failure(error);
      return this.accept(data, this.modern);
    }
    if (command.type === 'unlinkNfc') {
      const { data, error } = await this.client.rpc('sp_unlink_nfc', { p_inventory: this.inventoryId, p_spool: command.id, p_version: command.version, p_uid: command.uid, p_known: this.modern ? this.revisions : null });
      if (error) throw this.failure(error);
      return this.accept(data, this.modern);
    }
    if (command.type === 'saveFilament') {
      const { data, error } = await this.client.rpc('sp_save_filament_finish', { p_inventory: this.inventoryId, p_filament: command.filament, p_expected: expected ?? null, p_known: this.modern ? this.revisions : null });
      if (error) throw this.failure(error);
      return this.accept(data, this.modern);
    }
    const args = { p_inventory: this.inventoryId, p_command: command, p_expected: expected ?? null };
    if (this.modern) {
      const { data, error } = await this.client.rpc('sp_command_sync', { ...args, p_known: this.revisions });
      if (!error) return this.accept(data, true);
      if (!this.missing(error)) throw this.failure(error);
      this.modern = false;
    }
    const { data, error } = await this.client.rpc('sp_command', args);
    if (error) throw this.failure(error);
    return this.accept(data, false);
  }); }
  async readHistory(spoolId: string): Promise<State['events']> { return this.serial(async () => {
    if (!this.modern) return this.state?.events.filter(e => e.spoolId === spoolId) ?? [];
    const cached = this.historyCache.get(spoolId); if (cached) return cached;
    const { data, error } = await this.client.rpc('sp_history', { p_inventory: this.inventoryId, p_spool: spoolId });
    if (error) throw this.failure(error);
    this.historyCache.set(spoolId, data); return data;
  }); }
}
export function accountCache(actor: string) { return new RemoteCache(url ?? '', actor, localStorage); }
