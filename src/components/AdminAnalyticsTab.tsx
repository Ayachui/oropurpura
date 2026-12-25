import { useState } from 'react';
import type { InventoryConfig } from '../types/inventory';
import {
  formatKg,
  formatUsd,
  type BusinessSummary,
} from '../utils/adminAnalytics';
import { resolveLotCategory } from '../utils/lotCategories';

export type AdminTabId =
  | 'resumen'
  | 'stock'
  | 'marketing'
  | 'comunidad'
  | 'produccion'
  | 'lab'
  | 'ajustes';

interface AdminAnalyticsTabProps {
  summary: BusinessSummary;
  config: InventoryConfig;
  onUpdateLotCost: (lotId: string, costUsd: number | undefined, costNotes?: string) => void;
  onNavigateTab: (tab: AdminTabId) => void;
  onOpenDailyStatuses: () => void;
}

export function AdminAnalyticsTab({
  summary,
  config,
  onUpdateLotCost,
  onNavigateTab,
  onOpenDailyStatuses,
}: AdminAnalyticsTabProps) {
  const [costDrafts, setCostDrafts] = useState<Record<string, string>>({});
  const [savedLotId, setSavedLotId] = useState<string>('');

  const getDraftValue = (lotId: string, currentCost: number | null): string => {
    if (lotId in costDrafts) return costDrafts[lotId];
    return currentCost !== null ? String(currentCost) : '';
  };

  const handleCommitCost = (lotId: string, currentCost: number | null) => {
    const raw = getDraftValue(lotId, currentCost).trim();
    if (!raw) {
      onUpdateLotCost(lotId, undefined);
    } else {
      const parsed = Number.parseFloat(raw.replace(',', '.'));
      if (!Number.isFinite(parsed) || parsed < 0) return;
      onUpdateLotCost(lotId, Math.round(parsed * 100) / 100);
    }
    setCostDrafts((prev) => {
      const next = { ...prev };
      delete next[lotId];
      return next;
    });
    setSavedLotId(lotId);
    window.setTimeout(() => {
      setSavedLotId((prev) => (prev === lotId ? '' : prev));
    }, 2200);
  };

  const soldSharePct =
    summary.totalPotentialRevenueUsd > 0
      ? Math.round((summary.soldRevenueUsd / summary.totalPotentialRevenueUsd) * 100)
      : 0;
  const stockSharePct = Math.max(0, 100 - soldSharePct);
  const costBarPct =
    summary.totalPotentialRevenueUsd > 0
      ? Math.min(100, Math.round((summary.totalRecordedCostUsd / summary.totalPotentialRevenueUsd) * 100))
      : 0;

  return (
    <div className="office-analytics-stack">
      {/* Quick Office Action Strip */}
      <div className="office-quick-actions">
        <button
          type="button"
          className="btn-daily-status mono"
          onClick={onOpenDailyStatuses}
        >
          ✨ Generar 3 estados diarios WA
        </button>
        <button
          type="button"
          className="office-quick-btn mono"
          onClick={() => onNavigateTab('lab')}
        >
          🧪 Лаборатория рецептов (Lab) →
        </button>
        <button
          type="button"
          className="office-quick-btn mono"
          onClick={() => onNavigateTab('stock')}
        >
          📦 Ir a Stock y Ventas ({summary.availableBlocks} disp.) →
        </button>
        <button
          type="button"
          className="office-quick-btn mono"
          onClick={() => onNavigateTab('produccion')}
        >
          🏭 Registrar nueva producción →
        </button>
      </div>

      {/* KPI Cards */}
      <div className="office-kpi-grid">
        <article className="office-kpi-card office-kpi-emerald">
          <span className="mono office-kpi-label">INGRESOS REALIZADOS (VENDIDOS)</span>
          <strong className="office-kpi-value mono">{formatUsd(summary.soldRevenueUsd)}</strong>
          <span className="mono office-kpi-sub">
            {summary.soldBlocks} {summary.soldBlocks === 1 ? 'bloque' : 'bloques'} ·{' '}
            {formatKg(summary.soldGrams)} ({summary.sellThroughWeightPct}% rotación)
          </span>
        </article>

        <article className="office-kpi-card office-kpi-purple">
          <span className="mono office-kpi-label">VALOR EN STOCK DISPONIBLE</span>
          <strong className="office-kpi-value mono">
            {formatUsd(summary.availableStockValueUsd)}
          </strong>
          <span className="mono office-kpi-sub">
            {summary.availableBlocks} {summary.availableBlocks === 1 ? 'bloque' : 'bloques'} ·{' '}
            {formatKg(summary.availableGrams)} listos para venta
          </span>
        </article>

        <article className="office-kpi-card office-kpi-neutral">
          <span className="mono office-kpi-label">COSTO DE PRODUCCIÓN REGISTRADO</span>
          <strong className="office-kpi-value mono">
            {summary.lotsWithCost > 0 ? formatUsd(summary.totalRecordedCostUsd) : 'Sin datos'}
          </strong>
          <span className="mono office-kpi-sub">
            {summary.lotsWithCost}/{summary.totalLots} lotes con costo · Potencial total{' '}
            {formatUsd(summary.totalPotentialRevenueUsd)}
          </span>
        </article>

        <article className="office-kpi-card office-kpi-gold">
          <span className="mono office-kpi-label">MARGEN BRUTO PROYECTADO</span>
          <strong className="office-kpi-value mono">
            {summary.costedProjectedMarginPct !== null
              ? `${summary.costedProjectedMarginPct}%`
              : '-'}
          </strong>
          <span className="mono office-kpi-sub">
            {summary.costedProjectedProfitUsd !== null
              ? `Ganancia est.: ${formatUsd(summary.costedProjectedProfitUsd)} · Caja neta: ${formatUsd(summary.costedRealizedNetUsd ?? 0)}`
              : 'Ingresa el costo de tus lotes abajo para calcular margen'}
          </span>
        </article>
      </div>

      {/* Visual Financial Bar & Insights Split */}
      <div className="office-mid-grid">
        {/* Visual Revenue vs Stock vs Cost Bar */}
        <section className="admin-card office-panel">
          <div className="office-panel-head">
            <span className="mono admin-step-tag">PULSO DEL NEGOCIO</span>
            <h2 className="office-panel-title">Ventas, Stock y Recuperación de Costos</h2>
          </div>

          <div className="office-chart-block">
            <div className="office-chart-row-head mono">
              <span>Distribución del valor total ({formatUsd(summary.totalPotentialRevenueUsd)})</span>
              <span>
                {soldSharePct}% vendido · {stockSharePct}% en stock
              </span>
            </div>
            <div className="office-bar-track" aria-label="Proporción de ventas y stock">
              <div
                className="office-bar-seg office-bar-sold"
                style={{ width: `${soldSharePct}%` }}
                title={`Vendido: ${formatUsd(summary.soldRevenueUsd)}`}
              />
              <div
                className="office-bar-seg office-bar-stock"
                style={{ width: `${stockSharePct}%` }}
                title={`Stock disponible: ${formatUsd(summary.availableStockValueUsd)}`}
              />
            </div>
            <div className="office-bar-legend mono">
              <span>
                <i className="office-dot office-dot-sold" /> Vendidos:{' '}
                <strong>{formatUsd(summary.soldRevenueUsd)}</strong>
              </span>
              <span>
                <i className="office-dot office-dot-stock" /> En stock:{' '}
                <strong>{formatUsd(summary.availableStockValueUsd)}</strong>
              </span>
            </div>
          </div>

          <div className="office-chart-block" style={{ marginTop: '18px' }}>
            <div className="office-chart-row-head mono">
              <span>Costo de producción registrado vs. Valor total</span>
              <span>
                {summary.lotsWithCost > 0
                  ? `${formatUsd(summary.totalRecordedCostUsd)} (${costBarPct}% del potencial)`
                  : 'Pendiente de ingresar'}
              </span>
            </div>
            <div className="office-bar-track office-bar-track-sm">
              <div
                className="office-bar-seg office-bar-cost"
                style={{ width: `${costBarPct}%` }}
              />
            </div>
            <div className="office-bar-legend mono">
              <span>
                Ticket promedio:{' '}
                <strong>
                  {summary.avgSoldBlockUsd !== null ? formatUsd(summary.avgSoldBlockUsd) : '-'}
                </strong>
              </span>
              <span>
                Peso medio vendido:{' '}
                <strong>
                  {summary.avgSoldBlockGrams !== null ? `${summary.avgSoldBlockGrams} g` : '-'}
                </strong>
              </span>
            </div>
          </div>
        </section>

        {/* Actionable Daily Insights */}
        <section className="admin-card office-panel">
          <div className="office-panel-head">
            <span className="mono admin-step-tag">LECTURA RÁPIDA DEL DÍA</span>
            <h2 className="office-panel-title">Estado operativo y alertas</h2>
          </div>

          <div className="office-insights-list">
            {summary.insights.length === 0 ? (
              <p className="mono" style={{ fontSize: '0.8rem', color: 'var(--ink-muted)' }}>
                Agrega lotes y costos para ver el análisis automático de tu operación.
              </p>
            ) : (
              summary.insights.map((ins) => (
                <div
                  key={ins.id}
                  className={`office-insight-item office-insight-${ins.tone}`}
                >
                  <div className="office-insight-copy">
                    <strong className="office-insight-title">{ins.title}</strong>
                    <p className="office-insight-detail">{ins.detail}</p>
                  </div>
                  {ins.actionTab && (
                    <button
                      type="button"
                      className="office-insight-btn mono"
                      onClick={() => onNavigateTab(ins.actionTab!)}
                    >
                      Abrir →
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </section>
      </div>

      {/* Per-Lot Financial & Cost Table */}
      <section className="admin-card">
        <div className="admin-card-head">
          <div>
            <span className="mono admin-step-tag">RENTABILIDAD Y COSTOS POR LOTE</span>
            <h2 className="admin-card-title">Control de costos y margen por partida</h2>
          </div>
          <span className="mono office-table-hint">
            Edita el costo total de cualquier lote directamente aquí y pulsa Guardar (o Enter)
          </span>
        </div>

        <div className="office-pnl-list">
          {summary.lots.map((item) => {
            const cat = resolveLotCategory(item.lot, config);
            const draftVal = getDraftValue(item.lot.lotId, item.costUsd);
            const isDirty = item.lot.lotId in costDrafts;
            const justSaved = savedLotId === item.lot.lotId;

            return (
              <article key={item.lot.lotId} className="office-pnl-card">
                <div className="office-pnl-top">
                  <div className="office-pnl-title-group">
                    <span className="lot-id-badge">{item.lot.lotId}</span>
                    <span
                      className="admin-category-pill mono"
                      style={{
                        background: cat.gradient,
                        color: cat.textOnGradient,
                      }}
                    >
                      {cat.stars} ${item.pricePerKgUsd}/kg
                    </span>
                    <strong className="office-pnl-title">{item.lot.title.es}</strong>
                  </div>
                  <div className="office-pnl-sellthrough mono">
                    <span>
                      Vendido: <strong>{item.sellThroughWeightPct}%</strong> ({item.soldBlocks}/
                      {item.totalBlocks} bloques · {formatKg(item.totalGrams)})
                    </span>
                    <div className="office-mini-track">
                      <div
                        className="office-mini-fill"
                        style={{ width: `${item.sellThroughWeightPct}%`, background: cat.gradient }}
                      />
                    </div>
                  </div>
                </div>

                <div className="office-pnl-metrics">
                  <div className="office-pnl-cost-editor">
                    <label
                      htmlFor={`pnl-cost-${item.lot.lotId}`}
                      className="mono office-pnl-metric-k"
                    >
                      COSTO DEL LOTE ($ USD)
                    </label>
                    <div className="office-cost-input-row">
                      <input
                        id={`pnl-cost-${item.lot.lotId}`}
                        type="number"
                        inputMode="decimal"
                        step="0.01"
                        min="0"
                        className="admin-input office-cost-input mono"
                        placeholder="Ej. 115.00"
                        value={draftVal}
                        onChange={(e) =>
                          setCostDrafts((prev) => ({
                            ...prev,
                            [item.lot.lotId]: e.target.value,
                          }))
                        }
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleCommitCost(item.lot.lotId, item.costUsd);
                          }
                        }}
                      />
                      <button
                        type="button"
                        className={`office-cost-save mono ${isDirty ? 'is-dirty' : ''}`}
                        onClick={() => handleCommitCost(item.lot.lotId, item.costUsd)}
                      >
                        {justSaved ? '✓ Listo' : 'Guardar'}
                      </button>
                    </div>
                    {item.costPerKgUsd !== null && (
                      <span className="mono office-cost-per-kg">
                        Costo real: {formatUsd(item.costPerKgUsd)}/kg
                      </span>
                    )}
                  </div>

                  <div className="office-pnl-stat">
                    <span className="mono office-pnl-metric-k">VENDIDO</span>
                    <strong className="mono office-pnl-num is-emerald">
                      {formatUsd(item.soldRevenueUsd)}
                    </strong>
                    <span className="mono office-pnl-sub">{formatKg(item.soldGrams)}</span>
                  </div>

                  <div className="office-pnl-stat">
                    <span className="mono office-pnl-metric-k">EN STOCK</span>
                    <strong className="mono office-pnl-num">
                      {formatUsd(item.availableStockValueUsd)}
                    </strong>
                    <span className="mono office-pnl-sub">{formatKg(item.availableGrams)}</span>
                  </div>

                  <div className="office-pnl-stat">
                    <span className="mono office-pnl-metric-k">GANANCIA PROY.</span>
                    <strong
                      className={`mono office-pnl-num ${
                        item.projectedProfitUsd === null
                          ? ''
                          : item.projectedProfitUsd >= 0
                            ? 'is-purple'
                            : 'is-danger'
                      }`}
                    >
                      {item.projectedProfitUsd !== null
                        ? formatUsd(item.projectedProfitUsd)
                        : '-'}
                    </strong>
                    <span className="mono office-pnl-sub">
                      {item.projectedMarginPct !== null
                        ? `Margen ${item.projectedMarginPct}%`
                        : 'Sin costo aún'}
                    </span>
                  </div>

                  <div className="office-pnl-stat">
                    <span className="mono office-pnl-metric-k">RECUPERACIÓN</span>
                    {item.hasCost ? (
                      item.costCovered ? (
                        <>
                          <span className="office-breakeven-pill is-covered mono">
                            ✓ Costo cubierto
                          </span>
                          <span className="mono office-pnl-sub">
                            Neto hoy: {formatUsd(item.realizedNetUsd ?? 0)}
                          </span>
                        </>
                      ) : (
                        <>
                          <span className="office-breakeven-pill is-pending mono">
                            Faltan {formatUsd(item.breakEvenRemainingUsd ?? 0)}
                          </span>
                          <span className="mono office-pnl-sub">para cubrir inversión</span>
                        </>
                      )
                    ) : (
                      <span className="mono office-pnl-sub">Ingresa costo</span>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
