import { expect, test } from 'vitest';
import { applyWork, calculateCost, emptyWork, initialCost, type WorkCommand } from './work';

test('coste del lote y por pieza sin mezclar gramos, kg o vatios', () => {
  const cost = calculateCost({ ...initialCost, grams: 250, perKg: 20, hours: 10, watts: 100, perKwh: 0.3, machineRate: 0.5, laborHours: 0.5, laborRate: 12, extras: 2, quantity: 5 });
  expect(cost.total).toBeCloseTo(18.3); expect(cost.unit).toBeCloseTo(3.66);
  expect(() => calculateCost({ ...initialCost, quantity: 0 })).toThrow();
  expect(() => calculateCost({ ...initialCost, grams: NaN })).toThrow();
  expect(() => calculateCost({ ...initialCost, perKg: -1 })).toThrow();
});

test('registros conservan identidad y fecha, rechazan edición obsoleta y datos inválidos', () => {
  const command: WorkCommand = { kind: 'order', id: 'pedido', version: 0, data: { title: 'Maceta', customer: 'Ana', quantity: 2, unitPrice: 12, cost: 8, notes: '', dueDate: '', status: 'Pendiente' } };
  const created = applyWork(emptyWork(), command, 'me', '2026-12-04T10:00:00Z');
  const delivered = applyWork(created, { ...command, version: 1, data: { ...command.data, status: 'Entregado' } }, 'juan', '2026-12-05T10:00:00Z');
  expect(delivered.orders).toHaveLength(1);
  expect(delivered.orders[0]).toMatchObject({ version: 2, createdAt: created.orders[0].createdAt, updatedBy: 'juan', data: { status: 'Entregado' } });
  expect(() => applyWork(delivered, { ...command, version: 1 }, 'me')).toThrow(/ha cambiado/);
  expect(() => applyWork(emptyWork(), { ...command, data: { ...command.data, dueDate: '2026-02-31' } }, 'me')).toThrow(/Fecha/);
  expect(() => applyWork(emptyWork(), { ...command, data: { ...command.data, unitPrice: -1 } }, 'me')).toThrow();
  const shopping: WorkCommand = { kind: 'shopping', id: 'compra', version: 0, data: { label: 'PLA rojo', quantity: 2, notes: 'Refill', purchased: false } };
  const list = applyWork(emptyWork(), shopping, 'me');
  const bought = applyWork(list, { ...shopping, version: 1, data: { ...shopping.data, purchased: true } }, 'juan');
  expect(bought.shopping[0].data.purchased).toBe(true);
  expect(() => applyWork(bought, shopping, 'me')).toThrow(/ha cambiado/);
  const addedAgain = applyWork(bought, { ...shopping, version: 2, data: { ...shopping.data, quantity: 1, purchased: false } }, 'me');
  expect(addedAgain.shopping).toHaveLength(1);
  expect(addedAgain.shopping[0]).toMatchObject({ version: 3, data: { quantity: 1, purchased: false } });
});
