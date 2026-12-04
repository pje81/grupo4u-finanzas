import React, { useState, useMemo } from 'react';
import { fmtVE, formatFullDate } from '../utils/format.js';
import { IconDownload, IconPlus, IconTrash } from './Icons.jsx';

const RATE_LABELS = {
  bcvUsd: { text: 'Dólar BCV', cls: 'bcv' },
  bcvEur: { text: 'Euro BCV', cls: 'eur' },
  usdt: { text: 'USDT P2P', cls: 'usdt' }
};

export function OperationsView({
  operations,
  onOpenNewModal,
  onToggleStatus,
  onDeleteOperation
}) {
  const [dateFilter, setDateFilter] = useState('today');
  const [rateFilter, setRateFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');

  const todayIso = new Date().toISOString().slice(0, 10);

  const filtered = useMemo(() => {
    return operations.filter((op) => {
      if (dateFilter === 'today' && op.date !== todayIso) return false;
      if (dateFilter === '7d') {
        const cutoff = Date.now() - 7 * 24 * 60 * 60 * 1000;
        if (new Date(op.createdAt).getTime() < cutoff) return false;
      }
      if (rateFilter !== 'all' && op.rateType !== rateFilter) return false;
      if (statusFilter !== 'all' && op.status !== statusFilter) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const hay = `${op.client} ${op.reference} ${op.accountLabel} ${op.notes} ${op.operator}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [operations, dateFilter, rateFilter, statusFilter, search, todayIso]);

  const kpis = useMemo(() => {
    const totalUsd = filtered.reduce((sum, o) => sum + Number(o.amountUsd || 0), 0);
    const totalVes = filtered.reduce((sum, o) => sum + Number(o.amountVes || 0), 0);
    const confirmed = filtered.filter((o) => o.status === 'confirmada').length;
    const weightedRate = totalUsd > 0 ? totalVes / totalUsd : 0;
    return { totalUsd, totalVes, confirmed, pending: filtered.length - confirmed, weightedRate };
  }, [filtered]);

  function handleExportCsv() {
    const params = new URLSearchParams();
    params.set('date', dateFilter);
    if (rateFilter !== 'all') params.set('rateType', rateFilter);
    if (statusFilter !== 'all') params.set('status', statusFilter);
    if (search.trim()) params.set('search', search.trim());
    window.location.href = `/api/operations/export.csv?${params.toString()}`;
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* KPIs del periodo */}
      <section className="grid-4" aria-label="Resumen de operaciones">
        <div className="kpi-card">
          <div className="kpi-label">Volumen en Divisas</div>
          <div className="kpi-value num">$ {fmtVE(kpis.totalUsd, 2)}</div>
          <div className="kpi-sub">{filtered.length} {filtered.length === 1 ? 'operación' : 'operaciones'}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Volumen en Bolívares</div>
          <div className="kpi-value num">Bs. {fmtVE(kpis.totalVes, 2)}</div>
          <div className="kpi-sub">Total liquidado en período</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Tasa Promedio Ponderada</div>
          <div className="kpi-value num">Bs. {fmtVE(kpis.weightedRate, 2)}</div>
          <div className="kpi-sub">Relación Bs / USD ejecutada</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Control de Verificación</div>
          <div className="kpi-value num">{kpis.confirmed} / {filtered.length}</div>
          <div className="kpi-sub">{kpis.pending} pendiente{kpis.pending === 1 ? '' : 's'} por confirmar</div>
        </div>
      </section>

      {/* Filtros y Tabla */}
      <section className="card">
        <div className="card-header" style={{ flexWrap: 'wrap' }}>
          <div>
            <h2 className="card-title">Registro de Operaciones · Grupo4U</h2>
            <p className="card-desc">
              Filtra por período, cambia el estado en 1 clic o exporta la tabla lista para Excel.
            </p>
          </div>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-secondary" onClick={handleExportCsv}>
              <IconDownload size={15} />
              <span>Exportar Excel (.csv)</span>
            </button>
            <button type="button" className="btn btn-primary" onClick={onOpenNewModal}>
              <IconPlus size={15} />
              <span>Nueva operación</span>
            </button>
          </div>
        </div>

        {/* Controles de filtro */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '10px', marginBottom: '16px' }}>
          <select className="select" value={dateFilter} onChange={(e) => setDateFilter(e.target.value)} aria-label="Filtrar por fecha">
            <option value="today">Solo hoy ({formatFullDate(todayIso)})</option>
            <option value="7d">Últimos 7 días</option>
            <option value="all">Todo el historial</option>
          </select>

          <select className="select" value={rateFilter} onChange={(e) => setRateFilter(e.target.value)} aria-label="Filtrar por tasa">
            <option value="all">Todas las tasas</option>
            <option value="bcvUsd">Solo Dólar BCV</option>
            <option value="bcvEur">Solo Euro BCV</option>
            <option value="usdt">Solo USDT (P2P)</option>
          </select>

          <select className="select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} aria-label="Filtrar por estado">
            <option value="all">Todos los estados</option>
            <option value="confirmada">Confirmadas</option>
            <option value="pendiente">Pendientes</option>
          </select>

          <input
            type="search"
            className="input"
            placeholder="Buscar cliente, ref..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Buscar operaciones"
          />
        </div>

        {filtered.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '36px 16px', color: 'var(--text-muted)' }}>
            <p style={{ margin: '0 0 12px', fontWeight: 600 }}>No hay operaciones que coincidan con este filtro.</p>
            <button type="button" className="btn btn-primary btn-sm" onClick={onOpenNewModal}>
              <IconPlus size={14} />
              <span>Registrar primera operación</span>
            </button>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Fecha / Hora</th>
                  <th>Cliente / Concepto</th>
                  <th>Tasa</th>
                  <th>Monto USD</th>
                  <th>Monto Bs.</th>
                  <th>Cuenta / Ref.</th>
                  <th>Estado</th>
                  <th style={{ textAlign: 'right' }}>Acción</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((op) => {
                  const rl = RATE_LABELS[op.rateType] || { text: op.rateType, cls: 'bcv' };
                  const timeStr = new Date(op.createdAt).toLocaleTimeString('es-VE', {
                    hour: '2-digit',
                    minute: '2-digit'
                  });
                  return (
                    <tr key={op.id}>
                      <td className="tabular" style={{ whiteSpace: 'nowrap' }}>
                        <div style={{ fontWeight: 600 }}>{formatFullDate(op.date)}</div>
                        <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{timeStr}</div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 700 }}>{op.client}</div>
                        {op.notes && (
                          <div style={{ fontSize: '12px', color: 'var(--text-muted)', maxWidth: '220px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {op.notes}
                          </div>
                        )}
                      </td>
                      <td>
                        <span className={`rate-tag ${rl.cls}`}>{rl.text}</span>
                        <div className="num" style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '3px' }}>
                          {fmtVE(op.rateUsed, op.rateType === 'usdt' ? 2 : 4)}
                        </div>
                      </td>
                      <td className="num" style={{ fontWeight: 700, whiteSpace: 'nowrap' }}>
                        $ {fmtVE(op.amountUsd, 2)}
                      </td>
                      <td className="num" style={{ fontWeight: 800, whiteSpace: 'nowrap' }}>
                        Bs. {fmtVE(op.amountVes, 2)}
                      </td>
                      <td>
                        <div style={{ fontSize: '13px', fontWeight: 600 }}>{op.accountLabel || '—'}</div>
                        <div className="num" style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                          {op.reference ? `Ref: ${op.reference}` : 'Sin referencia'}
                        </div>
                      </td>
                      <td>
                        <button
                          type="button"
                          className={op.status === 'confirmada' ? 'badge-ok' : 'badge-warn'}
                          onClick={() => onToggleStatus(op)}
                          title="Clic para cambiar entre Confirmada y Pendiente"
                        >
                          {op.status === 'confirmada' ? 'Confirmada' : 'Pendiente'}
                        </button>
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <button
                          type="button"
                          className="btn btn-ghost btn-icon"
                          onClick={() => onDeleteOperation(op.id)}
                          title="Eliminar operación"
                          aria-label="Eliminar operación"
                        >
                          <IconTrash size={15} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
