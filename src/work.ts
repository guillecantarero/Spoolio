export const orderStatuses = ['Pendiente', 'En producción', 'Listo', 'Entregado', 'Cancelado'] as const;
export type OrderData = { title: string; customer: string; quantity: number; unitPrice: number; cost: number; dueDate: string; status: typeof orderStatuses[number]; notes: string };
export type ShoppingData = { label: string; quantity: number; notes: string; purchased: boolean };
export type WorkRecord<T> = { id: string; version: number; data: T; createdAt: string; updatedAt: string; updatedBy: string };
export type WorkState = { orders: WorkRecord<OrderData>[]; shopping: WorkRecord<ShoppingData>[] };
export type WorkCommand = { kind: 'order'; id: string; version: number; data: OrderData } | { kind: 'shopping'; id: string; version: number; data: ShoppingData };
export const emptyWork = (): WorkState => ({ orders: [], shopping: [] });
export const money = (value: number) => new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(value);
export const pendingCollection = (orders: WorkRecord<OrderData>[]) => orders
  .filter(order => !['Entregado', 'Cancelado'].includes(order.data.status))
  .reduce((cents, order) => cents + Math.round(order.data.quantity * order.data.unitPrice * 100), 0) / 100;
export type CostInputs = { grams: number; perKg: number; hours: number; watts: number; perKwh: number; machineRate: number; laborHours: number; laborRate: number; extras: number; quantity: number };
export const initialCost: CostInputs = { grams: 0, perKg: 0, hours: 0, watts: 0, perKwh: 0, machineRate: 0, laborHours: 0, laborRate: 0, extras: 0, quantity: 1 };
export function calculateCost(input: CostInputs) {
  if (Object.values(input).some(n => !Number.isFinite(n) || n < 0 || n > 1e9) || !Number.isInteger(input.quantity) || input.quantity < 1 || input.quantity > 100000) throw new Error('Revisa las cantidades y los costes.');
  const material = input.grams / 1000 * input.perKg;
  const energy = input.hours * input.watts / 1000 * input.perKwh;
  const machine = input.hours * input.machineRate;
  const labor = input.laborHours * input.laborRate;
  const total = material + energy + machine + labor + input.extras;
  if (total > 1e9) throw new Error('El coste calculado es demasiado grande.');
  return { material, energy, machine, labor, extras: input.extras, total, unit: total / input.quantity };
}
export function validateWork(command: WorkCommand) {
  const text = (value: unknown, min: number, max: number) => typeof value === 'string' && value.trim().length >= min && value.length <= max;
  const d = command.data;
  if (!Number.isInteger(command.version) || command.version < 0 || !command.id) throw new Error('Identificador o versión inválidos.');
  if (!Number.isInteger(d.quantity) || d.quantity < 1 || d.quantity > 100000 || !text(d.notes, 0, 2000)) throw new Error('Revisa cantidad y notas.');
  if (command.kind === 'order') {
    const o = command.data;
    if (!text(o.title, 1, 160) || !text(o.customer, 1, 160) || !orderStatuses.includes(o.status) || ![o.unitPrice, o.cost].every(n => Number.isFinite(n) && n >= 0 && n <= 1e9)) throw new Error('Completa el pedido y revisa sus importes.');
    if (o.dueDate && (!/^\d{4}-\d{2}-\d{2}$/.test(o.dueDate) || !Number.isFinite(Date.parse(o.dueDate)) || new Date(o.dueDate).toISOString().slice(0, 10) !== o.dueDate)) throw new Error('Fecha prevista inválida.');
  } else if (command.kind !== 'shopping' || !text(command.data.label, 1, 160) || typeof command.data.purchased !== 'boolean') throw new Error('Completa el filamento de la lista.');
}
export function applyWork(state: WorkState, command: WorkCommand, actor: string, now = new Date().toISOString()): WorkState {
  validateWork(command);
  const next = structuredClone(state);
  const list = (command.kind === 'order' ? next.orders : next.shopping) as WorkRecord<OrderData | ShoppingData>[];
  const previous = list.find(r => r.id === command.id);
  if ((previous?.version ?? 0) !== command.version) throw new Error('Este registro ha cambiado. Cierra el formulario y vuelve a abrirlo para cargar la última versión.');
  const record = { id: command.id, version: command.version + 1, data: command.data, createdAt: previous?.createdAt ?? now, updatedAt: now, updatedBy: actor };
  if (previous) list[list.indexOf(previous)] = record; else list.push(record);
  return next;
}
