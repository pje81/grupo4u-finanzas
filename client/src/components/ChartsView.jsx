import React, { useState, useEffect } from 'react';
import { fmtVE, formatShortDate, formatFullDate } from '../utils/format.js';

export function ChartsView() {
  const [days, setDays] = useState(30);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [hoverIdx, setHoverIdx] = useState(null);
  const [reloadNonce, setReloadNonce] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setErrorMsg('');
    fetch('/api/rates/trend?days=30', { cache: 'no-store' })
      .then(async (r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      })
      .then((json) => {
        if (active) {
          setData(json);
          setHoverIdx(null);
        }
      })
      .catch((err) => {
        if (active) setErrorMsg(err?.message || 'No se pudo cargar el histórico');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [reloadNonce]);

  const allPoints = data?.points || [];
  const points = allPoints.slice(-days);
  const activePoint = hoverIdx !== null && points[hoverIdx] ? points[hoverIdx] : points[points.length - 1];

  const summary = points.length > 0
    ? (() => {
        const first = points[0];
        const last = points[points.length - 1];
        const pct = (a, b) => (a > 0 ? Number((((b - a) / a) * 100).toFixed(2)) : 0);
        const avgBrecha = points.reduce((s, p) => s + p.brechaPct, 0) / points.length;
        return {
          daysCount: points.length,
          bcvUsdChangePct: pct(first.bcvUsd, last.bcvUsd),
          bcvEurChangePct: pct(first.bcvEur, last.bcvEur),
          usdtChangePct: pct(first.usdt, last.usdt),
          avgBrechaPct: Number(avgBrecha.toFixed(2)),
          maxBrechaPct: Number(Math.max(...points.map((p) => p.brechaPct)).toFixed(2)),
          minBrechaPct: Number(Math.min(...points.map((p) => p.brechaPct)).toFixed(2))
        };
      })()
    : null;

  // Dimensiones SVG
  const W = 820;
  const H = 260;
  const pad = { top: 18, right: 20, bottom: 32, left: 58 };
  const plotW = W - pad.left - pad.right;
  const plotH = H - pad.top - pad.bottom;

  let minRate = 0;
  let maxRate = 1;
  if (points.length > 0) {
    const allVals = points.flatMap((p) => [p.bcvUsd, p.bcvEur, p.usdt]);
    const lo = Math.min(...allVals);
    const hi = Math.max(...allVals);
    const margin = Math.max((hi - lo) * 0.12, 8);
    minRate = Math.floor(lo - margin);
    maxRate = Math.ceil(hi + margin);
  }

  const xPos = (i) =>
    points.length <= 1 ? pad.left + plotW / 2 : pad.left + (i / (points.length - 1)) * plotW;
  const yRate = (v) => pad.top + plotH - ((v - minRate) / Math.max(maxRate - minRate, 1)) * plotH;

  function buildPath(getter) {
    return points
      .map((p, i) => `${i === 0 ? 'M' : 'L'} ${xPos(i).toFixed(1)} ${yRate(getter(p)).toFixed(1)}`)
      .join(' ');
  }

  // Gráfico de Brecha (%)
  const BH = 185;
  const bPlotH = BH - pad.top - pad.bottom;
  const maxBrechaVal = points.length > 0 ? Math.max(...points.map((p) => p.brechaPct), 5) * 1.15 : 25;
  const yBrecha = (v) => pad.top + bPlotH - (Math.max(v, 0) / maxBrechaVal) * bPlotH;

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => minRate + (maxRate - minRate) * t);
  const xTickStep = Math.max(1, Math.ceil(points.length / 6));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Controles y KPIs */}
      <section className="card">
        <div className="card-header" style={{ flexWrap: 'wrap', marginBottom: 0 }}>
          <div>
            <h2 className="card-title">Evolución Histórica de Tasas y Brecha Cambiaria</h2>
            <p className="card-desc">
              {data?.source || 'Datos históricos BCV y mercado P2P'} · Pasa el cursor o toca cualquier fecha para inspeccionar.
            </p>
          </div>
          <div className="segmented" role="group" aria-label="Rango histórico">
            <button
              type="button"
              className={days === 7 ? 'active' : ''}
              onClick={() => {
                setDays(7);
                setHoverIdx(null);
              }}
            >
              Últimos 7 días
            </button>
            <button
              type="button"
              className={days === 30 ? 'active' : ''}
              onClick={() => {
                setDays(30);
                setHoverIdx(null);
              }}
            >
              Últimos 30 días
            </button>
          </div>
        </div>
      </section>

      {summary && (
        <section className="grid-4">
          <div className="kpi-card">
            <div className="kpi-label">Variación Dólar BCV ({summary.daysCount}d)</div>
            <div className="kpi-value num">
              {summary.bcvUsdChangePct >= 0 ? '+' : ''}
              {fmtVE(summary.bcvUsdChangePct, 2)}%
            </div>
            <div className="kpi-sub">Cierre actual: Bs. {fmtVE(points[points.length - 1]?.bcvUsd, 2)}</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Variación Euro BCV ({summary.daysCount}d)</div>
            <div className="kpi-value num">
              {summary.bcvEurChangePct >= 0 ? '+' : ''}
              {fmtVE(summary.bcvEurChangePct, 2)}%
            </div>
            <div className="kpi-sub">Cierre actual: Bs. {fmtVE(points[points.length - 1]?.bcvEur, 2)}</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Variación USDT / P2P ({summary.daysCount}d)</div>
            <div className="kpi-value num">
              {summary.usdtChangePct >= 0 ? '+' : ''}
              {fmtVE(summary.usdtChangePct, 2)}%
            </div>
            <div className="kpi-sub">Cierre actual: Bs. {fmtVE(points[points.length - 1]?.usdt, 2)}</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Brecha Promedio ({summary.daysCount}d)</div>
            <div className="kpi-value num">{fmtVE(summary.avgBrechaPct, 2)}%</div>
            <div className="kpi-sub">
              Mín {fmtVE(summary.minBrechaPct, 1)}% · Máx {fmtVE(summary.maxBrechaPct, 1)}%
            </div>
          </div>
        </section>
      )}

      {/* Gráfico 1: Comparativa de Tasas */}
      <section className="card">
        <div className="card-header" style={{ flexWrap: 'wrap' }}>
          <div>
            <h3 className="card-title">Comparativa de Cotizaciones (Bs.)</h3>
            {activePoint && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '14px', marginTop: '6px', fontSize: '12px' }} className="tabular">
                <strong>{formatFullDate(activePoint.date)}</strong>
                <span style={{ color: 'var(--accent-bcv)', fontWeight: 700 }}>
                  ● BCV USD: Bs. {fmtVE(activePoint.bcvUsd, 2)}
                </span>
                <span style={{ color: 'var(--accent-eur)', fontWeight: 700 }}>
                  ● Euro BCV: Bs. {fmtVE(activePoint.bcvEur, 2)}
                </span>
                <span style={{ color: 'var(--accent-usdt)', fontWeight: 700 }}>
                  ● USDT P2P: Bs. {fmtVE(activePoint.usdt, 2)}
                </span>
                <span style={{ color: 'var(--text-secondary)', fontWeight: 700 }}>
                  Brecha: {fmtVE(activePoint.brechaPct, 2)}%
                </span>
              </div>
            )}
          </div>
        </div>

        {loading ? (
          <div style={{ padding: '40px 0', textAlign: 'center', color: 'var(--text-muted)' }}>
            Cargando serie histórica oficial...
          </div>
        ) : errorMsg || points.length === 0 ? (
          <div style={{ padding: '32px 0', textAlign: 'center', color: 'var(--text-muted)' }}>
            <p style={{ margin: '0 0 10px' }}>{errorMsg || 'Sin datos históricos disponibles.'}</p>
            <button type="button" className="btn btn-primary btn-sm" onClick={() => setReloadNonce((n) => n + 1)}>
              Reintentar carga
            </button>
          </div>
        ) : (
          <div style={{ width: '100%', overflowX: 'auto' }}>
            <svg
              viewBox={`0 0 ${W} ${H}`}
              style={{ width: '100%', minWidth: '520px', height: 'auto', display: 'block' }}
              role="img"
              aria-label="Gráfico histórico de tasas BCV USD, Euro BCV y USDT P2P"
            >
              {yTicks.map((val, idx) => {
                const y = yRate(val);
                return (
                  <g key={idx}>
                    <line x1={pad.left} y1={y} x2={W - pad.right} y2={y} stroke="var(--border-color)" strokeDasharray="3 4" />
                    <text x={pad.left - 8} y={y + 4} textAnchor="end" fontSize="11" fill="var(--text-muted)" className="num">
                      {fmtVE(val, 0)}
                    </text>
                  </g>
                );
              })}

              {points.map((p, i) =>
                i % xTickStep === 0 || i === points.length - 1 ? (
                  <text key={p.date} x={xPos(i)} y={H - 8} textAnchor="middle" fontSize="11" fill="var(--text-muted)" className="num">
                    {formatShortDate(p.date)}
                  </text>
                ) : null
              )}

              <path d={buildPath((p) => p.bcvUsd)} fill="none" stroke="var(--accent-bcv)" strokeWidth="2.6" strokeLinejoin="round" />
              <path d={buildPath((p) => p.bcvEur)} fill="none" stroke="var(--accent-eur)" strokeWidth="2.6" strokeLinejoin="round" />
              <path d={buildPath((p) => p.usdt)} fill="none" stroke="var(--accent-usdt)" strokeWidth="2.6" strokeLinejoin="round" />

              {activePoint && (
                <g>
                  <line
                    x1={xPos(hoverIdx ?? points.length - 1)}
                    y1={pad.top}
                    x2={xPos(hoverIdx ?? points.length - 1)}
                    y2={H - pad.bottom}
                    stroke="var(--border-strong)"
                    strokeDasharray="3 3"
                  />
                  <circle cx={xPos(hoverIdx ?? points.length - 1)} cy={yRate(activePoint.bcvUsd)} r="4.5" fill="var(--accent-bcv)" />
                  <circle cx={xPos(hoverIdx ?? points.length - 1)} cy={yRate(activePoint.bcvEur)} r="4.5" fill="var(--accent-eur)" />
                  <circle cx={xPos(hoverIdx ?? points.length - 1)} cy={yRate(activePoint.usdt)} r="4.5" fill="var(--accent-usdt)" />
                </g>
              )}

              {points.map((p, i) => {
                const sliceW = plotW / Math.max(points.length, 1);
                return (
                  <rect
                    key={p.date}
                    x={xPos(i) - sliceW / 2}
                    y={pad.top}
                    width={sliceW}
                    height={plotH}
                    fill="transparent"
                    style={{ cursor: 'crosshair' }}
                    onMouseEnter={() => setHoverIdx(i)}
                    onClick={() => setHoverIdx(i)}
                  />
                );
              })}
            </svg>
          </div>
        )}
      </section>

      {/* Gráfico 2: Brecha Cambiaria (%) */}
      {points.length > 0 && (
        <section className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Brecha Cambiaria Diaria · USDT vs Dólar BCV (%)</h3>
              <p className="card-desc">
                Diferencial porcentual diario entre el mercado P2P (USDT) y la tasa oficial BCV.
              </p>
            </div>
          </div>

          <div style={{ width: '100%', overflowX: 'auto' }}>
            <svg
              viewBox={`0 0 ${W} ${BH}`}
              style={{ width: '100%', minWidth: '520px', height: 'auto', display: 'block' }}
              role="img"
              aria-label="Gráfico de brecha cambiaria porcentual"
            >
              {[0, 0.5, 1].map((t, idx) => {
                const v = maxBrechaVal * t;
                const y = yBrecha(v);
                return (
                  <g key={idx}>
                    <line x1={pad.left} y1={y} x2={W - pad.right} y2={y} stroke="var(--border-color)" strokeDasharray="3 4" />
                    <text x={pad.left - 8} y={y + 4} textAnchor="end" fontSize="11" fill="var(--text-muted)" className="num">
                      {fmtVE(v, 0)}%
                    </text>
                  </g>
                );
              })}

              {points.map((p, i) => {
                const barW = Math.max(6, Math.min(26, (plotW / points.length) * 0.65));
                const bx = xPos(i) - barW / 2;
                const by = yBrecha(p.brechaPct);
                const bh = Math.max(2, BH - pad.bottom - by);
                const isSelected = (hoverIdx ?? points.length - 1) === i;
                return (
                  <g key={p.date} style={{ cursor: 'pointer' }} onMouseEnter={() => setHoverIdx(i)} onClick={() => setHoverIdx(i)}>
                    <rect
                      x={bx}
                      y={by}
                      width={barW}
                      height={bh}
                      rx="3"
                      fill={isSelected ? '#ffce43' : '#29366a'}
                      opacity={isSelected ? 1 : 0.78}
                    />
                    {(i % xTickStep === 0 || i === points.length - 1) && (
                      <text x={xPos(i)} y={BH - 8} textAnchor="middle" fontSize="11" fill="var(--text-muted)" className="num">
                        {formatShortDate(p.date)}
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>
          </div>
        </section>
      )}
    </div>
  );
}
