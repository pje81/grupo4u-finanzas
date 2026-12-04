import React, { useState, useEffect } from 'react';
import { fmtVE } from '../utils/format.js';
import { IconClose } from './Icons.jsx';

export function OperationModal({ open, initialData, ratesData, accounts, onClose, onSave }) {
  const [client, setClient] = useState('');
  const [rateType, setRateType] = useState('bcvUsd');
  const [amountUsd, setAmountUsd] = useState('100');
  const [rateUsed, setRateUsed] = useState('');
  const [accountId, setAccountId] = useState('');
  const [reference, setReference] = useState('');
  const [status, setStatus] = useState('pendiente');
  const [operator, setOperator] = useState('Finanzas');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  function getDefaultRate(type) {
    if (type === 'bcvEur') return ratesData?.bcv?.eur || 1012.0698;
    if (type === 'usdt') return ratesData?.usdt?.average || 1083.71;
    return ratesData?.bcv?.usd || 935.4819;
  }

  useEffect(() => {
    if (!open) return;
    const rt = initialData?.rateType || 'bcvUsd';
    setClient(initialData?.client || '');
    setRateType(rt);
    setAmountUsd(String(initialData?.amountUsd ?? 100));
    setRateUsed(String(initialData?.rateUsed ?? getDefaultRate(rt)));
    const defAcc = accounts.find((a) => a.isDefault) || accounts[0];
    setAccountId(initialData?.accountId || defAcc?.id || '');
    setReference(initialData?.reference || '');
    setStatus(initialData?.status || 'pendiente');
    setOperator(initialData?.operator || 'Finanzas');
    setNotes(initialData?.notes || '');
  }, [open, initialData]);

  if (!open) return null;

  const usdNum = Number.parseFloat(amountUsd) || 0;
  const rateNum = Number.parseFloat(rateUsed) || 0;
  const computedVes = usdNum * rateNum;

  async function handleSubmit(e) {
    e.preventDefault();
    if (usdNum <= 0 || rateNum <= 0) return;
    setSaving(true);
    try {
      await onSave({
        client: client.trim() || 'Operación Grupo4U',
        direction: initialData?.direction || 'usd_to_ves',
        rateType,
        rateUsed: rateNum,
        amountUsd: usdNum,
        amountVes: Number(computedVes.toFixed(2)),
        accountId,
        reference: reference.trim(),
        status,
        operator: operator.trim() || 'Finanzas',
        notes: notes.trim()
      });
      onClose();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="op-modal-title">
      <div className="modal-panel">
        <div className="card-header">
          <div>
            <h2 id="op-modal-title" className="card-title">Registrar Operación Cambiaria</h2>
            <p className="card-desc">Se guardará en el historial diario y podrá exportarse a Excel.</p>
          </div>
          <button type="button" className="btn btn-ghost btn-icon" onClick={onClose} aria-label="Cerrar">
            <IconClose size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div className="field">
            <label htmlFor="op-client">Cliente / Proveedor / Concepto *</label>
            <input
              id="op-client"
              className="input"
              required
              placeholder="Ej: Proveedor Caracas o Cliente #104"
              value={client}
              onChange={(e) => setClient(e.target.value)}
              autoFocus
            />
          </div>

          <div className="grid-2">
            <div className="field">
              <label htmlFor="op-rate-type">Tipo de tasa</label>
              <select
                id="op-rate-type"
                className="select"
                value={rateType}
                onChange={(e) => {
                  const next = e.target.value;
                  setRateType(next);
                  setRateUsed(String(getDefaultRate(next)));
                }}
              >
                <option value="bcvUsd">Dólar BCV Oficial</option>
                <option value="bcvEur">Tasa Euro BCV</option>
                <option value="usdt">Dólar USDT (Binance P2P)</option>
              </select>
            </div>

            <div className="field">
              <label htmlFor="op-rate-val">Tasa aplicada (Bs.)</label>
              <input
                id="op-rate-val"
                type="number"
                step="0.0001"
                min="0.01"
                required
                className="input num"
                value={rateUsed}
                onChange={(e) => setRateUsed(e.target.value)}
              />
            </div>
          </div>

          <div className="grid-2">
            <div className="field">
              <label htmlFor="op-usd">Monto en Dólares ($)</label>
              <input
                id="op-usd"
                type="number"
                step="0.01"
                min="0.01"
                required
                className="input num"
                value={amountUsd}
                onChange={(e) => setAmountUsd(e.target.value)}
              />
            </div>

            <div className="field">
              <label>Total calculado en Bolívares</label>
              <div
                className="input num"
                style={{ fontWeight: 800, background: 'var(--bg-subtle)', display: 'flex', alignItems: 'center' }}
              >
                Bs. {fmtVE(computedVes, 2)}
              </div>
            </div>
          </div>

          <div className="grid-2">
            <div className="field">
              <label htmlFor="op-account">Cuenta / Método de pago</label>
              <select
                id="op-account"
                className="select"
                value={accountId}
                onChange={(e) => setAccountId(e.target.value)}
              >
                <option value="">Sin cuenta asignada</option>
                {accounts.map((a) => (
                  <option key={a.id} value={a.id}>{a.label}</option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="op-ref">Nro. de Referencia bancaria</label>
              <input
                id="op-ref"
                className="input num"
                placeholder="Últimos 6 dígitos o ID"
                value={reference}
                onChange={(e) => setReference(e.target.value)}
              />
            </div>
          </div>

          <div className="grid-2">
            <div className="field">
              <label htmlFor="op-status">Estado de la operación</label>
              <select
                id="op-status"
                className="select"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
              >
                <option value="pendiente">Pendiente por verificar</option>
                <option value="confirmada">Confirmada / Liquidada</option>
              </select>
            </div>

            <div className="field">
              <label htmlFor="op-operator">Responsable</label>
              <input
                id="op-operator"
                className="input"
                placeholder="Ej: María / Tesorería"
                value={operator}
                onChange={(e) => setOperator(e.target.value)}
              />
            </div>
          </div>

          <div className="field">
            <label htmlFor="op-notes">Notas adicionales</label>
            <input
              id="op-notes"
              className="input"
              placeholder="Factura, detalle o comentario interno"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '6px' }}>
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancelar
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Guardando...' : 'Guardar operación'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
