import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';

test('marcas compartidas: normalización, permisos y bloqueo de nombres libres', async () => {
  const db = new PGlite();
  const inventory = '10000000-0000-0000-0000-000000000001';
  const owner = '20000000-0000-0000-0000-000000000001';
  const colleague = '20000000-0000-0000-0000-000000000002';
  try {
    await db.exec(`create role anon; create role authenticated; create schema auth; create table auth.users(id uuid primary key);
      create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
      grant usage on schema auth to anon,authenticated; grant execute on function auth.uid() to anon,authenticated;`);
    await db.exec(readFileSync('supabase/migrations/202611190001_spoolio.sql', 'utf8'));
    await db.exec(readFileSync('supabase/aplicar-pendientes-20261209.sql', 'utf8'));
    await db.query('insert into auth.users values ($1),($2)', [owner, colleague]);
    await db.query('insert into sp_inventories values ($1,$2)', [inventory, 'Spoolio']);
    await db.query('insert into sp_members values ($1,$2,$3),($1,$4,$5)', [inventory, owner, 'Guillermo', colleague, 'Juan']);
    await db.query('insert into sp_filaments ("inventoryId",id,brand,material,variant,name,distribution) values ($1,$2,$3,$4,$5,$6,$7)', [inventory, '40000000-0000-0000-0000-000000000001', 'Bambu', 'PLA', '', 'Rojo', 'unicolor']);
    await db.exec(readFileSync('supabase/migrations/202612090003_brands.sql', 'utf8'));
    expect((await db.query('select brand from sp_filaments')).rows[0]).toMatchObject({ brand: 'Bambu Lab' });
    await db.exec('set role authenticated');
    await db.query("select set_config('request.jwt.claim.sub',$1,false)", [colleague]);
    const read = (await db.query<{ data: any }>('select sp_brand_read($1) as data', [inventory])).rows[0].data;
    expect(read.brands).toContain('SUNLU');
    expect(read.canManage).toBe(false);
    await expect(db.query('select sp_brand_add($1,$2)', [inventory, 'Nueva'])).rejects.toThrow();
    await expect(db.query('insert into sp_brands ("inventoryId",name) values ($1,$2)', [inventory, 'Atajo'])).rejects.toThrow();
    await db.query("select set_config('request.jwt.claim.sub',$1,false)", [owner]);
    expect((await db.query<{ data: any }>('select sp_brand_read($1) as data', [inventory])).rows[0].data.canManage).toBe(true);
    await db.query('select sp_brand_add($1,$2)', [inventory, 'Nueva']);
    await expect(db.query('select sp_brand_add($1,$2)', [inventory, 'nueva'])).rejects.toThrow();
    await db.exec('reset role');
    await expect(db.query('insert into sp_filaments ("inventoryId",id,brand,material,variant,name,distribution) values ($1,$2,$3,$4,$5,$6,$7)', [inventory, '40000000-0000-0000-0000-000000000002', 'Inventada', 'PLA', '', 'Azul', 'unicolor'])).rejects.toThrow();
  } finally { await db.close(); }
}, 60000);
