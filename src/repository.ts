import { migrateFilamentNames } from './filamentNames';
import { applyWork, emptyWork, type WorkCommand, type WorkState } from './work';
import { applyCommand, emptyState, type Command, type Filament, type State } from './domain';
import { canonicalBrand, initialBrands, orderedBrands, type BrandState } from './brands';

const KEY = 'spoolio.demo.v1';
export interface Repository {
  readBrands?(actor: string): Promise<BrandState>;
  addBrand?(name: string, actor: string): Promise<BrandState>;
  readWork?(): Promise<WorkState>;
  saveWork?(command: WorkCommand, actor: string): Promise<WorkState>;
  read(): State | Promise<State>;
  execute(command: Command, actorId: string, expected?: Filament | null): Promise<State>;
  readHistory?(spoolId: string): Promise<State['events']>;
  peek?(): State | null;
  subscribe?(listener: () => void): () => void;
  status?: string;
}
export class LocalDemoRepository implements Repository {
  constructor(private storage: Pick<Storage, 'getItem' | 'setItem'>) {}
  async readBrands(actor: string): Promise<BrandState> {
    const saved = JSON.parse(this.storage.getItem('spoolio.demo.brands.v1') ?? '[]') as string[];
    return { brands: orderedBrands([...initialBrands, ...this.read().filaments.map(f => f.brand), ...saved]), canManage: actor === 'me' };
  }
  async addBrand(name: string, actor: string): Promise<BrandState> {
    if (actor !== 'me') throw new Error('Solo Guillermo puede añadir marcas.');
    const next = canonicalBrand(name);
    if (!next || next.length > 100) throw new Error('Escribe una marca de 1 a 100 caracteres.');
    const current = await this.readBrands(actor);
    if (current.brands.some(brand => brand.toLocaleLowerCase('es') === next.toLocaleLowerCase('es'))) throw new Error('La marca ya existe.');
    this.storage.setItem('spoolio.demo.brands.v1', JSON.stringify([...current.brands, next]));
    return this.readBrands(actor);
  }
  async readWork(): Promise<WorkState> {
    const raw = this.storage.getItem('spoolio.demo.work.v1');
    if (!raw) return emptyWork();
    try { const state = JSON.parse(raw); if (!Array.isArray(state.orders) || !Array.isArray(state.shopping)) throw new Error(); return state; }
    catch { throw new Error('No se pueden leer pedidos y compras locales. Los datos no se han sobrescrito.'); }
  }
  async saveWork(command: WorkCommand, actor: string): Promise<WorkState> {
    if (!this.read().users.some(u => u.id === actor)) throw new Error('Perfil no válido.');
    if (!navigator.locks) throw new Error('Abre la aplicación en localhost para guardar.');
    return navigator.locks.request('spoolio.demo.work.v1', async () => {
      const next = applyWork(await this.readWork(), command, actor);
      try { this.storage.setItem('spoolio.demo.work.v1', JSON.stringify(next)); }
      catch { throw new Error('No se pudo guardar. Revisa el almacenamiento del navegador.'); }
      return next;
    });
  }
  read(): State {
    const raw = this.storage.getItem(KEY);
    if (!raw) return emptyState();
    try {
      const data = JSON.parse(raw);
      if (data.schema !== 1 || !['users', 'places', 'filaments', 'spools', 'events'].every(k => Array.isArray(data[k]))) throw new Error();
      // Compatible migration: legacy filaments render opaque; saved on the next write.
      data.filaments = data.filaments.map((f: State['filaments'][number]) => migrateFilamentNames({ ...f, translucent: typeof f.translucent === 'boolean' ? f.translucent : false }));
      // One-time visual-demo upgrade. Preserve any unit edited by the user.
      if (!data.visualDemoAmountsV1) {
        let index = 0;
        data.spools = data.spools.map((spool: State['spools'][number]) => {
          if (spool.demoSet !== 'visual-svg-v1') return spool;
          const amount = (['≤100 %', '<75 %', '<50 %', '<25 %'] as const)[index++ % 4];
          return spool.version === 1 && spool.amount === '≤100 %' && !spool.retiredAt ? { ...spool, amount } : spool;
        });
        data.visualDemoAmountsV1 = true;
      }
      return data as State;
    } catch { throw new Error('No se pueden leer los datos locales. No se han sobrescrito. Conserva una copia antes de reparar el almacenamiento.'); }
  }
  async execute(command: Command, actorId: string): Promise<State> {
    const commit = () => {
      const next = applyCommand(this.read(), command, actorId);
      // Publish only after the complete snapshot has been persisted successfully.
      try { this.storage.setItem(KEY, JSON.stringify(next)); }
      catch { throw new Error('No se pudo guardar en este dispositivo. Comprueba el espacio y los permisos del navegador.'); }
      return next;
    };
    if (typeof navigator !== 'undefined' && navigator.locks) return navigator.locks.request(KEY, commit);
    throw new Error('Este entorno no permite guardado local seguro. Abre la aplicación en localhost con un navegador actualizado.');
  }
}
