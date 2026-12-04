import { expect, test, vi } from 'vitest';
import { emptyState } from './domain';
import { RemoteCache } from './remoteCache';
import { SupabaseRepository, type Client } from './supabaseRepository';
function storage() { const values = new Map<string,string>(); return { getItem:(key:string)=>values.get(key) ?? null,setItem:(key:string,value:string)=>{values.set(key,value);},removeItem:(key:string)=>{values.delete(key);} }; }
const revisions = { catalog:'1',inventory:'1',people:'1' };
const state = emptyState();
test('caché aislada por proyecto/cuenta, caducidad, corrupción y almacenamiento lleno', () => {
 const disk=storage(); const cache=new RemoteCache('project','me',disk);
 cache.write('inv',state,revisions);
 expect(cache.read()?.inventoryId).toBe('inv');
 expect(new RemoteCache('other','me',disk).read()).toBeNull();
 expect(new RemoteCache('project','juan',disk).read()).toBeNull();
 const time=vi.spyOn(Date,'now').mockReturnValue(Date.now()+8*86400000);
 expect(cache.read()).toBeNull(); time.mockRestore();
 disk.setItem(cache.key,'{bad'); expect(cache.read()).toBeNull();
 cache.write('inv',state,revisions); cache.clear(); expect(cache.read()).toBeNull();
 expect(()=>new RemoteCache('p','me',{...disk,setItem:()=>{throw new Error('full');}}).write('inv',state,revisions)).not.toThrow();
});
test('sin cambios reutiliza memoria; consulta parcial, historial diferido y guardado confirmado', async () => {
 const disk=storage(); const cache=new RemoteCache('project','me',disk); cache.write('inv',state,revisions);
 let fail=false; const calls: {name:string;args:any}[]=[];
 const client={rpc:async(name:string,args:any)=>{
   calls.push({name,args});
   if (name==='sp_history') return { data:[{id:'e',spoolId:'s'}],error:null };
   if (name==='sp_command_sync') return fail ? {data:null,error:{message:'offline'}} : {data:{inventoryId:'inv',revisions:{...revisions,people:'2'},users:[{id:'me',name:'Nuevo'}],places:state.places},error:null};
   return {data:{inventoryId:'inv',revisions},error:null};
 }} as unknown as Client;
 const repo=new SupabaseRepository(client,'',cache); const initial=repo.peek();
 expect(await repo.read()).toBe(initial);
 expect(calls[0].args.p_known).toEqual(revisions);
 expect(await repo.readHistory('s')).toHaveLength(1); await repo.readHistory('s');
 expect(calls.filter(c=>c.name==='sp_history')).toHaveLength(1);
 fail=true; await expect(repo.execute({type:'rename',name:'Nuevo'},'me')).rejects.toThrow('offline');
 expect(repo.peek()?.users[0].name).toBe('Mi perfil');
 fail=false; await repo.execute({type:'rename',name:'Nuevo'},'me');
 expect(repo.peek()?.users[0].name).toBe('Nuevo'); expect(cache.read()?.state.users[0].name).toBe('Nuevo');
 expect(repo.peek()?.filaments).toBe(initial?.filaments);
});
test('revocación elimina copia y respuestas tardías no la recrean tras cerrar sesión', async () => {
 const disk=storage();const cache=new RemoteCache('p','me',disk);cache.write('inv',state,revisions);
 const repo=new SupabaseRepository({rpc:async()=>({data:null,error:{code:'42501',message:'sin acceso'}})} as unknown as Client,'',cache);
 const denied=vi.fn();repo.onDenied=denied;
 await expect(repo.read()).rejects.toThrow(); expect(cache.read()).toBeNull();expect(repo.peek()).toBeNull();expect(denied).toHaveBeenCalledOnce();
 let resolve!: (value:any)=>void;
 const slow=new SupabaseRepository({rpc:()=>new Promise(r=>{resolve=r;})} as unknown as Client,'',cache);
 const pending=slow.read(); await Promise.resolve(); slow.dispose(); slow.clear();
 resolve({data:{inventoryId:'inv',revisions,...state},error:null});
 await expect(pending).rejects.toThrow('sesión');expect(cache.read()).toBeNull();
});
test('lectura y escritura se serializan para que una respuesta vieja no pise un guardado', async () => {
 let resolve!: (value:any)=>void; const calls:string[]=[];
 const repo=new SupabaseRepository({rpc:(name:string)=>{calls.push(name);return name==='sp_sync' ? new Promise(r=>{resolve=r;}) : Promise.resolve({data:{inventoryId:'inv',revisions:{...revisions,people:'2'},users:[{id:'me',name:'Nuevo'}],places:state.places},error:null});}} as unknown as Client,'inv');
 const read=repo.read(); const write=repo.execute({type:'rename',name:'Nuevo'},'me'); await Promise.resolve();
 expect(calls).toEqual(['sp_sync']);resolve({data:{inventoryId:'inv',revisions,...state},error:null});
 await read;await write;expect(repo.peek()?.users[0].name).toBe('Nuevo');
});
test('cerrar sesión cancela operaciones todavía en cola antes de enviarlas', async () => {
 const rpc=vi.fn(); const repo=new SupabaseRepository({rpc} as unknown as Client,'inv');
 const pending=repo.execute({type:'rename',name:'No enviar'},'me');repo.dispose();
 await expect(pending).rejects.toThrow('sesión');expect(rpc).not.toHaveBeenCalled();
});
