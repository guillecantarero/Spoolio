import type { State } from './domain';
export type Revisions = { catalog: string; inventory: string; people: string };
export type CachedInventory = { version: 1; actor: string; inventoryId: string; savedAt: number; state: State; revisions: Revisions | null };
export class RemoteCache {
  readonly key: string;
  constructor(project: string, readonly actor: string, private storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>) {
    this.key = `spoolio.remote.v1:${encodeURIComponent(project)}:${actor}`;
  }
  read(): CachedInventory | null {
    try {
      const value = JSON.parse(this.storage.getItem(this.key) ?? 'null') as CachedInventory | null;
      if (!value || value.version !== 1 || value.actor !== this.actor || typeof value.inventoryId !== 'string' || !value.inventoryId || !Number.isFinite(value.savedAt) || value.savedAt > Date.now() + 60000 || Date.now() - value.savedAt > 7 * 86400000) return null;
      if (value.revisions !== null && !['catalog','inventory','people'].every(k => /^\d+$/.test(String(value.revisions?.[k as keyof Revisions])))) return null;
      const s = value.state;
      if (s.schema !== 1 || ![s.users,s.places,s.filaments,s.spools,s.events].every(Array.isArray) || !s.users.some(u => u.id === this.actor) || !s.places.some(p => p.userId === this.actor)) return null;
      if (!s.filaments.every(f => typeof f.name === 'string' && typeof f.brand === 'string' && typeof f.material === 'string' && typeof f.variant === 'string' && Array.isArray(f.colors) && f.colors.every(c => typeof c.hex === 'string'))) return null;
      if (!s.spools.every(b => s.filaments.some(f => f.id === b.filamentId) && s.places.some(p => p.id === b.locationId))) return null;
      return value;
    } catch { return null; }
  }
  write(inventoryId: string, state: State, revisions: Revisions | null) {
    try { this.storage.setItem(this.key, JSON.stringify({ version: 1, actor: this.actor, inventoryId, savedAt: Date.now(), state: { ...state, events: [] }, revisions })); } catch { /* A full/disabled cache must not turn a confirmed server save into a failure. */ }
  }
  clear() { try { this.storage.removeItem(this.key); } catch { /* Storage may be disabled. */ } }
}
