import React, { useState } from 'react';
import { formatAccountBlock, copyToClipboard } from '../utils/format.js';
import {
  IconPlus,
  IconCopy,
  IconWhatsApp,
  IconEdit,
  IconTrash,
  IconClose
} from './Icons.jsx';

const TYPE_META = {
  pago_movil: { label: 'Pago Móvil', tagClass: 'bcv' },
  transferencia: { label: 'Transferencia Bancaria', tagClass: 'eur' },
  usdt: { label: 'Binance Pay / USDT', tagClass: 'usdt' },
  zelle: { label: 'Zelle / Divisas', tagClass: 'bcv' }
};

const EMPTY_FORM = {
  label: '',
  type: 'pago_movil',
  bank: '',
  holder: 'Grupo4U C.A.',
  documentId: '',
  phone: '',
  accountNumber: '',
  emailOrId: '',
  isDefault: false,
  notes: ''
};

export function AccountsView({
  accounts,
  onSaveAccount,
  onDeleteAccount,
  onNotify
}) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  function openNew() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  }

  function openEdit(acc) {
    setEditingId(acc.id);
    setForm({
      label: acc.label || '',
      type: acc.type || 'pago_movil',
      bank: acc.bank || '',
      holder: acc.holder || '',
      documentId: acc.documentId || '',
      phone: acc.phone || '',
      accountNumber: acc.accountNumber || '',
      emailOrId: acc.emailOrId || '',
      isDefault: Boolean(acc.isDefault),
      notes: acc.notes || ''
    });
    setModalOpen(true);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    try {
      await onSaveAccount(editingId, form);
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  }

  async function handleCopy(acc) {
    await copyToClipboard(formatAccountBlock(acc));
    onNotify(`Datos de ${acc.label} copiados`);
  }

  function handleWhatsApp(acc) {
    const text = formatAccountBlock(acc);
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <section className="card">
        <div className="card-header" style={{ flexWrap: 'wrap', marginBottom: 0 }}>
          <div>
            <h2 className="card-title">Directorio de Cuentas y Pago Móvil · Grupo4U</h2>
            <p className="card-desc">
              Centraliza las cuentas autorizadas de Grupo4U para adjuntarlas a cotizaciones o compartirlas por WhatsApp en 1 clic.
            </p>
          </div>
          <button type="button" className="btn btn-primary" onClick={openNew}>
            <IconPlus size={15} />
            <span>Agregar cuenta</span>
          </button>
        </div>
      </section>

      <section className="grid-2">
        {accounts.map((acc) => {
          const meta = TYPE_META[acc.type] || TYPE_META.pago_movil;
          return (
            <article key={acc.id} className="rate-card">
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '8px' }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <span className={`rate-tag ${meta.tagClass}`}>{meta.label}</span>
                      {acc.isDefault && <span className="badge-ok">Principal</span>}
                    </div>
                    <h3 style={{ margin: '8px 0 0', fontSize: '16px', fontWeight: 800 }}>{acc.label}</h3>
                  </div>

                  <div style={{ display: 'flex', gap: '4px' }}>
                    <button type="button" className="btn btn-ghost btn-icon" onClick={() => openEdit(acc)} title="Editar cuenta" aria-label="Editar cuenta">
                      <IconEdit size={15} />
                    </button>
                    <button type="button" className="btn btn-ghost btn-icon" onClick={() => onDeleteAccount(acc.id)} title="Eliminar cuenta" aria-label="Eliminar cuenta">
                      <IconTrash size={15} />
                    </button>
                  </div>
                </div>

                <dl style={{ margin: 0, display: 'grid', gridTemplateColumns: 'auto 1fr', gap: '6px 14px', fontSize: '13px' }}>
                  {acc.bank && (
                    <>
                      <dt style={{ color: 'var(--text-muted)', fontWeight: 600 }}>Banco:</dt>
                      <dd style={{ margin: 0, fontWeight: 600 }}>{acc.bank}</dd>
                    </>
                  )}
                  {acc.holder && (
                    <>
                      <dt style={{ color: 'var(--text-muted)', fontWeight: 600 }}>Titular:</dt>
                      <dd style={{ margin: 0 }}>{acc.holder}</dd>
                    </>
                  )}
                  {acc.documentId && (
                    <>
                      <dt style={{ color: 'var(--text-muted)', fontWeight: 600 }}>RIF / C.I.:</dt>
                      <dd style={{ margin: 0 }} className="num">{acc.documentId}</dd>
                    </>
                  )}
                  {acc.phone && (
                    <>
                      <dt style={{ color: 'var(--text-muted)', fontWeight: 600 }}>Teléfono:</dt>
                      <dd style={{ margin: 0, fontWeight: 700 }} className="num">{acc.phone}</dd>
                    </>
                  )}
                  {acc.accountNumber && (
                    <>
                      <dt style={{ color: 'var(--text-muted)', fontWeight: 600 }}>Cuenta:</dt>
                      <dd style={{ margin: 0, fontWeight: 700, wordBreak: 'break-all' }} className="num">{acc.accountNumber}</dd>
                    </>
                  )}
                  {acc.emailOrId && (
                    <>
                      <dt style={{ color: 'var(--text-muted)', fontWeight: 600 }}>ID / Correo:</dt>
                      <dd style={{ margin: 0, fontWeight: 700, wordBreak: 'break-all' }} className="num">{acc.emailOrId}</dd>
                    </>
                  )}
                </dl>

                {acc.notes && (
                  <p style={{ margin: '2px 0 0', fontSize: '12px', color: 'var(--text-muted)' }}>
                    {acc.notes}
                  </p>
                )}
              </div>

              <div className="rate-footer">
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => handleCopy(acc)}>
                  <IconCopy size={14} />
                  <span>Copiar datos</span>
                </button>
                <button type="button" className="btn btn-whatsapp btn-sm" onClick={() => handleWhatsApp(acc)}>
                  <IconWhatsApp size={14} />
                  <span>Enviar WhatsApp</span>
                </button>
              </div>
            </article>
          );
        })}
      </section>

      {modalOpen && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="acc-modal-title">
          <div className="modal-panel">
            <div className="card-header">
              <div>
                <h2 id="acc-modal-title" className="card-title">
                  {editingId ? 'Editar Cuenta de Pago' : 'Agregar Cuenta de Grupo4U'}
                </h2>
                <p className="card-desc">Disponible inmediatamente en la calculadora y envíos por WhatsApp.</p>
              </div>
              <button type="button" className="btn btn-ghost btn-icon" onClick={() => setModalOpen(false)} aria-label="Cerrar">
                <IconClose size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div className="grid-2">
                <div className="field">
                  <label htmlFor="acc-label">Alias / Nombre interno *</label>
                  <input
                    id="acc-label"
                    className="input"
                    required
                    placeholder="Ej: Pago Móvil Banesco Principal"
                    value={form.label}
                    onChange={(e) => setForm({ ...form, label: e.target.value })}
                  />
                </div>

                <div className="field">
                  <label htmlFor="acc-type">Tipo de cuenta</label>
                  <select
                    id="acc-type"
                    className="select"
                    value={form.type}
                    onChange={(e) => setForm({ ...form, type: e.target.value })}
                  >
                    <option value="pago_movil">Pago Móvil</option>
                    <option value="transferencia">Transferencia Bancaria</option>
                    <option value="usdt">Binance Pay / USDT</option>
                    <option value="zelle">Zelle / Divisas</option>
                  </select>
                </div>
              </div>

              <div className="grid-2">
                <div className="field">
                  <label htmlFor="acc-bank">Banco o Plataforma *</label>
                  <input
                    id="acc-bank"
                    className="input"
                    required
                    placeholder="Ej: Banesco (0134) / Mercantil"
                    value={form.bank}
                    onChange={(e) => setForm({ ...form, bank: e.target.value })}
                  />
                </div>

                <div className="field">
                  <label htmlFor="acc-holder">Titular</label>
                  <input
                    id="acc-holder"
                    className="input"
                    placeholder="Ej: Grupo4U C.A."
                    value={form.holder}
                    onChange={(e) => setForm({ ...form, holder: e.target.value })}
                  />
                </div>
              </div>

              <div className="grid-2">
                <div className="field">
                  <label htmlFor="acc-doc">RIF o Cédula</label>
                  <input
                    id="acc-doc"
                    className="input num"
                    placeholder="J-50123456-0 o V-12345678"
                    value={form.documentId}
                    onChange={(e) => setForm({ ...form, documentId: e.target.value })}
                  />
                </div>

                <div className="field">
                  <label htmlFor="acc-phone">Teléfono (Pago Móvil)</label>
                  <input
                    id="acc-phone"
                    className="input num"
                    placeholder="0414-0000000"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  />
                </div>
              </div>

              <div className="field">
                <label htmlFor="acc-number">Número de cuenta (20 dígitos)</label>
                <input
                  id="acc-number"
                  className="input num"
                  placeholder="0134-0000-00-0000000000"
                  value={form.accountNumber}
                  onChange={(e) => setForm({ ...form, accountNumber: e.target.value })}
                />
              </div>

              <div className="field">
                <label htmlFor="acc-email">Correo / Pay ID / Wallet (opcional)</label>
                <input
                  id="acc-email"
                  className="input"
                  placeholder="finanzas@grupo4u.com o Binance Pay ID"
                  value={form.emailOrId}
                  onChange={(e) => setForm({ ...form, emailOrId: e.target.value })}
                />
              </div>

              <div className="field">
                <label htmlFor="acc-notes">Nota o instrucción</label>
                <input
                  id="acc-notes"
                  className="input"
                  placeholder="Ej: Enviar captura del comprobante"
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                />
              </div>

              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', fontWeight: 600, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={form.isDefault}
                  onChange={(e) => setForm({ ...form, isDefault: e.target.checked })}
                />
                Establecer como cuenta principal por defecto en la calculadora
              </label>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '6px' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
                  Cancelar
                </button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Guardando...' : 'Guardar cuenta'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
