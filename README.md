# Grupo4U Finanzas · App Web PWA

Aplicación web instalable (PWA) para el equipo de finanzas de **Grupo4U**, con backend en Node.js/Express para consultar en tiempo real las tasas oficiales del **Banco Central de Venezuela (BCV)** y el mercado **Binance P2P (USDT/VES)** sin bloqueos CORS.

## Funcionalidades incluidas

- **Calculadora Cambiaria en Tiempo Real:** Dólar BCV, Dólar a Tasa Euro BCV y Dólar USDT (Binance P2P con vista Compra / Promedio / Venta), modo bidireccional (`$ → Bs.` y `Bs. → $`), edición manual inline y copiado limpio para Pago Móvil.
- **Directorio de Cuentas Bancarias y Pago Móvil:** Gestión completa (agregar, editar, eliminar, cuenta principal) y envío de **Cotización + Datos Bancarios por WhatsApp en 1 clic**.
- **Historial de Operaciones del Día + Exportación a Excel:** Registro directo desde la calculadora, resumen KPI diario, control de estado (`Confirmada` / `Pendiente`) y descarga directa a Excel (`.csv` UTF-8 con BOM).
- **Gráficos Históricos y Brecha Cambiaria:** Evolución interactiva de 7 y 30 días de Dólar BCV, Euro BCV y USDT/P2P junto al gráfico de brecha porcentual diaria.
- **PWA Instalable:** Instalable en pantalla de inicio en Android, iOS y escritorio.

## Ejecutar en local

```bash
npm run install:all
npm run build
npm start
```

La aplicación quedará disponible en `http://localhost:4000`.

## Despliegue con Docker

```bash
docker compose up -d --build
```

## Despliegue en la nube (Railway / Render)

- **Railway:** Conectar el repositorio; detecta automáticamente `railway.json` y `Dockerfile`.
- **Render:** Crear un Web Service apuntando al `Dockerfile` (puerto `4000`).
