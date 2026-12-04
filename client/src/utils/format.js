export function fmtVE(num, decimals = 2) {
  if (!Number.isFinite(Number(num))) return decimals > 0 ? `0,${'0'.repeat(decimals)}` : '0';
  const fixed = Number(num).toFixed(decimals);
  const [intPart, decPart] = fixed.split('.');
  const withDots = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return decimals > 0 ? `${withDots},${decPart}` : withDots;
}

export function parseUserNumber(raw) {
  if (raw === null || raw === undefined) return 0;
  let s = String(raw).trim().replace(/[^0-9.,]/g, '');
  if (!s) return 0;
  const lastComma = s.lastIndexOf(',');
  const lastDot = s.lastIndexOf('.');
  if (lastComma > -1 && lastDot > -1) {
    if (lastComma > lastDot) {
      s = s.replace(/\./g, '').replace(',', '.');
    } else {
      s = s.replace(/,/g, '');
    }
  } else if (lastComma > -1) {
    const parts = s.split(',');
    if (parts.length === 2 && parts[1].length <= 4) {
      s = `${parts[0]}.${parts[1]}`;
    } else {
      s = s.replace(/,/g, '');
    }
  } else if (lastDot > -1) {
    const parts = s.split('.');
    if (parts.length > 2) s = s.replace(/\./g, '');
  }
  const n = Number.parseFloat(s);
  return Number.isFinite(n) && n >= 0 ? n : 0;
}

export function formatShortDate(iso) {
  if (!iso) return '';
  const parts = iso.slice(0, 10).split('-');
  if (parts.length !== 3) return iso;
  return `${parts[2]}/${parts[1]}`;
}

export function formatFullDate(iso) {
  if (!iso) return '';
  const parts = iso.slice(0, 10).split('-');
  if (parts.length !== 3) return iso;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export function formatAccountBlock(account) {
  if (!account) return '';
  const lines = [`*Datos de pago · ${account.label}*`];
  if (account.bank) lines.push(`Banco / Plataforma: ${account.bank}`);
  if (account.holder) lines.push(`Titular: ${account.holder}`);
  if (account.documentId) lines.push(`RIF / Cédula: ${account.documentId}`);
  if (account.phone) lines.push(`Teléfono Pago Móvil: ${account.phone}`);
  if (account.accountNumber) lines.push(`Nro. Cuenta: ${account.accountNumber}`);
  if (account.emailOrId) lines.push(`Correo / Pay ID: ${account.emailOrId}`);
  return lines.join('\n');
}

export function buildWhatsAppQuote({ mode, amount, rates, selectedAccount, highlightRateKey }) {
  const today = new Date().toLocaleDateString('es-VE', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  });

  const lines = [`*Cotización Cambiaria · Grupo4U* (${today})`];

  if (mode === 'usd_to_ves') {
    lines.push(`Monto a cambiar: *$ ${fmtVE(amount, 2)}*`, '');
    const entries = [
      { key: 'bcvUsd', name: 'Dólar BCV', rate: rates.bcvUsd, dec: 4 },
      { key: 'bcvEur', name: 'Tasa Euro BCV', rate: rates.bcvEur, dec: 4 },
      { key: 'usdt', name: 'Dólar USDT (Binance P2P)', rate: rates.usdt, dec: 2 }
    ];
    for (const e of entries) {
      if (highlightRateKey && highlightRateKey !== 'all' && e.key !== highlightRateKey) continue;
      lines.push(`• *${e.name}* (Bs. ${fmtVE(e.rate, e.dec)}): *Bs. ${fmtVE(amount * e.rate, 2)}*`);
    }
  } else {
    lines.push(`Monto en Bolívares: *Bs. ${fmtVE(amount, 2)}*`, '');
    const entries = [
      { key: 'bcvUsd', name: 'Dólar BCV', rate: rates.bcvUsd, dec: 4, res: `$ ${fmtVE(amount / rates.bcvUsd, 2)}` },
      { key: 'bcvEur', name: 'Tasa Euro BCV', rate: rates.bcvEur, dec: 4, res: `$ ${fmtVE(amount / rates.bcvEur, 2)}` },
      { key: 'usdt', name: 'Dólar USDT (Binance P2P)', rate: rates.usdt, dec: 2, res: `${fmtVE(amount / rates.usdt, 2)} USDT` }
    ];
    for (const e of entries) {
      if (highlightRateKey && highlightRateKey !== 'all' && e.key !== highlightRateKey) continue;
      lines.push(`• *${e.name}* (Bs. ${fmtVE(e.rate, e.dec)}): *${e.res}*`);
    }
  }

  if (selectedAccount) {
    lines.push('', formatAccountBlock(selectedAccount));
  }

  lines.push('', '_Por favor enviar comprobante de pago para confirmar su operación._');
  return lines.join('\n');
}

export async function copyToClipboard(text) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    await navigator.clipboard.writeText(text);
    return true;
  }
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  const ok = document.execCommand('copy');
  document.body.removeChild(ta);
  return ok;
}
