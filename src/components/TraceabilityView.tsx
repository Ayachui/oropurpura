import { CONTENT } from '../data/content';
import type { InventoryLot, Lang } from '../types/inventory';
import { trackWhatsAppLead } from '../utils/marketingTracking';
import type { ActiveReferral } from '../utils/passportClient';
import {
  WHATSAPP_CLUB_URL,
  formatBlockPrice,
  resolveLotPricePerGram,
} from '../utils/whatsapp';
import { PassportExperiencePanel } from './PassportExperiencePanel';

interface TraceabilityViewProps {
  lots: InventoryLot[];
  pricePerGramUsd: number;
  lotParam: string | null;
  blockParam: string | null;
  onBackToShop: () => void;
  lang?: Lang;
  whatsappPhone: string;
  activeReferral?: ActiveReferral | null;
  isBlockInCart?: (lotId: string, blockId: string) => boolean;
  onToggleCartBlock?: (lotId: string, blockId: string) => void;
  cartCount?: number;
  cartTotalFormatted?: string;
  cartWhatsAppHref?: string;
  cartLotIds?: string[];
  cartBlockIds?: string[];
  cartTotalUsd?: number;
}

export function TraceabilityView({
  lots,
  pricePerGramUsd,
  lotParam,
  blockParam,
  onBackToShop,
  lang = 'es',
  whatsappPhone,
  activeReferral,
  isBlockInCart,
  onToggleCartBlock,
  cartCount = 0,
  cartTotalFormatted = '$0.00',
  cartWhatsAppHref,
  cartLotIds = [],
  cartBlockIds = [],
  cartTotalUsd = 0,
}: TraceabilityViewProps) {
  const isEs = lang === 'es';
  const matchedLot =
    (lotParam
      ? lots.find((l) => l.lotId.toUpperCase() === lotParam.toUpperCase())
      : undefined) ?? lots[0];

  const matchedBlock = matchedLot
    ? blockParam
      ? matchedLot.blocks.find((b) => b.blockId.toUpperCase() === blockParam.toUpperCase())
      : matchedLot.blocks.length === 1
        ? matchedLot.blocks[0]
        : undefined
    : undefined;

  if (!matchedLot) {
    return (
      <section className="section">
        <div className="container">
          <button type="button" className="btn-back-home mono" onClick={onBackToShop}>
            {isEs ? '← Ir a la vitrina de bloques' : '← Back to block storefront'}
          </button>
          <div className="empty-lot-card" style={{ marginTop: '20px' }}>
            <p>{isEs ? 'Lote no encontrado.' : 'Lot not found.'}</p>
          </div>
        </div>
      </section>
    );
  }

  const harvestDate =
    typeof matchedLot.harvestDate === 'string'
      ? matchedLot.harvestDate
      : matchedLot.harvestDate[lang] || matchedLot.harvestDate.es;
  const lotTitle = matchedLot.title[lang] || matchedLot.title.es;
  const originText = matchedLot.origin[lang] || matchedLot.origin.es;
  const formulaText = matchedLot.formula[lang] || matchedLot.formula.es;
  const notesText = matchedLot.tastingNotes[lang] || matchedLot.tastingNotes.es;
  const inca = matchedLot.incaTrailLot;
  const incaTraceUrl = inca?.traceUrl || 'https://www.incatrailfoods.com/products';
  const lotPricePerGram = resolveLotPricePerGram(matchedLot, { pricePerGramUsd });
  const cartCopy = CONTENT[lang].cart;
  const blockAvailable = Boolean(
    matchedLot.active && matchedBlock && matchedBlock.status === 'disponible',
  );
  const inCart =
    blockAvailable && matchedBlock && isBlockInCart
      ? isBlockInCart(matchedLot.lotId, matchedBlock.blockId)
      : false;

  return (
    <section className="section trace-page">
      <div className="container">
        <div className="storefront-page-bar">
          <button type="button" className="btn-back-home mono" onClick={onBackToShop}>
            {isEs ? '← Ir a la vitrina de bloques' : '← Back to block storefront'}
          </button>
          <span className="storefront-live-pill mono">
            <span className="status-dot-emerald" aria-hidden="true" />
            {isEs
              ? 'PASAPORTE DE TRAZABILIDAD · TZNK / INCA TRAIL'
              : 'TRACEABILITY PASSPORT · TZNK / INCA TRAIL'}
          </span>
        </div>

        <div className="trace-summary-card">
          <div className="trace-header-row">
            <div>
              <p className="eyebrow">
                {isEs ? 'RESUMEN DE TRAZABILIDAD DEL BLOQUE' : 'BLOCK TRACEABILITY SUMMARY'}
              </p>
              <h1>{lotTitle}</h1>
            </div>
            <div className="trace-id-pill mono">
              {matchedLot.lotId}
              {matchedBlock ? ` · ${matchedBlock.blockId}` : ''}
            </div>
          </div>

          {matchedBlock && (
            <div className="trace-block-highlight">
              <div>
                <div className="mono trace-k">{isEs ? 'PESO NETO REAL' : 'EXACT NET WEIGHT'}</div>
                <div className="trace-v-big">{matchedBlock.weight_g} g</div>
              </div>
              <div>
                <div className="mono trace-k">{isEs ? 'VALOR DEL BLOQUE' : 'BLOCK VALUE'}</div>
                <div className="trace-v-big mono">
                  {formatBlockPrice(matchedBlock.weight_g, lotPricePerGram)} USD
                </div>
              </div>
              <div>
                <div className="mono trace-k">{isEs ? 'ESTADO' : 'STATUS'}</div>
                <div className="trace-v-status mono">
                  {matchedBlock.status === 'disponible'
                    ? isEs
                      ? 'DISPONIBLE'
                      : 'AVAILABLE'
                    : isEs
                      ? 'RESERVADO / VENDIDO'
                      : 'RESERVED / SOLD'}
                </div>
              </div>
            </div>
          )}

          <div className="trace-steps-grid">
            <article className="trace-step-card">
              <div className="mono trace-step-num">
                {isEs
                  ? '01 // ORIGEN CHAKRA (ZAMORA-CHINCHIPE)'
                  : '01 // CHAKRA ORIGIN (ZAMORA-CHINCHIPE)'}
              </div>
              <dl className="trace-dl">
                <div>
                  <dt>{isEs ? 'Comunidad / Origen' : 'Origin / Forest'}</dt>
                  <dd>{originText}</dd>
                </div>
                {inca?.farmerName && (
                  <div>
                    <dt>{isEs ? 'Productor' : 'Grower'}</dt>
                    <dd>{inca.farmerName}</dd>
                  </div>
                )}
                <div>
                  <dt>{isEs ? 'Altitud / Cosecha' : 'Altitude / Harvest'}</dt>
                  <dd>
                    {matchedLot.altitude} · {inca?.harvestDate || harvestDate}
                  </dd>
                </div>
                <div>
                  <dt>{isEs ? 'Edición / Modelo' : 'Edition / Model'}</dt>
                  <dd>
                    {isEs
                      ? `Tiraje limitado de ${matchedLot.blocks.length} ${matchedLot.blocks.length === 1 ? 'bloque' : 'bloques'} · Chakra de Bosque Intacto · Direct Trade Zamora-Chinchipe`
                      : `Limited run of ${matchedLot.blocks.length} ${matchedLot.blocks.length === 1 ? 'block' : 'blocks'} · Intact Forest Chakra · Direct Trade Zamora-Chinchipe`}
                  </dd>
                </div>
              </dl>
            </article>

            <article className="trace-step-card">
              <div className="mono trace-step-num">
                {isEs
                  ? '02 // PROCESO VIVO & LOTE INCA TRAIL'
                  : '02 // LIVING PROCESS & INCA TRAIL LOT'}
              </div>
              <dl className="trace-dl">
                <div>
                  <dt>{isEs ? 'Lote Materia Prima (Inca Trail)' : 'Source Lot (Inca Trail)'}</dt>
                  <dd className="mono">{inca?.sourceBatchId || matchedLot.lotId}</dd>
                </div>
                <div>
                  <dt>{isEs ? 'Estabilización' : 'Stabilization'}</dt>
                  <dd>
                    {isEs
                      ? '0 días fermentación · Estabilización suave al vacío (tecnología propia)'
                      : '0 days fermentation · Gentle vacuum stabilization (proprietary tech)'}
                    {inca?.finalMoisturePercent
                      ? ` · ${inca.finalMoisturePercent}% ${isEs ? 'humedad' : 'moisture'}`
                      : ''}
                  </dd>
                </div>
                <div>
                  <dt>{isEs ? 'Pureza y Empaque' : 'Purity & Packaging'}</dt>
                  <dd>
                    {isEs
                      ? 'Sellado hermético al vacío en Zamora que preserva aromas volátiles, aceites esenciales y polifenoles · Cacao Nacional de montaña (700-1,400 m)'
                      : 'Vacuum-sealed at origin in Zamora preserving volatile aromatics, native oils, and polyphenols · Mountain Cacao Nacional (700-1,400 m)'}
                  </dd>
                </div>
                {inca?.nftTokenId && (
                  <div>
                    <dt>{isEs ? 'Registro Base L2' : 'Base L2 Record'}</dt>
                    <dd className="mono">NFT #{inca.nftTokenId}</dd>
                  </div>
                )}
              </dl>
            </article>

            <article className="trace-step-card">
              <div className="mono trace-step-num">
                {isEs ? '03 // FÓRMULA ORO PÚRPURA' : '03 // ORO PÚRPURA FORMULA'}
              </div>
              <p className="trace-formula-p">{formulaText}</p>
              <p className="trace-notes-p">
                <strong>{isEs ? 'Notas:' : 'Notes:'}</strong> {notesText}
              </p>
            </article>
          </div>

          <div className="trace-cta-bar">
            {blockAvailable && matchedBlock && onToggleCartBlock && (
              <button
                type="button"
                className={`btn ${inCart ? 'btn-cart-toggle is-in-cart' : 'btn-primary'}`}
                aria-pressed={inCart}
                onClick={() => onToggleCartBlock(matchedLot.lotId, matchedBlock.blockId)}
              >
                {inCart ? cartCopy.traceInCartBtn : cartCopy.traceAddBlockBtn}
              </button>
            )}
            {cartCount > 0 && cartWhatsAppHref && (
              <a
                href={cartWhatsAppHref}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-primary"
                onClick={() =>
                  trackWhatsAppLead({
                    kind: 'cart',
                    source: 'trace_page_cart',
                    lotId: cartLotIds.join(', '),
                    blockId: cartBlockIds.join(', '),
                    valueUsd: cartTotalUsd,
                  })
                }
              >
                <span className="wa-dot" aria-hidden="true" />
                <span>{cartCopy.traceBuyCartBtn(cartTotalFormatted)}</span>
              </a>
            )}
            <a
              href={WHATSAPP_CLUB_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-secondary"
              onClick={() =>
                trackWhatsAppLead({
                  kind: 'club',
                  source: 'trace_page_club',
                  lotId: matchedLot.lotId,
                  blockId: matchedBlock?.blockId,
                })
              }
            >
              <span className="wa-dot" aria-hidden="true" />
              <span>{CONTENT[lang].club.traceBtn}</span>
            </a>
            <a
              href={incaTraceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={
                blockAvailable && onToggleCartBlock ? 'btn btn-secondary' : 'btn btn-primary'
              }
            >
              {isEs
                ? 'Ver trazabilidad detallada en Inca Trail Foods ↗'
                : 'View detailed traceability on Inca Trail Foods ↗'}
            </a>
            {inca?.basescanNftUrl && (
              <a
                href={inca.basescanNftUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-secondary"
              >
                {isEs ? 'Verificar en BaseScan ↗' : 'Verify on BaseScan ↗'}
              </a>
            )}
          </div>
        </div>

        <PassportExperiencePanel
          lot={matchedLot}
          allLots={lots}
          matchedBlock={matchedBlock}
          pricePerGramUsd={pricePerGramUsd}
          whatsappPhone={whatsappPhone}
          lang={lang}
          activeReferral={activeReferral}
          onToggleCartBlock={onToggleCartBlock}
          isBlockInCart={isBlockInCart}
          onBackToShop={onBackToShop}
        />
      </div>
    </section>
  );
}
