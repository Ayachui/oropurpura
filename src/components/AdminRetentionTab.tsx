import { useCallback, useEffect, useState } from 'react';
import type { InventoryData } from '../types/inventory';
import { readStoredAdminToken } from '../utils/adminAuth';
import {
  buildAdminFollowUpWhatsAppUrl,
  dispatchDueEmailReminders,
  fetchPassportAdminDashboard,
  runPassportAdminAction,
  type PassportAdminDashboard,
} from '../utils/passportClient';

interface AdminRetentionTabProps {
  inventory: InventoryData;
}

type RetentionSubTab = 'radar' | 'referidos' | 'resenas';

export function AdminRetentionTab({ inventory }: AdminRetentionTabProps) {
  const [subTab, setSubTab] = useState<RetentionSubTab>('radar');
  const [dashboard, setDashboard] = useState<PassportAdminDashboard | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busyId, setBusyId] = useState('');
  const [dispatching, setDispatching] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    const res = await fetchPassportAdminDashboard(readStoredAdminToken());
    if (res.ok && res.dashboard) {
      setDashboard(res.dashboard);
    } else {
      setError(res.error || 'No se pudo cargar QR & Retención');
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const availableLotsSummary = inventory.lots
    .filter((l) => l.active && l.blocks.some((b) => b.status === 'disponible'))
    .map((l) => l.lotId)
    .slice(0, 3)
    .join(', ');

  const handleAction = async (
    key: string,
    payload: Record<string, unknown>,
    successMsg: string,
  ) => {
    setBusyId(key);
    setNotice('');
    setError('');
    const res = await runPassportAdminAction(readStoredAdminToken(), payload);
    setBusyId('');
    if (!res.ok) {
      setError(res.error || 'No se pudo aplicar la acción');
      return;
    }
    setNotice(
      res.rewardEmailSent
        ? `${successMsg} (email de regalo enviado)`
        : successMsg,
    );
    await load();
  };

  const handleDispatchEmails = async () => {
    setDispatching(true);
    setNotice('');
    setError('');
    const res = await dispatchDueEmailReminders(readStoredAdminToken());
    setDispatching(false);
    if (!res.ok) {
      setError(res.error || 'Error al enviar recordatorios');
      return;
    }
    setNotice(
      `Recordatorios revisados: ${res.checked ?? 0} · enviados: ${res.sent ?? 0} · omitidos: ${res.skipped ?? 0}`,
    );
    await load();
  };

  const summary = dashboard?.summary;

  return (
    <div className="office-analytics-stack">
      <div className="admin-card">
        <div className="admin-card-head">
          <div>
            <span className="mono admin-step-tag">PASAPORTE VIVO · CRM</span>
            <h2 className="office-panel-title">QR, Retención, Notas de Cata y Referidos</h2>
          </div>
          <div className="admin-head-actions">
            <button
              type="button"
              className="btn btn-secondary"
              disabled={dispatching || loading}
              onClick={() => void handleDispatchEmails()}
            >
              {dispatching
                ? 'Enviando...'
                : `✉️ Enviar emails pendientes${summary ? ` (${summary.emailRemindersPending})` : ''}`}
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              disabled={loading}
              onClick={() => void load()}
            >
              ↻ Actualizar
            </button>
          </div>
        </div>

        {notice && <p className="passport-success">{notice}</p>}
        {error && <p className="passport-error">{error}</p>}

        <div className="office-kpi-grid" style={{ marginTop: '14px' }}>
          <article className="office-kpi-card office-kpi-purple">
            <span className="mono office-kpi-label">BLOQUES ACTIVADOS</span>
            <strong className="office-kpi-value mono">{summary?.totalClaims ?? 0}</strong>
            <span className="mono office-kpi-sub">{summary?.activeClaims ?? 0} activos</span>
          </article>
          <article className="office-kpi-card office-kpi-gold">
            <span className="mono office-kpi-label">RADAR DE REPOSICIÓN</span>
            <strong className="office-kpi-value mono">{summary?.dueForReorder ?? 0}</strong>
            <span className="mono office-kpi-sub">
              {summary?.emailRemindersPending ?? 0} con email listo
            </span>
          </article>
          <article className="office-kpi-card office-kpi-emerald">
            <span className="mono office-kpi-label">NOTAS DE CATA</span>
            <strong className="office-kpi-value mono">
              {summary && summary.publishedReviews > 0 ? `★ ${summary.avgRating.toFixed(1)}` : '-'}
            </strong>
            <span className="mono office-kpi-sub">
              {summary?.publishedReviews ?? 0} publicadas / {summary?.totalReviews ?? 0} total
            </span>
          </article>
          <article className="office-kpi-card office-kpi-neutral">
            <span className="mono office-kpi-label">REFERIDOS (+30 G)</span>
            <strong className="office-kpi-value mono">{summary?.totalReferralOrders ?? 0}</strong>
            <span className="mono office-kpi-sub">
              {summary?.totalReferralsVisits ?? 0} visitas · {summary?.totalRewardsPending ?? 0} premios por entregar
            </span>
          </article>
        </div>

        <div className="passport-subtabs" role="tablist">
          <button
            type="button"
            className={`passport-pace-pill mono ${subTab === 'radar' ? 'is-active' : ''}`}
            onClick={() => setSubTab('radar')}
          >
            Radar reposición ({dashboard?.claims.length ?? 0})
          </button>
          <button
            type="button"
            className={`passport-pace-pill mono ${subTab === 'referidos' ? 'is-active' : ''}`}
            onClick={() => setSubTab('referidos')}
          >
            Referidos +30 g ({summary?.totalRewardsPending ?? 0} pend.)
          </button>
          <button
            type="button"
            className={`passport-pace-pill mono ${subTab === 'resenas' ? 'is-active' : ''}`}
            onClick={() => setSubTab('resenas')}
          >
            Muro de cata ({dashboard?.reviews.length ?? 0})
          </button>
        </div>

        {loading ? (
          <p className="passport-muted" style={{ marginTop: '14px' }}>
            Cargando datos de Pasaporte Vivo...
          </p>
        ) : subTab === 'radar' ? (
          <div className="passport-admin-list">
            {(dashboard?.claims || []).length === 0 ? (
              <p className="passport-muted">Aún no hay bloques activados por QR.</p>
            ) : (
              dashboard!.claims.map((claim) => {
                const waUrl = buildAdminFollowUpWhatsAppUrl({ claim, availableLotsSummary });
                const dueDate = new Date(claim.reorderDueAt).toLocaleDateString('es-EC', {
                  day: 'numeric',
                  month: 'short',
                });
                return (
                  <article
                    key={claim.id}
                    className={`passport-admin-row ${claim.isDueForReorder ? 'is-due' : ''}`}
                  >
                    <div className="passport-admin-main">
                      <div className="passport-admin-title">
                        <strong>{claim.buyerName}</strong>
                        <span className="mono passport-tag-chip">
                          {claim.lotId}
                          {claim.blockId ? ` · ${claim.blockId}` : ''}
                        </span>
                        {claim.isDueForReorder && (
                          <span className="passport-due-badge mono">LISTO PARA REPONER</span>
                        )}
                        <span className="mono passport-status-text">{claim.reorderStatus}</span>
                      </div>
                      <div className="mono passport-admin-meta">
                        Tazas: {claim.cupsLogged}/{claim.estimatedCups} · Ritmo: {claim.pace} · Meta: {dueDate}
                        {claim.city ? ` · ${claim.city}` : ''}
                        {claim.email ? ` · ${claim.email}` : ''}
                        {claim.whatsapp ? ` · +${claim.whatsapp}` : ''}
                      </div>
                    </div>

                    <div className="passport-admin-actions">
                      {waUrl && (
                        <a
                          href={waUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn btn-primary"
                          onClick={() =>
                            void handleAction(
                              `wa-${claim.id}`,
                              { action: 'mark_whatsapp_followup', claimId: claim.id },
                              `Seguimiento WA marcado para ${claim.buyerName}`,
                            )
                          }
                        >
                          WA personal
                        </a>
                      )}
                      {claim.reorderStatus !== 'reordered' && (
                        <button
                          type="button"
                          className="btn btn-secondary"
                          disabled={busyId === `reord-${claim.id}`}
                          onClick={() =>
                            void handleAction(
                              `reord-${claim.id}`,
                              { action: 'mark_reordered', claimId: claim.id },
                              `${claim.buyerName} marcado como reordenado`,
                            )
                          }
                        >
                          ✓ Reordenó
                        </button>
                      )}
                      {claim.reorderStatus === 'active' && (
                        <button
                          type="button"
                          className="btn btn-secondary"
                          disabled={busyId === `dis-${claim.id}`}
                          onClick={() =>
                            void handleAction(
                              `dis-${claim.id}`,
                              { action: 'dismiss_reorder', claimId: claim.id },
                              `Aviso omitido para ${claim.buyerName}`,
                            )
                          }
                        >
                          Omitir
                        </button>
                      )}
                    </div>
                  </article>
                );
              })
            )}
          </div>
        ) : subTab === 'referidos' ? (
          <div className="passport-admin-list">
            {(dashboard?.claims || []).length === 0 ? (
              <p className="passport-muted">Sin códigos de referido activos todavía.</p>
            ) : (
              dashboard!.claims.map((claim) => (
                <article key={claim.id} className="passport-admin-row">
                  <div className="passport-admin-main">
                    <div className="passport-admin-title">
                      <span className="passport-code-pill mono">{claim.referralCode}</span>
                      <strong>{claim.buyerName}</strong>
                      {claim.availableReferralRewards > 0 && (
                        <span className="passport-verified-pill mono">
                          +{claim.availableReferralRewards * 30} g pend.
                        </span>
                      )}
                    </div>
                    <div className="mono passport-admin-meta">
                      Visitas: {claim.referralVisits} · Pedidos confirmados: {claim.referralOrdersConfirmed} · Regalos entregados: {claim.referralRewardsClaimed}
                      {claim.referredByCode ? ` · Vino de: ${claim.referredByCode}` : ''}
                    </div>
                  </div>
                  <div className="passport-admin-actions">
                    <button
                      type="button"
                      className="btn btn-primary"
                      disabled={busyId === `conf-${claim.id}`}
                      onClick={() =>
                        void handleAction(
                          `conf-${claim.id}`,
                          { action: 'confirm_referral_order', claimId: claim.id },
                          `Pedido referido confirmado (+30 g para ${claim.buyerName})`,
                        )
                      }
                    >
                      +1 Pedido referido
                    </button>
                    {claim.availableReferralRewards > 0 && (
                      <button
                        type="button"
                        className="btn btn-secondary"
                        disabled={busyId === `red-${claim.id}`}
                        onClick={() =>
                          void handleAction(
                            `red-${claim.id}`,
                            { action: 'redeem_referral_reward', claimId: claim.id },
                            `Regalo +30 g marcado como entregado a ${claim.buyerName}`,
                          )
                        }
                      >
                        ✓ Regalo entregado
                      </button>
                    )}
                  </div>
                </article>
              ))
            )}
          </div>
        ) : (
          <div className="passport-admin-list">
            {(dashboard?.reviews || []).length === 0 ? (
              <p className="passport-muted">Aún no hay notas de cata enviadas.</p>
            ) : (
              dashboard!.reviews.map((rev) => (
                <article key={rev.id} className="passport-admin-row">
                  <div className="passport-admin-main">
                    <div className="passport-admin-title">
                      <strong>{rev.authorName}</strong>
                      <span className="mono passport-tag-chip">{rev.lotId}</span>
                      <span className="passport-review-stars">{'★'.repeat(rev.rating)}</span>
                      {rev.verifiedPurchase && (
                        <span className="passport-verified-pill mono">✓ Verificado</span>
                      )}
                      {rev.status === 'hidden' && (
                        <span className="passport-due-badge mono">OCULTO</span>
                      )}
                    </div>
                    <p className="passport-review-comment" style={{ margin: '6px 0' }}>
                      {rev.comment}
                    </p>
                    <div className="mono passport-admin-meta">
                      {rev.city || 'Sin ciudad'} · {rev.tastingTags.join(', ') || 'Sin tags'}
                    </div>
                  </div>
                  <div className="passport-admin-actions">
                    <button
                      type="button"
                      className="btn btn-secondary"
                      disabled={busyId === `feat-${rev.id}`}
                      onClick={() =>
                        void handleAction(
                          `feat-${rev.id}`,
                          {
                            action: 'toggle_review_featured',
                            reviewId: rev.id,
                            featured: !rev.featured,
                          },
                          rev.featured ? 'Quitado de destacados' : 'Nota destacada',
                        )
                      }
                    >
                      {rev.featured ? '★ Destacada' : '☆ Destacar'}
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      disabled={busyId === `vis-${rev.id}`}
                      onClick={() =>
                        void handleAction(
                          `vis-${rev.id}`,
                          {
                            action: 'toggle_review_status',
                            reviewId: rev.id,
                            status: rev.status === 'published' ? 'hidden' : 'published',
                          },
                          rev.status === 'published' ? 'Nota oculta' : 'Nota publicada',
                        )
                      }
                    >
                      {rev.status === 'published' ? 'Ocultar' : 'Publicar'}
                    </button>
                  </div>
                </article>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
