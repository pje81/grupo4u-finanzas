import express from 'express';
import cors from 'cors';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getLiveRates } from './services/ratesService.js';
import { getHistoricalRates } from './services/historyService.js';
import {
  listAccounts,
  createAccount,
  updateAccount,
  deleteAccount,
  listOperations,
  createOperation,
  updateOperation,
  deleteOperation
} from './services/storeService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT) || 4000;
const DIST_DIR = path.resolve(__dirname, '../client/dist');

const app = express();
app.use(cors());
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'grupo4u-finanzas', time: new Date().toISOString() });
});

app.get('/api/rates', async (req, res) => {
  try {
    const force = req.query.force === 'true' || req.query.force === '1';
    const data = await getLiveRates({ force });
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message || 'Error consultando tasas en vivo' });
  }
});

async function handleHistory(req, res) {
  try {
    const days = Number(req.query.days) || 30;
    const data = await getHistoricalRates(days);
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message || 'Error consultando histórico de tasas' });
  }
}

app.get('/api/rates/trend', handleHistory);
app.get('/api/history', handleHistory);

// Cuentas bancarias / Pago Móvil
app.get('/api/accounts', (_req, res) => {
  res.json({ accounts: listAccounts() });
});

app.post('/api/accounts', (req, res) => {
  try {
    const account = createAccount(req.body || {});
    res.status(201).json({ account });
  } catch (err) {
    res.status(400).json({ error: err.message || 'No se pudo guardar la cuenta' });
  }
});

app.put('/api/accounts/:id', (req, res) => {
  const updated = updateAccount(req.params.id, req.body || {});
  if (!updated) return res.status(404).json({ error: 'Cuenta no encontrada' });
  res.json({ account: updated });
});

app.delete('/api/accounts/:id', (req, res) => {
  const ok = deleteAccount(req.params.id);
  if (!ok) return res.status(404).json({ error: 'Cuenta no encontrada' });
  res.json({ ok: true });
});

// Historial de Operaciones
app.get('/api/operations', (req, res) => {
  const operations = listOperations({
    date: req.query.date,
    rateType: req.query.rateType,
    status: req.query.status,
    search: req.query.search
  });
  res.json({ operations });
});

app.post('/api/operations', (req, res) => {
  try {
    const operation = createOperation(req.body || {});
    res.status(201).json({ operation });
  } catch (err) {
    res.status(400).json({ error: err.message || 'No se pudo registrar la operación' });
  }
});

app.patch('/api/operations/:id', (req, res) => {
  const updated = updateOperation(req.params.id, req.body || {});
  if (!updated) return res.status(404).json({ error: 'Operación no encontrada' });
  res.json({ operation: updated });
});

app.delete('/api/operations/:id', (req, res) => {
  const ok = deleteOperation(req.params.id);
  if (!ok) return res.status(404).json({ error: 'Operación no encontrada' });
  res.json({ ok: true });
});

// Exportación CSV compatible con Excel (UTF-8 con BOM)
app.get('/api/operations/export.csv', (req, res) => {
  const operations = listOperations({
    date: req.query.date,
    rateType: req.query.rateType,
    status: req.query.status,
    search: req.query.search
  });

  const rateLabels = {
    bcvUsd: 'Dólar BCV',
    bcvEur: 'Tasa Euro BCV',
    usdt: 'Dólar USDT (Binance P2P)'
  };

  const escapeCsv = (val) => {
    const s = String(val ?? '');
    return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };

  const headers = [
    'Fecha',
    'Hora',
    'Cliente / Concepto',
    'Tipo de Tasa',
    'Tasa (Bs)',
    'Monto (USD)',
    'Monto (Bs)',
    'Cuenta / Método',
    'Referencia',
    'Estado',
    'Operador',
    'Notas'
  ];

  const rows = operations.map((op) => {
    const dt = new Date(op.createdAt);
    const hora = Number.isNaN(dt.getTime())
      ? ''
      : dt.toLocaleTimeString('es-VE', { hour: '2-digit', minute: '2-digit' });
    return [
      op.date,
      hora,
      op.client,
      rateLabels[op.rateType] || op.rateType,
      op.rateUsed.toFixed(4).replace('.', ','),
      op.amountUsd.toFixed(2).replace('.', ','),
      op.amountVes.toFixed(2).replace('.', ','),
      op.accountLabel,
      op.reference,
      op.status === 'confirmada' ? 'Confirmada' : 'Pendiente',
      op.operator,
      op.notes
    ]
      .map(escapeCsv)
      .join(';');
  });

  const csv = '\uFEFF' + [headers.join(';'), ...rows].join('\r\n');
  const filename = `Grupo4U_Operaciones_${new Date().toISOString().slice(0, 10)}.csv`;
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.send(csv);
});

// Servir PWA construida en producción
if (fs.existsSync(DIST_DIR)) {
  app.use(
    express.static(DIST_DIR, {
      setHeaders(res, filePath) {
        if (filePath.endsWith('sw.js') || filePath.endsWith('index.html')) {
          res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
        }
      }
    })
  );
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    res.sendFile(path.join(DIST_DIR, 'index.html'));
  });
}

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Grupo4U Finanzas corriendo en http://0.0.0.0:${PORT}`);
});
