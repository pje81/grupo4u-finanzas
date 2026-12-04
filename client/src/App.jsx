import React, { useState, useEffect, useCallback, useRef } from 'react';
import { SidebarNav } from './components/SidebarNav.jsx';
import { CalculatorView } from './components/CalculatorView.jsx';
import { OperationsView } from './components/OperationsView.jsx';
import { AccountsView } from './components/AccountsView.jsx';
import { ChartsView } from './components/ChartsView.jsx';
import { OperationModal } from './components/OperationModal.jsx';
import { IconRefresh, IconSun, IconMoon } from './components/Icons.jsx';

const VIEW_HEADERS = {
  calculator: {
    title: 'Calculadora Cambiaria',
    subtitle: 'Tasas en vivo directamente desde BCV Oficial y Binance P2P'
  },
  operations: {
    title: 'Operaciones del Día',
    subtitle: 'Control de cambios, referencias bancarias y exportación a Excel'
  },
  accounts: {
    title: 'Cuentas y Pago Móvil',
    subtitle: 'Directorio oficial de cuentas Grupo4U para envíos en 1 clic'
  },
  charts: {
    title: 'Histórico y Brecha Cambiaria',
    subtitle: 'Comportamiento 7 y 30 días de BCV USD, Euro BCV y USDT'
  }
};

export default function App() {
  const [activeTab, setActiveTab] = useState('calculator');
  const [theme, setTheme] = useState(() => localStorage.getItem('g4u-theme') || 'light');
  const [ratesData, setRatesData] = useState(null);
  const [loadingRates, setLoadingRates] = useState(false);
  const [accounts, setAccounts] = useState([]);
  const [operations, setOperations] = useState([]);
  const [opModalOpen, setOpModalOpen] = useState(false);
  const [opInitialData, setOpInitialData] = useState(null);
  const [toast, setToast] = useState('');
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const toastTimer = useRef(null);

  const notify = useCallback((msg) => {
    setToast(msg);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(''), 2600);
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('g4u-theme', theme);
  }, [theme]);

  useEffect(() => {
    const handler = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const fetchRates = useCallback(async (force = false, silent = false) => {
    setLoadingRates(true);
    try {
      const res = await fetch(`/api/rates${force ? '?force=true' : ''}`);
      if (!res.ok) throw new Error('Error consultando API de tasas');
      const json = await res.json();
      setRatesData(json);
      if (!silent) notify('Tasas actualizadas desde fuentes oficiales');
    } catch {
      if (!silent) notify('No se pudo refrescar en este momento');
    } finally {
      setLoadingRates(false);
    }
  }, [notify]);

  const fetchAccounts = useCallback(async () => {
    try {
      const res = await fetch('/api/accounts');
      if (res.ok) {
        const json = await res.json();
        setAccounts(json.accounts || []);
      }
    } catch {
      // ignore offline
    }
  }, []);

  const fetchOperations = useCallback(async () => {
    try {
      const res = await fetch('/api/operations');
      if (res.ok) {
        const json = await res.json();
        setOperations(json.operations || []);
      }
    } catch {
      // ignore offline
    }
  }, []);

  useEffect(() => {
    fetchRates(false, true);
    fetchAccounts();
    fetchOperations();
    const interval = setInterval(() => fetchRates(false, true), 2 * 60 * 1000);
    return () => clearInterval(interval);
  }, [fetchRates, fetchAccounts, fetchOperations]);

  async function handleInstallPwa() {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    if (choice.outcome === 'accepted') {
      notify('Grupo4U Finanzas instalada en tu dispositivo');
    }
    setDeferredPrompt(null);
  }

  async function handleSaveOperation(payload) {
    const res = await fetch('/api/operations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (!res.ok) {
      notify('Error al registrar la operación');
      return;
    }
    await fetchOperations();
    notify('Operación registrada en el historial');
  }

  async function handleToggleOperationStatus(op) {
    const nextStatus = op.status === 'confirmada' ? 'pendiente' : 'confirmada';
    const res = await fetch(`/api/operations/${op.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: nextStatus })
    });
    if (res.ok) {
      await fetchOperations();
      notify(`Operación marcada como ${nextStatus}`);
    }
  }

  async function handleDeleteOperation(id) {
    const res = await fetch(`/api/operations/${id}`, { method: 'DELETE' });
    if (res.ok) {
      await fetchOperations();
      notify('Operación eliminada');
    }
  }

  async function handleSaveAccount(editingId, payload) {
    const url = editingId ? `/api/accounts/${editingId}` : '/api/accounts';
    const method = editingId ? 'PUT' : 'POST';
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (res.ok) {
      await fetchAccounts();
      notify(editingId ? 'Cuenta actualizada' : 'Nueva cuenta guardada');
    }
  }

  async function handleDeleteAccount(id) {
    const res = await fetch(`/api/accounts/${id}`, { method: 'DELETE' });
    if (res.ok) {
      await fetchAccounts();
      notify('Cuenta eliminada');
    }
  }

  const todayIso = new Date().toISOString().slice(0, 10);
  const todayOpsCount = operations.filter((o) => o.date === todayIso).length;
  const header = VIEW_HEADERS[activeTab] || VIEW_HEADERS.calculator;

  const isLive = Boolean(ratesData?.bcv?.live || ratesData?.usdt?.live);
  const updatedTime = ratesData?.updatedAt
    ? new Date(ratesData.updatedAt).toLocaleTimeString('es-VE', { hour: '2-digit', minute: '2-digit' })
    : '--:--';

  return (
    <div className="app-shell">
      <SidebarNav
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        todayOpsCount={todayOpsCount}
        accountsCount={accounts.length}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        canInstallPwa={Boolean(deferredPrompt)}
        onInstallPwa={handleInstallPwa}
      />

      <div className="main-content">
        <header className="topbar">
          <div className="topbar-mobile-brand">
            <img src="/logos/logo-gold.jpg" alt="Logo Grupo4U" className="brand-logo-img" style={{ width: 36, height: 36 }} />
            <div>
              <div className="brand-title" style={{ fontSize: '15px' }}>Grupo4U Finanzas</div>
              <div className="brand-sub">{header.title}</div>
            </div>
          </div>

          <div className="topbar-desktop-title">
            <h1 className="page-heading">{header.title}</h1>
            <p className="page-subtitle">{header.subtitle}</p>
          </div>

          <div className="topbar-actions">
            <div className="status-pill" title={ratesData ? `BCV: ${ratesData.bcv.source} | USDT: ${ratesData.usdt.source}` : 'Consultando...'}>
              <span className={`status-dot ${isLive ? 'live' : 'warn'}`} />
              <span className="tabular">{isLive ? `En vivo · ${updatedTime}` : 'Consultando...'}</span>
            </div>

            <button
              id="btn-refresh-rates"
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => fetchRates(true, false)}
              disabled={loadingRates}
            >
              <IconRefresh size={14} spinning={loadingRates} />
              <span>Actualizar</span>
            </button>

            <button
              type="button"
              className="btn btn-secondary btn-icon"
              onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
              title={theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
              aria-label="Cambiar tema visual"
            >
              {theme === 'dark' ? <IconSun size={16} /> : <IconMoon size={16} />}
            </button>
          </div>
        </header>

        <main className="page-container">
          {activeTab === 'calculator' && (
            <CalculatorView
              ratesData={ratesData}
              accounts={accounts}
              onQuickRegister={(prefill) => {
                setOpInitialData(prefill);
                setOpModalOpen(true);
              }}
              onNotify={notify}
            />
          )}

          {activeTab === 'operations' && (
            <OperationsView
              operations={operations}
              onOpenNewModal={() => {
                setOpInitialData(null);
                setOpModalOpen(true);
              }}
              onToggleStatus={handleToggleOperationStatus}
              onDeleteOperation={handleDeleteOperation}
            />
          )}

          {activeTab === 'accounts' && (
            <AccountsView
              accounts={accounts}
              onSaveAccount={handleSaveAccount}
              onDeleteAccount={handleDeleteAccount}
              onNotify={notify}
            />
          )}

          {activeTab === 'charts' && <ChartsView />}
        </main>
      </div>

      <OperationModal
        open={opModalOpen}
        initialData={opInitialData}
        ratesData={ratesData}
        accounts={accounts}
        onClose={() => setOpModalOpen(false)}
        onSave={handleSaveOperation}
      />

      {toast && (
        <div className="toast" role="status" aria-live="polite">
          {toast}
        </div>
      )}
    </div>
  );
}
