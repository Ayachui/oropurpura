import { useEffect, useMemo, useState } from 'react';
import type { InventoryBlock, InventoryLot, Lang } from '../types/inventory';
import {
  buildReferralInviteWhatsAppUrl,
  buildReferralShareUrl,
  buildReorderWhatsAppMessage,
  createOroPassportClaim,
  downloadReorderCalendarIcs,
  fetchLotPassport,
  getStoredPassport,
  pickAlternativeInStockBlocks,
  refreshOroPassportClaim,
  saveStoredPassport,
  submitOroTastingReview,
  updateOroPassportProgress,
  type ActiveReferral,
  type ConsumptionPace,
  type LotPassportStats,
  type OwnPassportClaim,
  type PassportReview,
} from '../utils/passportClient';
import { buildWhatsAppUrl, copyOrderText } from '../utils/whatsapp';

interface PassportExperiencePanelProps {
  lot: InventoryLot;
  allLots: InventoryLot[];
  matchedBlock?: InventoryBlock;
  pricePerGramUsd: number;
  whatsappPhone: string;
  lang: Lang;
  activeReferral?: ActiveReferral | null;
  onToggleCartBlock?: (lotId: string, blockId: string) => void;
  isBlockInCart?: (lotId: string, blockId: string) => boolean;
  onBackToShop: () => void;
}

const TASTING_TAGS_BY_LANG: Record<Lang, string[]> = {
  es: [
    'Enfoque limpio',
    'Mora silvestre',
    'Cero acidez',
    'Notas florales',
    'Energía sostenida',
    'Ritual profundo',
  ],
  en: [
    'Clean focus',
    'Wild blackberry',
    'Zero acidity',
    'Floral notes',
    'Steady energy',
    'Deep ritual',
  ],
};

export function PassportExperiencePanel({
  lot,
  allLots,
  matchedBlock,
  pricePerGramUsd,
  whatsappPhone,
  lang,
  activeReferral,
  onToggleCartBlock,
  isBlockInCart,
  onBackToShop,
}: PassportExperiencePanelProps) {
  const isEs = lang === 'es';
  const lotTitle = lot.title[lang] || lot.title.es;
  const blockId = matchedBlock?.blockId;

  const [storedSecret, setStoredSecret] = useState<string>('');
  const [claim, setClaim] = useState<OwnPassportClaim | null>(null);
  const [stats, setStats] = useState<LotPassportStats>({
    claimsCount: 0,
    reviewCount: 0,
    avgRating: 0,
    topTags: [],
  });
  const [reviews, setReviews] = useState<PassportReview[]>([]);
  const [loadingFeed, setLoadingFeed] = useState(true);

  // Claim form state
  const [buyerName, setBuyerName] = useState('');
  const [city, setCity] = useState('');
  const [email, setEmail] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [pace, setPace] = useState<ConsumptionPace>('regular');
  const [emailOptIn, setEmailOptIn] = useState(true);
  const [claimBusy, setClaimBusy] = useState(false);
  const [claimError, setClaimError] = useState('');

  // Progress & Brew Timer state
  const [progressBusy, setProgressBusy] = useState(false);
  const [timerSeconds, setTimerSeconds] = useState(30);
  const [timerRunning, setTimerRunning] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  // Review composer state
  const [reviewOpen, setReviewOpen] = useState(false);
  const [reviewAuthor, setReviewAuthor] = useState('');
  const [reviewCity, setReviewCity] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewTags, setReviewTags] = useState<string[]>([]);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewBusy, setReviewBusy] = useState(false);
  const [reviewError, setReviewError] = useState('');
  const [reviewSuccess, setReviewSuccess] = useState(false);

  useEffect(() => {
    const existing = getStoredPassport(lot.lotId, blockId);
    if (existing) {
      setClaim(existing.claim);
      setStoredSecret(existing.claimSecret);
      setReviewAuthor(existing.claim.buyerName);
      setReviewCity(existing.claim.city || '');
      void refreshOroPassportClaim(existing.claimId, existing.claimSecret).then((fresh) => {
        if (fresh) {
          setClaim(fresh);
          saveStoredPassport(lot.lotId, blockId, {
            claimId: existing.claimId,
            claimSecret: existing.claimSecret,
            claim: fresh,
          });
        }
      });
    } else {
      setClaim(null);
      setStoredSecret('');
    }
  }, [lot.lotId, blockId]);

  useEffect(() => {
    let cancelled = false;
    setLoadingFeed(true);
    void fetchLotPassport(lot.lotId).then((res) => {
      if (cancelled) return;
      setStats(res.stats);
      setReviews(res.reviews);
      setLoadingFeed(false);
    });
    return () => {
      cancelled = true;
    };
  }, [lot.lotId]);

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setTimerSeconds((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  const alternativeBlocks = useMemo(
    () =>
      pickAlternativeInStockBlocks({
        lots: allLots,
        currentLotId: lot.lotId,
        currentBlockId: matchedBlock?.blockId,
        pricePerGramUsd,
        limit: 3,
      }),
    [allLots, lot.lotId, matchedBlock?.blockId, pricePerGramUsd],
  );

  const availableRewards = claim
    ? Math.max(0, (claim.referralOrdersConfirmed || 0) - (claim.referralRewardsClaimed || 0))
    : 0;
  const remainingCups = claim ? Math.max(0, claim.estimatedCups - claim.cupsLogged) : 0;
  const progressPct = claim
    ? Math.min(100, Math.round((claim.cupsLogged / Math.max(1, claim.estimatedCups)) * 100))
    : 0;

  const recommendedBlock = alternativeBlocks[0];
  const reorderHref = useMemo(() => {
    const msg = buildReorderWhatsAppMessage({
      lang,
      lotId: lot.lotId,
      lotTitle,
      referralCode: claim?.referralCode,
      availableRewards,
      recommendedBlock: recommendedBlock
        ? {
            lotId: recommendedBlock.lotId,
            blockId: recommendedBlock.blockId,
            weight_g: recommendedBlock.weight_g,
            priceFormatted: recommendedBlock.priceFormatted,
          }
        : undefined,
    });
    return buildWhatsAppUrl(whatsappPhone, msg);
  }, [lang, lot.lotId, lotTitle, claim?.referralCode, availableRewards, recommendedBlock, whatsappPhone]);

  const handleActivatePassport = async (e: React.FormEvent) => {
    e.preventDefault();
    setClaimError('');
    if (!buyerName.trim()) {
      setClaimError(isEs ? 'Escribe tu nombre para activar el pasaporte.' : 'Enter your name to activate.');
      return;
    }
    setClaimBusy(true);
    try {
      const res = await createOroPassportClaim({
        lotId: lot.lotId,
        blockId,
        lotTitle,
        weightGrams: matchedBlock?.weight_g,
        pace,
        locale: lang,
        buyerName: buyerName.trim(),
        city: city.trim() || undefined,
        email: email.trim() || undefined,
        whatsapp: whatsapp.trim() || undefined,
        emailReminderOptIn: Boolean(email.trim() && emailOptIn),
        referredByCode: activeReferral?.code,
      });
      if (!res.ok || !res.claim || !res.claimSecret) {
        setClaimError(res.error || (isEs ? 'No se pudo activar ahora.' : 'Could not activate right now.'));
        return;
      }
      setClaim(res.claim);
      setStoredSecret(res.claimSecret);
      setReviewAuthor(res.claim.buyerName);
      setReviewCity(res.claim.city || '');
      saveStoredPassport(lot.lotId, blockId, {
        claimId: res.claim.id,
        claimSecret: res.claimSecret,
        claim: res.claim,
      });
      setStats((prev) => ({ ...prev, claimsCount: prev.claimsCount + 1 }));
    } finally {
      setClaimBusy(false);
    }
  };

  const handleAdjustCups = async (delta: number) => {
    if (!claim || !storedSecret || progressBusy) return;
    const nextCups = Math.max(0, Math.min(claim.estimatedCups + 5, claim.cupsLogged + delta));
    if (nextCups === claim.cupsLogged) return;
    setProgressBusy(true);
    try {
      const res = await updateOroPassportProgress({
        claimId: claim.id,
        claimSecret: storedSecret,
        cupsLogged: nextCups,
      });
      if (res.ok && res.claim) {
        setClaim(res.claim);
        saveStoredPassport(lot.lotId, blockId, {
          claimId: res.claim.id,
          claimSecret: storedSecret,
          claim: res.claim,
        });
      }
    } finally {
      setProgressBusy(false);
    }
  };

  const toggleTag = (tag: string) => {
    setReviewTags((prev) => {
      if (prev.includes(tag)) return prev.filter((t) => t !== tag);
      if (prev.length >= 4) return prev;
      return [...prev, tag];
    });
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    setReviewError('');
    setReviewSuccess(false);
    if (!reviewAuthor.trim()) {
      setReviewError(isEs ? 'Escribe tu nombre.' : 'Enter your name.');
      return;
    }
    if (reviewComment.trim().length < 4) {
      setReviewError(
        isEs ? 'Comparte una breve nota de cata (mín. 4 caracteres).' : 'Write a short tasting note (min 4 chars).',
      );
      return;
    }
    setReviewBusy(true);
    try {
      const res = await submitOroTastingReview({
        lotId: lot.lotId,
        blockId,
        claimId: claim?.id,
        claimSecret: storedSecret || undefined,
        authorName: reviewAuthor.trim(),
        city: reviewCity.trim() || undefined,
        rating: reviewRating,
        tastingTags: reviewTags,
        comment: reviewComment.trim(),
        locale: lang,
      });
      if (!res.ok || !res.review || !res.stats) {
        setReviewError(res.error || (isEs ? 'Error al publicar.' : 'Could not post review.'));
        return;
      }
      setReviews((prev) => [res.review!, ...prev]);
      setStats(res.stats);
      setReviewComment('');
      setReviewTags([]);
      setReviewOpen(false);
      setReviewSuccess(true);
    } finally {
      setReviewBusy(false);
    }
  };

  const dueDateLabel = claim
    ? new Date(claim.reorderDueAt).toLocaleDateString(isEs ? 'es-EC' : 'en-US', {
        day: 'numeric',
        month: 'short',
      })
    : '';

  const showCrossSell = !matchedBlock || matchedBlock.status === 'vendido';

  return (
    <div className="passport-experience-stack">
      {/* MODULE 1: PASAPORTE VIVO & RITUAL COMPANION */}
      <section className="passport-card passport-card-primary" aria-label="Pasaporte Vivo">
        <div className="passport-card-head">
          <div>
            <p className="eyebrow">
              {isEs ? 'PASAPORTE VIVO · ACOMPAÑANTE DE RITUAL' : 'LIVING PASSPORT · RITUAL COMPANION'}
            </p>
            <h2 className="passport-card-title">
              {claim
                ? isEs
                  ? `Hola, ${claim.buyerName} · Tu bloque está activo`
                  : `Welcome, ${claim.buyerName} · Block activated`
                : isEs
                  ? '¿Ya tienes este bloque en tus manos?'
                  : 'Do you have this block in hand?'}
            </h2>
          </div>
          {stats.claimsCount > 0 && (
            <span className="passport-stat-pill mono">
              {stats.claimsCount}{' '}
              {isEs
                ? stats.claimsCount === 1
                  ? 'bloque abierto'
                  : 'bloques abiertos'
                : stats.claimsCount === 1
                  ? 'claimed block'
                  : 'claimed blocks'}
            </span>
          )}
        </div>

        {!claim ? (
          <form className="passport-claim-form" onSubmit={(e) => void handleActivatePassport(e)}>
            <p className="passport-muted">
              {isEs
                ? 'Activa tu Pasaporte Vivo para llevar el conteo de tazas, usar el temporizador de 30 s, recibir aviso antes de quedarte sin cacao y desbloquear tu pase +30 g de granos púrpura vivos para amigos.'
                : 'Activate your Living Passport to track cups, use the 30 s brew timer, get a restock reminder before running out, and unlock your +30 g living purple beans invite pass.'}
            </p>

            <div className="passport-form-grid">
              <label className="passport-field">
                <span className="mono passport-label">{isEs ? 'Tu nombre *' : 'Your name *'}</span>
                <input
                  type="text"
                  required
                  value={buyerName}
                  onChange={(e) => setBuyerName(e.target.value)}
                  placeholder={isEs ? 'Ej. Valeria' : 'e.g. Valeria'}
                  maxLength={80}
                />
              </label>

              <label className="passport-field">
                <span className="mono passport-label">{isEs ? 'Ciudad (opcional)' : 'City (optional)'}</span>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder={isEs ? 'Quito, Guayaquil, Cuenca...' : 'Quito, Cuenca...'}
                  maxLength={80}
                />
              </label>

              <label className="passport-field">
                <span className="mono passport-label">
                  {isEs ? 'Email (aviso de reposición)' : 'Email (restock alert)'}
                </span>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nombre@correo.com"
                  maxLength={160}
                />
              </label>

              <label className="passport-field">
                <span className="mono passport-label">
                  {isEs ? 'WhatsApp (opcional)' : 'WhatsApp (optional)'}
                </span>
                <input
                  type="tel"
                  value={whatsapp}
                  onChange={(e) => setWhatsapp(e.target.value)}
                  placeholder="099 123 4567"
                  maxLength={24}
                />
              </label>
            </div>

            <div className="passport-pace-row">
              <span className="mono passport-label">
                {isEs ? '¿Qué tan seguido lo preparas?' : 'How often do you brew?'}
              </span>
              <div className="passport-pace-pills" role="group">
                {(
                  [
                    ['daily', isEs ? 'Diario (1 taza/día)' : 'Daily (1/day)'],
                    ['regular', isEs ? '3-4 veces / sem' : '3-4× / week'],
                    ['ceremonial', isEs ? 'Ceremonial (1-2/sem)' : 'Ceremonial (1-2/wk)'],
                  ] as const
                ).map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    className={`passport-pace-pill mono ${pace === value ? 'is-active' : ''}`}
                    onClick={() => setPace(value)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {email.trim() && (
              <label className="passport-checkbox">
                <input
                  type="checkbox"
                  checked={emailOptIn}
                  onChange={(e) => setEmailOptIn(e.target.checked)}
                />
                <span>
                  {isEs
                    ? 'Avísame por correo cuando me queden ~3 tazas de este bloque'
                    : 'Email me when ~3 cups remain in this block'}
                </span>
              </label>
            )}

            {claimError && <p className="passport-error">{claimError}</p>}

            <div className="passport-form-actions">
              <button type="submit" className="btn btn-primary" disabled={claimBusy}>
                {claimBusy
                  ? isEs
                    ? 'Activando...'
                    : 'Activating...'
                  : isEs
                    ? 'Activar Pasaporte Vivo y pase +30 g'
                    : 'Activate Passport & +30 g Pass'}
              </button>
            </div>
          </form>
        ) : (
          <div className="passport-active-grid">
            {availableRewards > 0 && (
              <div className="passport-reward-banner">
                <strong>
                  {isEs
                    ? `Tienes +${availableRewards * 30} g de granos púrpura vivos ganados`
                    : `You unlocked +${availableRewards * 30} g free living purple beans`}
                </strong>
                <span>
                  {isEs
                    ? 'Inclúyelos gratis en tu próximo pedido usando el botón de reposición.'
                    : 'Claim them free on your next order via the restock button below.'}
                </span>
              </div>
            )}

            <div className="passport-companion-box">
              <div className="passport-meter-head mono">
                <span>{isEs ? 'PROGRESO DE TU BLOQUE' : 'BLOCK PROGRESS'}</span>
                <span>
                  {claim.cupsLogged} / {claim.estimatedCups}{' '}
                  {isEs ? 'tazas' : 'cups'} ({remainingCups} {isEs ? 'rest.' : 'left'})
                </span>
              </div>
              <div className="passport-progress-track" aria-hidden="true">
                <div className="passport-progress-fill" style={{ width: `${progressPct}%` }} />
              </div>

              <div className="passport-cup-actions">
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={progressBusy}
                  onClick={() => void handleAdjustCups(1)}
                >
                  {isEs ? '+1 taza disfrutada hoy' : '+1 cup logged today'}
                </button>
                {claim.cupsLogged > 0 && (
                  <button
                    type="button"
                    className="btn btn-secondary"
                    disabled={progressBusy}
                    onClick={() => void handleAdjustCups(-1)}
                  >
                    {isEs ? 'Deshacer (-1)' : 'Undo (-1)'}
                  </button>
                )}
              </div>

              <p className="passport-hint mono">
                {remainingCups <= 3
                  ? isEs
                    ? '⚡ Momento ideal para reponer antes de quedarte sin cacao vivo.'
                    : '⚡ Ideal time to restock before running low.'
                  : isEs
                    ? `Próximo recordatorio estimado: ${dueDateLabel}`
                    : `Estimated restock reminder: ${dueDateLabel}`}
              </p>

              <div className="passport-reorder-strip">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() =>
                    downloadReorderCalendarIcs({
                      lotId: claim.lotId,
                      blockId: claim.blockId,
                      lotTitle,
                      reorderDueAt: claim.reorderDueAt,
                      lang,
                    })
                  }
                >
                  {isEs ? 'Aviso en calendario (.ics)' : 'Calendar reminder (.ics)'}
                </button>
                <a
                  href={reorderHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-primary"
                >
                  <span className="wa-dot" aria-hidden="true" />
                  <span>
                    {availableRewards > 0
                      ? isEs
                        ? `Reponer + reclamar +${availableRewards * 30} g`
                        : `Restock + claim +${availableRewards * 30} g`
                      : isEs
                        ? 'Reponer por WhatsApp'
                        : 'Restock on WhatsApp'}
                  </span>
                </a>
              </div>
            </div>

            {/* 30s Brew Timer */}
            <div className="passport-timer-box">
              <div className="mono passport-label">
                {isEs ? 'TEMPORIZADOR 30 SEG (72-75 °C)' : '30-SEC BREW TIMER (72-75 °C)'}
              </div>
              <div className="passport-timer-clock mono">
                {String(timerSeconds).padStart(2, '0')}s
              </div>
              <p className="passport-muted">
                {timerSeconds === 0
                  ? isEs
                    ? 'Listo. Sirve con espuma violeta sedosa.'
                    : 'Ready. Pour and enjoy silky violet foam.'
                  : isEs
                    ? '20 g (2 cdas) · 180 ml agua a 72-75 °C (sin hervir) · espumar 30 s.'
                    : '20 g (2 tbsp) · 180 ml hot water at 72-75 °C (no boil) · froth 30 s.'}
              </p>
              <div className="passport-timer-actions">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => {
                    if (timerSeconds === 0) setTimerSeconds(30);
                    setTimerRunning((r) => !r);
                  }}
                >
                  {timerRunning
                    ? isEs
                      ? 'Pausar'
                      : 'Pause'
                    : timerSeconds === 0
                      ? isEs
                        ? 'Repetir 30 s'
                        : 'Restart 30 s'
                      : isEs
                        ? 'Iniciar 30 s'
                        : 'Start 30 s'}
                </button>
                {timerSeconds < 30 && (
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => {
                      setTimerRunning(false);
                      setTimerSeconds(30);
                    }}
                  >
                    {isEs ? 'Reiniciar' : 'Reset'}
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* MODULE 2: 5 BEAN CHALLENGE REFERRAL PASS */}
      {claim && (
        <section className="passport-card passport-card-referral">
          <div className="passport-card-head">
            <div>
              <p className="eyebrow">
                {isEs ? 'PASE 5 BEAN CHALLENGE · COMPARTE Y GANA' : '5 BEAN CHALLENGE PASS · SHARE & EARN'}
              </p>
              <h3 className="passport-card-title">
                {isEs
                  ? 'Regala +30 g de granos púrpura vivos y gana +30 g'
                  : 'Gift +30 g living purple beans and earn +30 g'}
              </h3>
            </div>
            <button
              type="button"
              className="passport-code-pill mono"
              onClick={async () => {
                const ok = await copyOrderText(claim.referralCode);
                if (ok) {
                  setCopiedCode(true);
                  window.setTimeout(() => setCopiedCode(false), 2000);
                }
              }}
            >
              {copiedCode ? (isEs ? 'COPIADO' : 'COPIED') : claim.referralCode}
            </button>
          </div>

          <p className="passport-muted">
            {isEs
              ? 'Cuando un amigo pide su primer bloque usando tu enlace, recibe +30 g de granos púrpura vivos gratis (5 Bean Challenge) y tú desbloqueas +30 g para tu próximo pedido.'
              : 'When a friend orders their first block with your link, they receive +30 g of free living purple cacao beans (5 Bean Challenge) and you unlock +30 g for your next order.'}
          </p>

          <div className="passport-ref-stats mono">
            <div>
              <span className="passport-ref-val">{claim.referralVisits || 0}</span>
              <span className="passport-ref-k">{isEs ? 'Visitas' : 'Visits'}</span>
            </div>
            <div>
              <span className="passport-ref-val">{claim.referralOrdersConfirmed || 0}</span>
              <span className="passport-ref-k">{isEs ? 'Pedidos' : 'Orders'}</span>
            </div>
            <div>
              <span className="passport-ref-val">+{availableRewards * 30} g</span>
              <span className="passport-ref-k">{isEs ? 'Por reclamar' : 'To claim'}</span>
            </div>
          </div>

          <div className="passport-cta-row">
            <a
              href={buildReferralInviteWhatsAppUrl({
                code: claim.referralCode,
                buyerName: claim.buyerName,
                lotTitle,
                lang,
              })}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-primary"
            >
              <span className="wa-dot" aria-hidden="true" />
              <span>{isEs ? 'Invitar amigo por WhatsApp' : 'Invite friend on WhatsApp'}</span>
            </a>

            <button
              type="button"
              className="btn btn-secondary"
              onClick={async () => {
                const ok = await copyOrderText(buildReferralShareUrl(claim.referralCode));
                if (ok) {
                  setCopiedLink(true);
                  window.setTimeout(() => setCopiedLink(false), 2200);
                }
              }}
            >
              {copiedLink
                ? isEs
                  ? '✓ Enlace copiado'
                  : '✓ Link copied'
                : isEs
                  ? 'Copiar enlace personal'
                  : 'Copy personal link'}
            </button>

            {typeof navigator !== 'undefined' && typeof navigator.share === 'function' && (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() =>
                  void navigator
                    .share({
                      title: 'ORO PÚRPURA · 5 Bean Challenge',
                      text: isEs
                        ? `Te regalo +30 g de granos púrpura vivos en tu primer bloque con mi código ${claim.referralCode}`
                        : `Get +30 g free living purple beans on your first block with my code ${claim.referralCode}`,
                      url: buildReferralShareUrl(claim.referralCode),
                    })
                    .catch(() => {})
                }
              >
                {isEs ? 'Compartir' : 'Share'}
              </button>
            )}
          </div>
        </section>
      )}

      {/* MODULE 3: VERIFIED TASTING WALL */}
      <section className="passport-card" id="muro-de-cata">
        <div className="passport-card-head">
          <div>
            <p className="eyebrow">{isEs ? 'MURO DE CATA VERIFICADO' : 'VERIFIED TASTING WALL'}</p>
            <h3 className="passport-card-title">
              {stats.reviewCount > 0
                ? isEs
                  ? `★ ${stats.avgRating.toFixed(1)} · ${stats.reviewCount} ${stats.reviewCount === 1 ? 'nota de cata' : 'notas de cata'}`
                  : `★ ${stats.avgRating.toFixed(1)} · ${stats.reviewCount} tasting ${stats.reviewCount === 1 ? 'note' : 'notes'}`
                : isEs
                  ? 'Sé el primero en registrar tu cata de este lote'
                  : 'Be the first to log a tasting note for this lot'}
            </h3>
          </div>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => {
              setReviewOpen((o) => !o);
              setReviewSuccess(false);
            }}
          >
            {reviewOpen
              ? isEs
                ? 'Cerrar'
                : 'Close'
              : isEs
                ? '+ Dejar nota de cata'
                : '+ Add tasting note'}
          </button>
        </div>

        {stats.topTags.length > 0 && (
          <div className="passport-tag-cloud">
            {stats.topTags.map((item) => (
              <span key={item.tag} className="passport-tag-chip mono">
                {item.tag} · {item.count}
              </span>
            ))}
          </div>
        )}

        {reviewSuccess && (
          <p className="passport-success">
            {isEs
              ? '✓ Gracias. Tu nota de cata ya aparece en este pasaporte.'
              : '✓ Thank you. Your tasting note is now live on this passport.'}
          </p>
        )}

        {reviewOpen && (
          <form className="passport-review-form" onSubmit={(e) => void handleSubmitReview(e)}>
            <div className="passport-form-grid">
              <label className="passport-field">
                <span className="mono passport-label">{isEs ? 'Nombre *' : 'Name *'}</span>
                <input
                  type="text"
                  required
                  value={reviewAuthor}
                  onChange={(e) => setReviewAuthor(e.target.value)}
                  maxLength={60}
                />
              </label>
              <label className="passport-field">
                <span className="mono passport-label">{isEs ? 'Ciudad' : 'City'}</span>
                <input
                  type="text"
                  value={reviewCity}
                  onChange={(e) => setReviewCity(e.target.value)}
                  maxLength={80}
                />
              </label>
            </div>

            <div className="passport-stars-row">
              <span className="mono passport-label">{isEs ? 'Calificación' : 'Rating'}</span>
              <div className="passport-stars">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    aria-label={`${star} / 5`}
                    className={`passport-star-btn ${reviewRating >= star ? 'is-on' : ''}`}
                    onClick={() => setReviewRating(star)}
                  >
                    ★
                  </button>
                ))}
              </div>
              {claim && (
                <span className="passport-verified-pill mono">
                  {isEs ? '✓ Bloque verificado' : '✓ Verified block'}
                </span>
              )}
            </div>

            <div className="passport-pace-row">
              <span className="mono passport-label">
                {isEs ? 'Notas percibidas (hasta 4)' : 'Sensory tags (up to 4)'}
              </span>
              <div className="passport-pace-pills">
                {TASTING_TAGS_BY_LANG[lang].map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    className={`passport-pace-pill mono ${reviewTags.includes(tag) ? 'is-active' : ''}`}
                    onClick={() => toggleTag(tag)}
                  >
                    {tag}
                  </button>
                ))}
              </div>
            </div>

            <label className="passport-field">
              <span className="mono passport-label">
                {isEs ? 'Tu experiencia con este lote *' : 'Your experience with this lot *'}
              </span>
              <textarea
                rows={3}
                required
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder={
                  isEs
                    ? 'Aroma, energía, cómo lo preparaste...'
                    : 'Aroma, energy feel, how you prepared it...'
                }
                maxLength={600}
              />
            </label>

            {reviewError && <p className="passport-error">{reviewError}</p>}

            <button type="submit" className="btn btn-primary" disabled={reviewBusy}>
              {reviewBusy
                ? isEs
                  ? 'Publicando...'
                  : 'Posting...'
                : isEs
                  ? 'Publicar nota de cata'
                  : 'Publish tasting note'}
            </button>
          </form>
        )}

        {loadingFeed ? (
          <p className="passport-muted">{isEs ? 'Cargando notas...' : 'Loading notes...'}</p>
        ) : reviews.length === 0 ? (
          <p className="passport-muted">
            {isEs
              ? 'Aún no hay notas públicas para este lote. Comparte cómo te sentiste al probarlo.'
              : 'No public notes for this lot yet. Share your tasting impression.'}
          </p>
        ) : (
          <div className="passport-reviews-list">
            {reviews.map((rev) => (
              <article
                key={rev.id}
                className={`passport-review-item ${rev.featured ? 'is-featured' : ''}`}
              >
                <div className="passport-review-head">
                  <div>
                    <strong>{rev.authorName}</strong>
                    {rev.city ? <span className="passport-muted"> · {rev.city}</span> : null}
                    {rev.verifiedPurchase && (
                      <span className="passport-verified-pill mono">
                        {isEs ? '✓ Bloque verificado' : '✓ Verified'}
                      </span>
                    )}
                  </div>
                  <span className="passport-review-stars" aria-label={`${rev.rating}/5`}>
                    {'★'.repeat(rev.rating)}
                    {'☆'.repeat(Math.max(0, 5 - rev.rating))}
                  </span>
                </div>
                <p className="passport-review-comment">{rev.comment}</p>
                {rev.tastingTags.length > 0 && (
                  <div className="passport-review-tags">
                    {rev.tastingTags.map((t) => (
                      <span key={t} className="mono">
                        {t}
                      </span>
                    ))}
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </section>

      {/* MODULE 4: SMART CROSS-SELL WHEN BLOCK IS ALREADY SOLD */}
      {showCrossSell && alternativeBlocks.length > 0 && (
        <section className="passport-card">
          <div className="passport-card-head">
            <div>
              <p className="eyebrow">
                {isEs ? 'DISPONIBLE AHORA · REPOSICIÓN DIRECTA' : 'IN STOCK NOW · DIRECT RESTOCK'}
              </p>
              <h3 className="passport-card-title">
                {isEs
                  ? 'Bloques frescos listos para envío'
                  : 'Fresh numbered blocks ready to ship'}
              </h3>
            </div>
            <button type="button" className="btn btn-secondary" onClick={onBackToShop}>
              {isEs ? 'Ver vitrina completa →' : 'View full storefront →'}
            </button>
          </div>

          <div className="passport-alt-grid">
            {alternativeBlocks.map((alt) => {
              const inCart = isBlockInCart ? isBlockInCart(alt.lotId, alt.blockId) : false;
              return (
                <article key={`${alt.lotId}-${alt.blockId}`} className="passport-alt-card">
                  <div className="mono passport-alt-lot">{alt.lotId} · {alt.blockId}</div>
                  <div className="passport-alt-title">{alt.lotTitle}</div>
                  <div className="mono passport-alt-meta">
                    {alt.weight_g} g · ≈ {alt.cups} {isEs ? 'tazas' : 'cups'} · {alt.priceFormatted}
                  </div>
                  {onToggleCartBlock && (
                    <button
                      type="button"
                      className={`btn ${inCart ? 'btn-cart-toggle is-in-cart' : 'btn-primary'}`}
                      onClick={() => onToggleCartBlock(alt.lotId, alt.blockId)}
                    >
                      {inCart
                        ? isEs
                          ? '✓ En tu pedido'
                          : '✓ In order'
                        : isEs
                          ? '+ Añadir al pedido'
                          : '+ Add to order'}
                    </button>
                  )}
                </article>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
