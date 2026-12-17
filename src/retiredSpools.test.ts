import { expect, test } from 'vitest';
import { applyCommand, findSpoolByUid } from './domain';
import { demoState } from './demo';
import { pendingCollection, type OrderData, type WorkRecord } from './work';

test('recuperar conserva identidad, historial y NFC; eliminar solo admite retiradas y libera NFC', () => {
  const first = applyCommand(demoState(), { type: 'createSpool', filamentId: 'demo-forest', locationId: 'me', mounted: true, amount: '<25 %', nfcUids: ['04AB0021'] }, 'me');
  const spool = first.spools[0];
  expect(() => applyCommand(first, { type: 'deleteSpool', id: spool.id, version: 1 }, 'me')).toThrow('retiradas');
  const retired = applyCommand(first, { type: 'retire', id: spool.id, version: 1, reason: 'agotada' }, 'me');
  const restored = applyCommand(retired, { type: 'restoreSpool', id: spool.id, version: 2 }, 'juan');
  expect(restored.spools[0]).toEqual({ ...spool, version: 3 });
  expect(restored.events).toHaveLength(3);
  expect(restored.events[2].actorId).toBe('juan');
  expect(() => applyCommand(restored, { type: 'deleteSpool', id: spool.id, version: 2 }, 'me')).toThrow('cambiado');
  const again = applyCommand(restored, { type: 'retire', id: spool.id, version: 3, reason: 'agotada' }, 'me');
  const deleted = applyCommand(again, { type: 'deleteSpool', id: spool.id, version: 4 }, 'me');
  expect(deleted.spools).toEqual([]);
  expect(deleted.events).toEqual([]);
  expect(deleted.filaments).toEqual(first.filaments);
  expect(findSpoolByUid(deleted, '04AB0021')).toBeUndefined();
});

test('pendiente de cobro suma en céntimos solo pedidos en curso', () => {
  const orders = ['Pendiente', 'En producción', 'Listo', 'Entregado', 'Cancelado'].map(status => ({ data: { status, quantity: 3, unitPrice: 0.1 } })) as WorkRecord<OrderData>[];
  expect(pendingCollection(orders)).toBe(0.9);
  expect(pendingCollection([])).toBe(0);
});
