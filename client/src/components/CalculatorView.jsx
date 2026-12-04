import React, { useState, useEffect } from 'react';
import {
  fmtVE,
  parseUserNumber,
  buildWhatsAppQuote,
  copyToClipboard
} from '../utils/format.js';
import {
  IconCopy,
  IconWhatsApp,
  IconEdit,
  IconPlus,
  IconClose
} from './Icons.jsx';

const PRESETS_USD = [10, 20, 50, 100, 250, 500, 1000];
const PRESETS_VES = [10000, 50000, 100000, 250000, 500000, 1000000];

export function CalculatorView({
  ratesData,
  accounts,
  onQuickRegister,
  onNotify
}) {
  const [mode, setMode] = useState('usd_to_ves');
  const [inputText, setInputText] = useState('100');
  const [usdtMode, setUsdtMode] = useState('average'); // 'buy' | 'average' | 'sell'
  const [overrides, setOverrides] = useState({ bcvUsd: null, bcvEur: null, usdt: null });
  const [editingKey, setEditingKey] = useState(null);
  const [editDraft, setEditDraft] = useState('');
  const [selectedAccountId, setSelectedAccountId] = useState('');
  const [quoteRateFilter, setQuoteRateFilter] = useState('usdt');

  useEffect(() => {
    if (!selectedAccountId && accounts.length > 0) {
      const def = accounts.find((a) => a.isDefault) || accounts[0];
      setSelectedAccountId(def.id);
    }
  }, [accounts, selectedAccountId]);

  const liveBcvUsd = ratesData?.bcv?.usd || 935.4819;
  const liveBcvEur = ratesData?.bcv?.eur || 1012.0698;
  const liveUsdt =
    usdtMode === 'buy'
      ? ratesData?.usdt?.buy || 1081.43
      : usdtMode === 'sell'
      ? ratesData?.usdt?.sell || 1086.0
      : ratesData?.usdt?.average || 1083.71;

  const activeRates = {
    bcvUsd: overrides.bcvUsd ?? liveBcvUsd,
    bcvEur: overrides.bcvEur ?? liveBcvEur,
    usdt: overrides.usdt ?? liveUsdt
  };

  const amount = parseUserNumber(inputText);
  const presets = mode === 'usd_to_ves' ? PRESETS_USD : PRESETS_VES;
  const hasAnyOverride = Boolean(overrides.bcvUsd || overrides.bcvEur || overrides.usdt);
  const selectedAccount = accounts.find((a) => a.id === selectedAccountId) || null;

  const eurDiffBs = activeRates.bcvEur - activeRates.bcvUsd;
  const eurDiffPct = activeRates.bcvUsd > 0 ? (eurDiffBs / activeRates.bcvUsd) * 100 : 0;
  const usdtDiffBs = activeRates.usdt - activeRates.bcvUsd;
  const usdtDiffPct = activeRates.bcvUsd > 0 ? (usdtDiffBs / activeRates.bcvUsd) * 100 : 0;
  const usdtVsEurBs = activeRates.usdt - activeRates.bcvEur;
  const usdtVsEurPct = activeRates.bcvEur > 0 ? (usdtVsEurBs / activeRates.bcvEur) * 100 : 0;

  function calcResult(rate) {
    if (mode === 'usd_to_ves') return amount * rate;
    return rate > 0 ? amount / rate : 0;
  }

  const resBcvUsd = calcResult(activeRates.bcvUsd);
  const resBcvEur = calcResult(activeRates.bcvEur);
  const resUsdt = calcResult(activeRates.usdt);

  const spreadsList = [
    {
      id: 'usdt-bcv',
      label: 'Diferencial USDT vs Dólar BCV',
      pct: usdtDiffPct,
      unitBs: usdtDiffBs,
      totalText:
        mode === 'usd_to_ves'
          ? `Para $ ${fmtVE(amount, 2)}: ${resUsdt - resBcvUsd >= 0 ? '+' : '-'}Bs. ${fmtVE(Math.abs(resUsdt - resBcvUsd), 2)}`
          : `Diferencia: ${fmtVE(Math.abs(resBcvUsd - resUsdt), 2)} $`,
      accent: 'var(--accent-usdt)'
    },
    {
      id: 'eur-bcv',
      label: 'Diferencial Euro BCV vs Dólar BCV',
      pct: eurDiffPct,
      unitBs: eurDiffBs,
      totalText:
        mode === 'usd_to_ves'
          ? `Para $ ${fmtVE(amount, 2)}: ${resBcvEur - resBcvUsd >= 0 ? '+' : '-'}Bs. ${fmtVE(Math.abs(resBcvEur - resBcvUsd), 2)}`
          : `Diferencia: ${fmtVE(Math.abs(resBcvUsd - resBcvEur), 2)} $`,
      accent: 'var(--accent-eur)'
    },
    {
      id: 'usdt-eur',
      label: 'Diferencial USDT vs Euro BCV',
      pct: usdtVsEurPct,
      unitBs: usdtVsEurBs,
      totalText:
        mode === 'usd_to_ves'
          ? `Para $ ${fmtVE(amount, 2)}: ${resUsdt - resBcvEur >= 0 ? '+' : '-'}Bs. ${fmtVE(Math.abs(resUsdt - resBcvEur), 2)}`
          : `Diferencia: ${fmtVE(Math.abs(resBcvEur - resUsdt), 2)} $`,
      accent: 'var(--accent-bcv)'
    }
  ];

  function startEdit(key) {
    setEditingKey(key);
    setEditDraft(String(activeRates[key]));
  }

  function saveEdit(key) {
    const val = Number.parseFloat(editDraft);
    if (Number.isFinite(val) && val > 0) {
      setOverrides((prev) => ({ ...prev, [key]: val }));
      onNotify('Tasa ajustada manualmente');
    }
    setEditingKey(null);
  }

  async function handleCopyAmount(value, key) {
    const clean = value.toFixed(2).replace('.', ',');
    await copyToClipboard(clean);
    const label = mode === 'usd_to_ves' ? `Bs. ${fmtVE(value, 2)}` : `${key === 'usdt' ? '' : '$ '}${fmtVE(value, 2)}${key === 'usdt' ? ' USDT' : ''}`;
    onNotify(`Monto copiado: ${label}`);
  }

  async function handleCopyWhatsAppQuote() {
    const text = buildWhatsAppQuote({
      mode,
      amount,
      rates: activeRates,
      selectedAccount,
      highlightRateKey: quoteRateFilter
    });
    await copyToClipboard(text);
    onNotify('Cotización con datos bancarios copiada');
  }

  function handleOpenWhatsApp() {
    const text = buildWhatsAppQuote({
      mode,
      amount,
      rates: activeRates,
      selectedAccount,
      highlightRateKey: quoteRateFilter
    });
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
  }

  function handleRegisterCard(rateType, rateUsed, resultValue) {
    const amountUsd = mode === 'usd_to_ves' ? amount : resultValue;
    const amountVes = mode === 'usd_to_ves' ? resultValue : amount;
    onQuickRegister({
      direction: mode,
      rateType,
      rateUsed,
      amountUsd: Number(amountUsd.toFixed(2)),
      amountVes: Number(amountVes.toFixed(2)),
      accountId: selectedAccountId
    });
  }

  const cards = [
    {
      key: 'bcvUsd',
      tag: 'BCV Oficial',
      tagClass: 'bcv',
      title: 'Dólar BCV',
      subtitle: 'Tasa oficial por 1 USD',
      rate: activeRates.bcvUsd,
      rateDec: 4,
      meta: overrides.bcvUsd ? 'Manual' : ratesData?.bcv?.dateLabel || 'Oficial BCV',
      result: resBcvUsd,
      diffText: mode === 'usd_to_ves' ? 'Referencia legal Banco Central' : 'Cálculo directo a tasa BCV',
      sourceLabel: ratesData?.bcv?.source || 'bcv.org.ve',
      sourceUrl: ratesData?.bcv?.url || 'https://www.bcv.org.ve/'
    },
    {
      key: 'bcvEur',
      tag: 'Euro BCV',
      tagClass: 'eur',
      title: 'Dólar a Tasa Euro BCV',
      subtitle: 'Tasa Euro oficial BCV',
      rate: activeRates.bcvEur,
      rateDec: 4,
      meta: `${eurDiffPct >= 0 ? '+' : ''}${fmtVE(eurDiffPct, 2)}% vs BCV${overrides.bcvEur ? ' · Manual' : ''}`,
      result: resBcvEur,
      diffText:
        mode === 'usd_to_ves'
          ? `+Bs. ${fmtVE(Math.max(resBcvEur - resBcvUsd, 0), 2)} respecto a Dólar BCV`
          : `-${fmtVE(Math.max(resBcvUsd - resBcvEur, 0), 2)} $ respecto a Dólar BCV`,
      sourceLabel: ratesData?.bcv?.source || 'bcv.org.ve',
      sourceUrl: ratesData?.bcv?.url || 'https://www.bcv.org.ve/'
    },
    {
      key: 'usdt',
      tag: 'Binance P2P',
      tagClass: 'usdt',
      title: 'Dólar USDT',
      subtitle: 'Referencia verificada Binance P2P',
      rate: activeRates.usdt,
      rateDec: 2,
      meta: `${usdtDiffPct >= 0 ? '+' : ''}${fmtVE(usdtDiffPct, 2)}% brecha${overrides.usdt ? ' · Manual' : ''}`,
      result: resUsdt,
      diffText:
        mode === 'usd_to_ves'
          ? `+Bs. ${fmtVE(Math.max(resUsdt - resBcvUsd, 0), 2)} respecto a Dólar BCV`
          : `-${fmtVE(Math.max(resBcvUsd - resUsdt, 0), 2)} $ respecto a Dólar BCV`,
      sourceLabel: ratesData?.usdt?.source || 'p2p.binance.com',
      sourceUrl: ratesData?.usdt?.url || 'https://p2p.binance.com/es-LA/trade/all-payments/USDT?fiat=VES'
    }
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Panel de monto */}
      <section className="card">
        <div className="card-header" style={{ flexWrap: 'wrap' }}>
          <div>
            <h2 className="card-title">
              {mode === 'usd_to_ves' ? 'Monto a cambiar en Dólares ($)' : 'Monto disponible en Bolívares (Bs.)'}
            </h2>
            <p className="card-desc">
              Calcula al instante el monto exacto a transferir en cada tasa oficial y de mercado.
            </p>
          </div>

          <div className="segmented" role="group" aria-label="Dirección de conversión">
            <button
              id="btn-mode-usd"
              type="button"
              className={mode === 'usd_to_ves' ? 'active' : ''}
              onClick={() => {
                setMode('usd_to_ves');
                setInputText('100');
              }}
            >
              $ Divisas → Bs.
            </button>
            <button
              id="btn-mode-ves"
              type="button"
              className={mode === 'ves_to_usd' ? 'active' : ''}
              onClick={() => {
                setMode('ves_to_usd');
                setInputText('100000');
              }}
            >
              Bs. → $ Divisas
            </button>
          </div>
        </div>

        <div className="amount-input-wrap">
          <span className="amount-prefix">{mode === 'usd_to_ves' ? '$' : 'Bs.'}</span>
          <input
            id="calc-amount-input"
            type="text"
            inputMode="decimal"
            className={`amount-input ${mode === 'ves_to_usd' ? 'ves-mode' : ''}`}
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder="0,00"
            aria-label="Monto a convertir"
          />
          {inputText && (
            <button
              type="button"
              className="btn btn-ghost btn-icon amount-clear"
              onClick={() => setInputText('')}
              aria-label="Limpiar monto"
            >
              <IconClose size={18} />
            </button>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px', marginTop: '14px' }}>
          <div className="chips-row">
            {presets.map((val) => (
              <button
                key={val}
                type="button"
                className={`chip ${Math.abs(amount - val) < 0.001 ? 'active' : ''}`}
                onClick={() => setInputText(String(val))}
              >
                {mode === 'usd_to_ves' ? `$${fmtVE(val, 0)}` : `Bs. ${fmtVE(val, 0)}`}
              </button>
            ))}
          </div>

          {hasAnyOverride && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                setOverrides({ bcvUsd: null, bcvEur: null, usdt: null });
                onNotify('Tasas en vivo restablecidas');
              }}
            >
              Restablecer tasas en vivo
            </button>
          )}
        </div>
      </section>

      {/* Diferencial Cambiario en tiempo real */}
      <section className="grid-3" aria-label="Diferencial cambiario entre tasas">
        {spreadsList.map((s) => (
          <div key={s.id} className="kpi-card" style={{ padding: '14px 16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
              <span className="kpi-label">{s.label}</span>
              <span
                className="num"
                style={{
                  fontSize: '12px',
                  fontWeight: 700,
                  color: s.accent
                }}
              >
                {s.unitBs >= 0 ? '+' : '-'}Bs. {fmtVE(Math.abs(s.unitBs), 2)} / $
              </span>
            </div>
            <div
              className="kpi-value num"
              style={{ fontSize: '22px', marginTop: '4px', color: s.accent }}
            >
              {s.pct >= 0 ? '+' : ''}
              {fmtVE(s.pct, 2)}%
            </div>
            <div className="kpi-sub tabular">{s.totalText}</div>
          </div>
        ))}
      </section>

      {/* Tarjetas de las 3 Tasas */}
      <section className="grid-3" aria-label="Cotizaciones en tiempo real">
        {cards.map((c) => (
          <article key={c.key} className="rate-card">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '8px' }}>
                <div>
                  <span className={`rate-tag ${c.tagClass}`}>{c.tag}</span>
                  <h3 style={{ margin: '8px 0 0', fontSize: '16px', fontWeight: 800 }}>{c.title}</h3>
                </div>
                <button
                  type="button"
                  className="btn btn-ghost btn-icon"
                  onClick={() => (editingKey === c.key ? setEditingKey(null) : startEdit(c.key))}
                  title={`Editar tasa ${c.title}`}
                  aria-label={`Editar tasa ${c.title}`}
                >
                  <IconEdit size={15} />
                </button>
              </div>

              <div>
                <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{c.subtitle}</div>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px', flexWrap: 'wrap', marginTop: '3px' }}>
                  <span className="rate-value num">Bs. {fmtVE(c.rate, c.rateDec)}</span>
                  <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)' }}>{c.meta}</span>
                </div>

                {c.key === 'usdt' && !overrides.usdt && ratesData?.usdt && (
                  <div style={{ display: 'flex', gap: '4px', marginTop: '8px', flexWrap: 'wrap' }}>
                    {[
                      { id: 'buy', label: `Compra ${fmtVE(ratesData.usdt.buy, 2)}` },
                      { id: 'average', label: `Prom ${fmtVE(ratesData.usdt.average, 2)}` },
                      { id: 'sell', label: `Venta ${fmtVE(ratesData.usdt.sell, 2)}` }
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setUsdtMode(opt.id)}
                        className="btn btn-sm"
                        style={{
                          padding: '3px 8px',
                          fontSize: '12px',
                          background: usdtMode === opt.id ? 'var(--brand-navy)' : 'var(--bg-subtle)',
                          color: usdtMode === opt.id ? '#fff' : 'var(--text-secondary)'
                        }}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                )}

                {editingKey === c.key && (
                  <div style={{ display: 'flex', gap: '6px', marginTop: '8px' }}>
                    <input
                      type="number"
                      step="0.0001"
                      className="input num"
                      value={editDraft}
                      onChange={(e) => setEditDraft(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') saveEdit(c.key);
                        if (e.key === 'Escape') setEditingKey(null);
                      }}
                      autoFocus
                    />
                    <button type="button" className="btn btn-primary btn-sm" onClick={() => saveEdit(c.key)}>
                      OK
                    </button>
                  </div>
                )}
              </div>

              <div className="transfer-box">
                <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)' }}>
                  {mode === 'usd_to_ves' ? 'Bolívares a transferir' : `Equivalente (${c.tag})`}
                </div>
                <div className="transfer-amount num">
                  {mode === 'usd_to_ves'
                    ? `Bs. ${fmtVE(c.result, 2)}`
                    : c.key === 'usdt'
                    ? `${fmtVE(c.result, 2)} USDT`
                    : `$ ${fmtVE(c.result, 2)}`}
                </div>
                <div style={{ fontSize: '12px', color: 'var(--text-muted)' }} className="tabular">
                  {c.diffText}
                </div>
              </div>
            </div>

            <div className="rate-footer">
              <a
                href={c.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                style={{ fontSize: '12px', color: 'var(--text-muted)', textDecoration: 'none' }}
                title={`Fuente: ${c.sourceLabel}`}
              >
                {c.sourceLabel.split(' ')[0]} ↗
              </a>

              <div style={{ display: 'flex', gap: '6px' }}>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => handleCopyAmount(c.result, c.key)}
                  title="Copiar monto para Pago Móvil / transferencia"
                >
                  <IconCopy size={13} />
                  <span>Copiar</span>
                </button>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => handleRegisterCard(c.key, c.rate, c.result)}
                  title="Registrar en el historial de operaciones del día"
                >
                  <IconPlus size={13} />
                  <span>Registrar</span>
                </button>
              </div>
            </div>
          </article>
        ))}
      </section>

      {/* Envío rápido por WhatsApp con cuenta bancaria de Grupo4U */}
      <section className="card">
        <div className="card-header" style={{ flexWrap: 'wrap' }}>
          <div>
            <h2 className="card-title">Enviar Cotización + Datos de Pago en 1 Clic</h2>
            <p className="card-desc">
              Adjunta una cuenta bancaria o Pago Móvil de Grupo4U y comparte la cotización lista por WhatsApp.
            </p>
          </div>
        </div>

        <div className="grid-2" style={{ alignItems: 'end' }}>
          <div className="field">
            <label htmlFor="quote-account-select">Cuenta bancaria / Pago Móvil a incluir</label>
            <select
              id="quote-account-select"
              className="select"
              value={selectedAccountId}
              onChange={(e) => setSelectedAccountId(e.target.value)}
            >
              <option value="">Sin datos bancarios (solo montos)</option>
              {accounts.map((acc) => (
                <option key={acc.id} value={acc.id}>
                  {acc.label} {acc.isDefault ? '★' : ''}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="quote-rate-filter">Tasas a mostrar en el mensaje</label>
            <select
              id="quote-rate-filter"
              className="select"
              value={quoteRateFilter}
              onChange={(e) => setQuoteRateFilter(e.target.value)}
            >
              <option value="usdt">Solo Dólar USDT (Binance P2P)</option>
              <option value="all">Las 3 tasas (BCV, Euro BCV y USDT)</option>
              <option value="bcvUsd">Solo Dólar BCV</option>
              <option value="bcvEur">Solo Tasa Euro BCV</option>
            </select>
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', marginTop: '16px' }}>
          <button type="button" className="btn btn-whatsapp" onClick={handleOpenWhatsApp}>
            <IconWhatsApp size={16} />
            <span>Enviar por WhatsApp</span>
          </button>
          <button type="button" className="btn btn-gold" onClick={handleCopyWhatsAppQuote}>
            <IconCopy size={15} />
            <span>Copiar mensaje completo</span>
          </button>
        </div>
      </section>
    </div>
  );
}
