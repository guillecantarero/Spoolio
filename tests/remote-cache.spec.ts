import { test, expect } from '@playwright/test';
import { emptyState, applyCommand } from '../src/domain';

test('arranque con caché, consulta por revisiones, historial diferido y cierre sin restos', async ({ page }) => {
 const actor='me';let offline=false;let delay=false;let release:()=>void=()=>{};
 let syncCalls=0;let historyCalls=0;let legacyCalls=0;let lastKnown:unknown;
 const revisions={catalog:'1',inventory:'1',people:'1'};
 let state={...emptyState(),visualDemoInitialized:true};
 state=applyCommand(state,{type:'saveFilament',filament:{id:'f',name:'Azul remoto',brand:'Marca',material:'PLA',variant:'Basic',distribution:'unicolor',translucent:false,sample:false,colors:[{hex:'#0000FF',name:''}]}},actor);
 state=applyCommand(state,{type:'createSpool',filamentId:'f',locationId:'me',mounted:true,amount:'≤100 %'},actor);
 await page.route('**/src/supabaseRepository.ts',async route=>{
   const response=await route.fetch(); const body=(await response.text()).replace(/const url = [^\n]+/,'const url = "https://cache-test.supabase.co";').replace(/const key = [^\n]+/,'const key = "sb_publishable_test";').replace(/const remoteMode = [^\n]+/,'const remoteMode = true;');
   await route.fulfill({response,body});
 });
 await page.route('https://cache-test.supabase.co/**',async route=>{
   const path=new URL(route.request().url()).pathname;
   if(path.endsWith('/token')) {
     const jwt=['eyJhbGciOiJIUzI1NiJ9',Buffer.from(JSON.stringify({sub:actor,exp:Math.floor(Date.now()/1000)+3600})).toString('base64url'),'test'].join('.');
     return route.fulfill({json:{access_token:jwt,token_type:'bearer',refresh_token:'test',expires_in:3600,user:{id:actor,aud:'authenticated',role:'authenticated',email:'me@example.com',app_metadata:{},user_metadata:{}}}});
   }
   if(path.endsWith('/sp_sync')) {
     syncCalls++; lastKnown=route.request().postDataJSON().p_known;
     if(delay) await new Promise<void>(resolve=>{release=resolve;});
     if(offline) return route.fulfill({status:503,json:{message:'Sin conexión de prueba'}});
     return route.fulfill({json:{inventoryId:'inv',revisions,...(!lastKnown ? {users:state.users,places:state.places,filaments:state.filaments,spools:state.spools} : {})}});
   }
   if(path.endsWith('/sp_history')) {historyCalls++;return route.fulfill({json:state.events});}
   if(path.endsWith('/sp_brand_read')) return route.fulfill({json:{brands:['Marca'],canManage:false}});
   if(path.endsWith('/sp_snapshot')||path.endsWith('/sp_inventories')) legacyCalls++;
   return route.fulfill({status:204});
 });
 await page.goto('/');await page.getByLabel('Correo',{exact:true}).fill('me@example.com');await page.getByLabel('Contraseña',{exact:true}).fill('test-password');await page.getByRole('button',{name:'Entrar',exact:true}).click();
 await expect(page.locator('.spool-card')).toHaveCount(1);expect(syncCalls).toBe(1);expect(historyCalls).toBe(0);expect(legacyCalls).toBe(0);
 await page.locator('.spool-card').click();await expect(page.locator('.timeline')).toContainText('Registrada');expect(historyCalls).toBe(1);
 delay=true;await page.reload();
 await expect(page.locator('.spool-card')).toHaveCount(1);
 await expect(page.locator('.sync-state')).toContainText('copia guardada');
 await expect.poll(()=>syncCalls).toBe(2);expect(lastKnown).toEqual(revisions);
 offline=true;delay=false;release();
 await expect(page.locator('.sync-state')).toContainText('desactualizados');await expect(page.locator('.spool-card')).toHaveCount(1);
 await page.getByRole('button',{name:'Configuración',exact:true}).click();
 await page.getByRole('button',{name:'Cerrar sesión',exact:true}).click();
 await expect(page.getByRole('heading',{name:'Iniciar sesión',exact:true})).toBeVisible();
 expect(await page.evaluate(()=>Object.keys(localStorage).filter(k=>k.startsWith('spoolio.remote.v1:')))).toEqual([]);
});
