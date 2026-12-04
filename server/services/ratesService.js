import https from 'node:https';

const bcvHttpsAgent = new https.Agent({ rejectUnauthorized: false });

const FALLBACK_RATES = {
  bcvUsd: 935.4819,
  bcvEur: 1012.0698,
  bcvDateLabel: 'Viernes, 04 Diciembre 2026',
  bcvDateIso: '2026-12-04',
  usdtBuy: 1081.43,
  usdtSell: 1086.0,
  usdtAvg: 1083.71
};

let cache = {
  data: null,
  expiresAt: 0
};

function parseSpanishFloat(raw) {
  if (!raw) return NaN;
  const cleaned = String(raw).trim().replace(/\./g, '').replace(',', '.');
  return Number.parseFloat(cleaned);
}

function fetchHttpsText(url, { agent, timeoutMs = 8000 } = {}) {
  return new Promise((resolve, reject) => {
    const req = https.get(
      url,
      {
        agent,
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; Grupo4U-Finanzas/1.0)',
          Accept: 'text/html,application/json;q=0.9,*/*;q=0.8'
        }
      },
      (res) => {
        if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
          res.resume();
          const nextUrl = res.headers.location.startsWith('http')
            ? res.headers.location
            : new URL(res.headers.location, url).toString();
          resolve(fetchHttpsText(nextUrl, { agent, timeoutMs }));
          return;
        }
        if (res.statusCode !== 200) {
          res.resume();
          reject(new Error(`HTTP ${res.statusCode} desde ${url}`));
          return;
        }
        let body = '';
        res.setEncoding('utf8');
        res.on('data', (chunk) => {
          body += chunk;
        });
        res.on('end', () => resolve(body));
      }
    );

    req.setTimeout(timeoutMs, () => {
      req.destroy(new Error(`Timeout consultando ${url}`));
    });
    req.on('error', reject);
  });
}

async function fetchBcvDirect() {
  const html = await fetchHttpsText('https://www.bcv.org.ve/', {
    agent: bcvHttpsAgent,
    timeoutMs: 8500
  });

  const dolarMatch = html.match(/id="dolar"[\s\S]*?<strong[^>]*>\s*([0-9.,]+)\s*<\/strong>/i);
  const euroMatch = html.match(/id="euro"[\s\S]*?<strong[^>]*>\s*([0-9.,]+)\s*<\/strong>/i);
  const dateMatch = html.match(/date-display-single[^>]*content="([^"]+)"[^>]*>([^<]+)</i)
    || html.match(/content="([^"]+)"[^>]*class="date-display-single"[^>]*>([^<]+)</i);

  const bcvUsd = dolarMatch ? parseSpanishFloat(dolarMatch[1]) : NaN;
  const bcvEur = euroMatch ? parseSpanishFloat(euroMatch[1]) : NaN;

  if (!Number.isFinite(bcvUsd) || bcvUsd <= 0 || !Number.isFinite(bcvEur) || bcvEur <= 0) {
    throw new Error('No se pudieron extraer las tasas USD/EUR del HTML de bcv.org.ve');
  }

  return {
    bcvUsd,
    bcvEur,
    bcvDateIso: dateMatch ? dateMatch[1].slice(0, 10) : new Date().toISOString().slice(0, 10),
    bcvDateLabel: dateMatch ? dateMatch[2].replace(/\s+/g, ' ').trim() : 'Fecha valor vigente',
    source: 'bcv.org.ve (Oficial directo)',
    live: true
  };
}

async function fetchBcvFromDolarApi() {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 7000);
  try {
    const [usdRes, eurRes] = await Promise.all([
      fetch('https://ve.dolarapi.com/v1/dolares/oficial', { signal: controller.signal }),
      fetch('https://ve.dolarapi.com/v1/euros/oficial', { signal: controller.signal })
    ]);
    if (!usdRes.ok || !eurRes.ok) throw new Error('Error consultando DolarAPI oficial');
    const [usd, eur] = await Promise.all([usdRes.json(), eurRes.json()]);
    const bcvUsd = Number(usd.promedio || usd.venta || usd.compra);
    const bcvEur = Number(eur.promedio || eur.venta || eur.compra);
    if (!Number.isFinite(bcvUsd) || !Number.isFinite(bcvEur)) {
      throw new Error('Respuesta inválida de DolarAPI');
    }
    const iso = (usd.fechaActualizacion || new Date().toISOString()).slice(0, 10);
    return {
      bcvUsd,
      bcvEur,
      bcvDateIso: iso,
      bcvDateLabel: `Fecha valor ${iso}`,
      source: 've.dolarapi.com (BCV Oficial)',
      live: true
    };
  } finally {
    clearTimeout(timer);
  }
}

async function fetchBinanceP2PTrade(tradeType) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 7500);
  try {
    const res = await fetch('https://p2p.binance.com/bapi/c2c/v2/friendly/c2c/adv/search', {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'
      },
      body: JSON.stringify({
        fiat: 'VES',
        page: 1,
        rows: 8,
        tradeType,
        asset: 'USDT',
        countries: [],
        proMerchantAds: false,
        shieldMerchantAds: false,
        publisherType: 'merchant',
        payTypes: []
      })
    });
    if (!res.ok) throw new Error(`Binance P2P HTTP ${res.status}`);
    const json = await res.json();
    const prices = (json.data || [])
      .map((item) => Number.parseFloat(item?.adv?.price))
      .filter((p) => Number.isFinite(p) && p > 0);
    if (!prices.length) throw new Error('Sin anuncios disponibles en Binance P2P');
    const avg = prices.reduce((acc, p) => acc + p, 0) / prices.length;
    return {
      avg: Number(avg.toFixed(2)),
      min: Number(Math.min(...prices).toFixed(2)),
      max: Number(Math.max(...prices).toFixed(2)),
      count: prices.length
    };
  } finally {
    clearTimeout(timer);
  }
}

async function fetchUsdtLive() {
  try {
    const [buyData, sellData] = await Promise.all([
      fetchBinanceP2PTrade('BUY'),
      fetchBinanceP2PTrade('SELL')
    ]);
    const avg = Number(((buyData.avg + sellData.avg) / 2).toFixed(2));
    return {
      usdtBuy: buyData.avg,
      usdtSell: sellData.avg,
      usdtAvg: avg,
      buyRange: [buyData.min, buyData.max],
      sellRange: [sellData.min, sellData.max],
      merchantsSampled: buyData.count + sellData.count,
      source: 'p2p.binance.com (API Oficial P2P)',
      live: true
    };
  } catch {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6500);
    try {
      const res = await fetch('https://ve.dolarapi.com/v1/dolares/paralelo', {
        signal: controller.signal
      });
      if (!res.ok) throw new Error('Error consultando paralelo DolarAPI');
      const data = await res.json();
      const val = Number(data.promedio || data.venta || data.compra);
      if (!Number.isFinite(val) || val <= 0) throw new Error('Valor inválido paralelo');
      return {
        usdtBuy: Number(val.toFixed(2)),
        usdtSell: Number(val.toFixed(2)),
        usdtAvg: Number(val.toFixed(2)),
        buyRange: null,
        sellRange: null,
        merchantsSampled: 0,
        source: 've.dolarapi.com (Ref. P2P)',
        live: true
      };
    } finally {
      clearTimeout(timer);
    }
  }
}

export async function getLiveRates({ force = false } = {}) {
  const now = Date.now();
  if (!force && cache.data && now < cache.expiresAt) {
    return { ...cache.data, cached: true };
  }

  let bcvResult;
  try {
    bcvResult = await fetchBcvDirect();
  } catch {
    try {
      bcvResult = await fetchBcvFromDolarApi();
    } catch {
      bcvResult = {
        bcvUsd: FALLBACK_RATES.bcvUsd,
        bcvEur: FALLBACK_RATES.bcvEur,
        bcvDateIso: FALLBACK_RATES.bcvDateIso,
        bcvDateLabel: FALLBACK_RATES.bcvDateLabel,
        source: 'Respaldo verificado BCV',
        live: false
      };
    }
  }

  let usdtResult;
  try {
    usdtResult = await fetchUsdtLive();
  } catch {
    usdtResult = {
      usdtBuy: FALLBACK_RATES.usdtBuy,
      usdtSell: FALLBACK_RATES.usdtSell,
      usdtAvg: FALLBACK_RATES.usdtAvg,
      buyRange: null,
      sellRange: null,
      merchantsSampled: 0,
      source: 'Respaldo verificado Binance P2P',
      live: false
    };
  }

  const brechaEurVsBcv = Number((((bcvResult.bcvEur - bcvResult.bcvUsd) / bcvResult.bcvUsd) * 100).toFixed(2));
  const brechaUsdtVsBcv = Number((((usdtResult.usdtAvg - bcvResult.bcvUsd) / bcvResult.bcvUsd) * 100).toFixed(2));

  const payload = {
    updatedAt: new Date().toISOString(),
    cached: false,
    bcv: {
      usd: bcvResult.bcvUsd,
      eur: bcvResult.bcvEur,
      dateIso: bcvResult.bcvDateIso,
      dateLabel: bcvResult.bcvDateLabel,
      source: bcvResult.source,
      live: bcvResult.live,
      url: 'https://www.bcv.org.ve/'
    },
    usdt: {
      buy: usdtResult.usdtBuy,
      sell: usdtResult.usdtSell,
      average: usdtResult.usdtAvg,
      buyRange: usdtResult.buyRange,
      sellRange: usdtResult.sellRange,
      merchantsSampled: usdtResult.merchantsSampled,
      source: usdtResult.source,
      live: usdtResult.live,
      url: 'https://p2p.binance.com/es-LA/trade/all-payments/USDT?fiat=VES'
    },
    spreads: {
      eurVsBcvPct: brechaEurVsBcv,
      usdtVsBcvPct: brechaUsdtVsBcv
    }
  };

  cache = {
    data: payload,
    expiresAt: now + 60 * 1000
  };

  return payload;
}
