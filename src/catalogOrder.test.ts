import { expect, test } from 'vitest';
import { orderCatalog, validCatalogOrder } from './catalogOrder';
import type { Filament } from './domain';
const profiles = [
 { id:'a',brand:'Zeta',material:'ABS',variant:'Basic',name:'Ámbar',nameEn:'Yellow' },
 { id:'b',brand:'Alfa',material:'PLA',variant:'Silk',name:'Verde',nameEn:'Green' },
 { id:'c',brand:'Alfa',material:'PETG',variant:'Matte',name:'Azul',nameEn:'Blue' },
] as Filament[];
test('ordena fabricante/material/variante y nombres en el idioma elegido sin mutar', () => {
 expect(orderCatalog(profiles,'brand','es').map(f=>f.id)).toEqual(['c','b','a']);
 expect(orderCatalog(profiles,'material','es').map(f=>f.id)).toEqual(['a','c','b']);
 expect(orderCatalog(profiles,'variant','es').map(f=>f.id)).toEqual(['a','c','b']);
 expect(orderCatalog(profiles,'nameDesc','es').map(f=>f.id)).toEqual(['b','c','a']);
 expect(orderCatalog(profiles,'name','en').map(f=>f.id)).toEqual(['c','b','a']);
 expect(profiles.map(f=>f.id)).toEqual(['a','b','c']);
 expect(validCatalogOrder('toString')).toBe('name');
});
