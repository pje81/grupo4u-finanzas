import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, '../data');
const STORE_PATH = path.join(DATA_DIR, 'store.json');

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

function createInitialStore() {
  const today = todayIso();
  return {
    accounts: [
      {
        id: 'acc-banesco-pm',
        label: 'Pago Móvil Banesco · Grupo4U',
        type: 'pago_movil',
        bank: 'Banesco (0134)',
        holder: 'Grupo4U C.A.',
        documentId: 'J-50123456-0',
        phone: '0414-0000000',
        accountNumber: '',
        emailOrId: '',
        isDefault: true,
        notes: 'Ejemplo editable · reemplaza con los datos reales de Grupo4U'
      },
      {
        id: 'acc-mercantil-tr',
        label: 'Transferencia Mercantil · Tesorería',
        type: 'transferencia',
        bank: 'Banco Mercantil (0105)',
        holder: 'Grupo4U C.A.',
        documentId: 'J-50123456-0',
        phone: '',
        accountNumber: '0105-0000-00-0000000000',
        emailOrId: '',
        isDefault: false,
        notes: 'Cuenta corriente principal para montos altos'
      },
      {
        id: 'acc-binance-usdt',
        label: 'Binance Pay / USDT · Grupo4U',
        type: 'usdt',
        bank: 'Binance Pay (TRC20 / Pay ID)',
        holder: 'Tesorería Grupo4U',
        documentId: '',
        phone: '',
        accountNumber: '',
        emailOrId: 'finanzas@grupo4u.com',
        isDefault: false,
        notes: 'Enviar comprobante de ID de orden tras transferir'
      }
    ],
    operations: [
      {
        id: 'op-demo-1',
        createdAt: new Date(Date.now() - 1000 * 60 * 95).toISOString(),
        date: today,
        client: 'Proveedor Logística Caracas',
        direction: 'usd_to_ves',
        rateType: 'bcvUsd',
        rateUsed: 935.4819,
        amountUsd: 250,
        amountVes: 233870.48,
        accountId: 'acc-banesco-pm',
        accountLabel: 'Pago Móvil Banesco · Grupo4U',
        reference: '849201',
        notes: 'Pago factura semanal (registro de ejemplo)',
        status: 'confirmada',
        operator: 'Finanzas'
      },
      {
        id: 'op-demo-2',
        createdAt: new Date(Date.now() - 1000 * 60 * 35).toISOString(),
        date: today,
        client: 'Cliente Corporativo Altamira',
        direction: 'usd_to_ves',
        rateType: 'bcvEur',
        rateUsed: 1012.0698,
        amountUsd: 180,
        amountVes: 182172.56,
        accountId: 'acc-mercantil-tr',
        accountLabel: 'Transferencia Mercantil · Tesorería',
        reference: '304912',
        notes: 'Liquidación a tasa Euro BCV (ejemplo)',
        status: 'pendiente',
        operator: 'Finanzas'
      }
    ]
  };
}

function ensureStore() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(STORE_PATH)) {
    const initial = createInitialStore();
    writeStore(initial);
    return initial;
  }
  try {
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed.accounts) || !Array.isArray(parsed.operations)) {
      throw new Error('Estructura de store.json inválida');
    }
    return parsed;
  } catch {
    const initial = createInitialStore();
    writeStore(initial);
    return initial;
  }
}

function writeStore(data) {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmp = `${STORE_PATH}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmp, STORE_PATH);
}

// --- Cuentas Bancarias / Pago Móvil ---

export function listAccounts() {
  return ensureStore().accounts;
}

export function createAccount(payload) {
  const store = ensureStore();
  const isFirst = store.accounts.length === 0;
  const makeDefault = Boolean(payload.isDefault) || isFirst;

  if (makeDefault) {
    store.accounts.forEach((a) => {
      a.isDefault = false;
    });
  }

  const account = {
    id: `acc-${crypto.randomUUID().slice(0, 8)}`,
    label: String(payload.label || '').trim() || 'Nueva cuenta Grupo4U',
    type: ['pago_movil', 'transferencia', 'usdt', 'zelle'].includes(payload.type)
      ? payload.type
      : 'pago_movil',
    bank: String(payload.bank || '').trim(),
    holder: String(payload.holder || '').trim(),
    documentId: String(payload.documentId || '').trim(),
    phone: String(payload.phone || '').trim(),
    accountNumber: String(payload.accountNumber || '').trim(),
    emailOrId: String(payload.emailOrId || '').trim(),
    isDefault: makeDefault,
    notes: String(payload.notes || '').trim()
  };

  store.accounts.push(account);
  writeStore(store);
  return account;
}

export function updateAccount(id, payload) {
  const store = ensureStore();
  const idx = store.accounts.findIndex((a) => a.id === id);
  if (idx === -1) return null;

  if (payload.isDefault) {
    store.accounts.forEach((a) => {
      a.isDefault = false;
    });
  }

  const prev = store.accounts[idx];
  const updated = {
    ...prev,
    label: payload.label !== undefined ? String(payload.label).trim() : prev.label,
    type: payload.type !== undefined ? payload.type : prev.type,
    bank: payload.bank !== undefined ? String(payload.bank).trim() : prev.bank,
    holder: payload.holder !== undefined ? String(payload.holder).trim() : prev.holder,
    documentId: payload.documentId !== undefined ? String(payload.documentId).trim() : prev.documentId,
    phone: payload.phone !== undefined ? String(payload.phone).trim() : prev.phone,
    accountNumber: payload.accountNumber !== undefined ? String(payload.accountNumber).trim() : prev.accountNumber,
    emailOrId: payload.emailOrId !== undefined ? String(payload.emailOrId).trim() : prev.emailOrId,
    isDefault: payload.isDefault !== undefined ? Boolean(payload.isDefault) : prev.isDefault,
    notes: payload.notes !== undefined ? String(payload.notes).trim() : prev.notes
  };

  store.accounts[idx] = updated;
  writeStore(store);
  return updated;
}

export function deleteAccount(id) {
  const store = ensureStore();
  const idx = store.accounts.findIndex((a) => a.id === id);
  if (idx === -1) return false;
  const wasDefault = store.accounts[idx].isDefault;
  store.accounts.splice(idx, 1);
  if (wasDefault && store.accounts.length > 0) {
    store.accounts[0].isDefault = true;
  }
  writeStore(store);
  return true;
}

// --- Operaciones ---

export function listOperations({ date, rateType, status, search } = {}) {
  let ops = [...ensureStore().operations];
  ops.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  if (date && date !== 'all') {
    if (date === 'today') {
      const t = todayIso();
      ops = ops.filter((o) => o.date === t);
    } else if (date === '7d') {
      const cutoff = Date.now() - 7 * 24 * 60 * 60 * 1000;
      ops = ops.filter((o) => new Date(o.createdAt).getTime() >= cutoff);
    } else {
      ops = ops.filter((o) => o.date === date);
    }
  }

  if (rateType && rateType !== 'all') {
    ops = ops.filter((o) => o.rateType === rateType);
  }

  if (status && status !== 'all') {
    ops = ops.filter((o) => o.status === status);
  }

  if (search && search.trim()) {
    const q = search.trim().toLowerCase();
    ops = ops.filter(
      (o) =>
        (o.client || '').toLowerCase().includes(q) ||
        (o.reference || '').toLowerCase().includes(q) ||
        (o.notes || '').toLowerCase().includes(q) ||
        (o.accountLabel || '').toLowerCase().includes(q)
    );
  }

  return ops;
}

export function createOperation(payload) {
  const store = ensureStore();
  const rateUsed = Number(payload.rateUsed);
  const amountUsd = Number(payload.amountUsd);
  const amountVes = Number(payload.amountVes);

  if (!Number.isFinite(rateUsed) || rateUsed <= 0 || !Number.isFinite(amountUsd) || amountUsd <= 0) {
    throw new Error('Monto y tasa deben ser valores numéricos mayores a cero');
  }

  const acc = store.accounts.find((a) => a.id === payload.accountId);

  const op = {
    id: `op-${crypto.randomUUID().slice(0, 8)}`,
    createdAt: new Date().toISOString(),
    date: payload.date || todayIso(),
    client: String(payload.client || '').trim() || 'Operación sin nombre',
    direction: payload.direction === 'ves_to_usd' ? 'ves_to_usd' : 'usd_to_ves',
    rateType: ['bcvUsd', 'bcvEur', 'usdt'].includes(payload.rateType) ? payload.rateType : 'bcvUsd',
    rateUsed: Number(rateUsed.toFixed(4)),
    amountUsd: Number(amountUsd.toFixed(2)),
    amountVes: Number((Number.isFinite(amountVes) && amountVes > 0 ? amountVes : amountUsd * rateUsed).toFixed(2)),
    accountId: acc ? acc.id : '',
    accountLabel: acc ? acc.label : String(payload.accountLabel || 'Sin cuenta asignada'),
    reference: String(payload.reference || '').trim(),
    notes: String(payload.notes || '').trim(),
    status: payload.status === 'confirmada' ? 'confirmada' : 'pendiente',
    operator: String(payload.operator || 'Finanzas').trim()
  };

  store.operations.unshift(op);
  writeStore(store);
  return op;
}

export function updateOperation(id, payload) {
  const store = ensureStore();
  const idx = store.operations.findIndex((o) => o.id === id);
  if (idx === -1) return null;

  const prev = store.operations[idx];
  const updated = {
    ...prev,
    client: payload.client !== undefined ? String(payload.client).trim() : prev.client,
    reference: payload.reference !== undefined ? String(payload.reference).trim() : prev.reference,
    notes: payload.notes !== undefined ? String(payload.notes).trim() : prev.notes,
    status: payload.status !== undefined && ['confirmada', 'pendiente'].includes(payload.status)
      ? payload.status
      : prev.status,
    operator: payload.operator !== undefined ? String(payload.operator).trim() : prev.operator
  };

  store.operations[idx] = updated;
  writeStore(store);
  return updated;
}

export function deleteOperation(id) {
  const store = ensureStore();
  const idx = store.operations.findIndex((o) => o.id === id);
  if (idx === -1) return false;
  store.operations.splice(idx, 1);
  writeStore(store);
  return true;
}
