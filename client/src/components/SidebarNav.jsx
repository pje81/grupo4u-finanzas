import React from 'react';
import { IconCalc, IconList, IconBank, IconChart, IconSun, IconMoon, IconDownload } from './Icons.jsx';

const NAV_ITEMS = [
  { id: 'calculator', label: 'Calculadora', shortLabel: 'Calcular', Icon: IconCalc },
  { id: 'operations', label: 'Operaciones', shortLabel: 'Historial', Icon: IconList },
  { id: 'accounts', label: 'Cuentas y Pagos', shortLabel: 'Cuentas', Icon: IconBank },
  { id: 'charts', label: 'Histórico y Brecha', shortLabel: 'Gráficos', Icon: IconChart }
];

export function SidebarNav({
  activeTab,
  onSelectTab,
  todayOpsCount,
  accountsCount,
  theme,
  onToggleTheme,
  canInstallPwa,
  onInstallPwa
}) {
  return (
    <>
      <aside className="sidebar" aria-label="Navegación principal">
        <div>
          <div className="brand-lockup">
            <img src="/logos/logo-gold.jpg" alt="Logo Grupo4U" className="brand-logo-img" />
            <div>
              <div className="brand-title">Grupo4U</div>
              <div className="brand-sub">Tesorería y Finanzas</div>
            </div>
          </div>

          <nav className="nav-list">
            {NAV_ITEMS.map(({ id, label, Icon }) => {
              const badge =
                id === 'operations' && todayOpsCount > 0
                  ? todayOpsCount
                  : id === 'accounts' && accountsCount > 0
                  ? accountsCount
                  : null;
              return (
                <button
                  key={id}
                  id={`nav-desktop-${id}`}
                  type="button"
                  className={`nav-item ${activeTab === id ? 'active' : ''}`}
                  onClick={() => onSelectTab(id)}
                >
                  <Icon size={18} />
                  <span>{label}</span>
                  {badge !== null && <span className="nav-badge">{badge}</span>}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="sidebar-footer">
          {canInstallPwa && (
            <button type="button" className="btn btn-gold" onClick={onInstallPwa}>
              <IconDownload size={15} />
              <span>Instalar App (PWA)</span>
            </button>
          )}
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onToggleTheme}
            style={{ justifyContent: 'space-between' }}
          >
            <span>{theme === 'dark' ? 'Modo claro' : 'Modo oscuro'}</span>
            {theme === 'dark' ? <IconSun size={16} /> : <IconMoon size={16} />}
          </button>
        </div>
      </aside>

      <nav className="mobile-nav" aria-label="Navegación móvil">
        {NAV_ITEMS.map(({ id, shortLabel, Icon }) => (
          <button
            key={id}
            id={`nav-mobile-${id}`}
            type="button"
            className={`mobile-nav-btn ${activeTab === id ? 'active' : ''}`}
            onClick={() => onSelectTab(id)}
          >
            <Icon size={19} />
            <span>{shortLabel}</span>
          </button>
        ))}
      </nav>
    </>
  );
}
