import type { Lang } from '../types/inventory';
import { CONTENT } from '../data/content';
import { SCIENCE_CODEX_CONTENT } from '../data/scienceCodexContent';
import {
  appendAttributionToMessage,
  readStoredAttribution,
  trackWhatsAppLead,
} from '../utils/marketingTracking';
import { WHATSAPP_CLUB_URL, buildWhatsAppUrl } from '../utils/whatsapp';

interface ScienceCodexViewProps {
  lang: Lang;
  availableBlocksCount: number;
  whatsappPhone: string;
  onBackToHome: () => void;
  onOpenStorefront: () => void;
  cartCount?: number;
  cartTotalFormatted?: string;
  cartWaMessage?: string | null;
  cartLotIds?: string[];
  cartBlockIds?: string[];
  cartTotalUsd?: number;
  appendUtm?: boolean;
}

export function ScienceCodexView({
  lang,
  availableBlocksCount,
  whatsappPhone,
  onBackToHome,
  onOpenStorefront,
  cartCount = 0,
  cartTotalFormatted = '$0.00',
  cartWaMessage = null,
  cartLotIds = [],
  cartBlockIds = [],
  cartTotalUsd = 0,
  appendUtm = true,
}: ScienceCodexViewProps) {
  const c = SCIENCE_CODEX_CONTENT[lang];
  const matrix = c.matrix;
  const hasCart = cartCount > 0 && Boolean(cartWaMessage);
  const rawClosingWaMessage = hasCart && cartWaMessage ? cartWaMessage : c.closing.waPrefillMessage;
  const closingWaMessage = appendAttributionToMessage(
    rawClosingWaMessage,
    readStoredAttribution(),
    appendUtm,
  );
  const closingWaLabel = hasCart
    ? CONTENT[lang].cart.whatsappWithCartLabel(cartTotalFormatted)
    : c.closing.secondaryWaCta;

  const scrollToSection = (e: React.MouseEvent<HTMLAnchorElement>, id: string) => {
    e.preventDefault();
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <article className="codex-page">
      {/* Dark Obsidian Science Dossier Stage */}
      <section className="codex-hero">
        <div className="container">
          <div className="codex-topbar">
            <button
              type="button"
              className="codex-back-btn"
              onClick={onBackToHome}
            >
              {c.hero.backHomeLabel}
            </button>

            <span className="codex-mode-badge mono">
              <span className="codex-mode-dot" aria-hidden="true" />
              {c.hero.modeBadge}
            </span>
          </div>

          <div className="codex-hero-body">
            <p className="eyebrow eyebrow-light">{c.hero.eyebrow}</p>
            <h1 className="codex-hero-title">{c.hero.title}</h1>
            <p className="codex-hero-subtitle">{c.hero.subtitle}</p>

            <nav className="codex-jump-nav" aria-label={c.hero.modeBadge}>
              {c.hero.jumpNav.map((item) => (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  className="codex-jump-pill"
                  onClick={(e) => scrollToSection(e, item.id)}
                >
                  {item.label}
                </a>
              ))}
            </nav>

            <div className="codex-kpi-grid">
              {c.hero.kpis.map((kpi) => (
                <div key={kpi.value} className="codex-kpi-card">
                  <div className="codex-kpi-value">{kpi.value}</div>
                  <div className="codex-kpi-label">{kpi.label}</div>
                  <p className="codex-kpi-detail">{kpi.detail}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 01: Biochemistry */}
      <section id="codex-bioquimica" className="section section-porcelain">
        <div className="container">
          <div className="section-header">
            <p className="eyebrow">{c.biochemistry.eyebrow}</p>
            <h2 className="editorial-h2">{c.biochemistry.title}</h2>
            <p className="section-subtitle">{c.biochemistry.lead}</p>
          </div>

          <div className="codex-bio-grid">
            {c.biochemistry.cards.map((card) => (
              <article key={card.num} className="codex-bio-card">
                <div className="terroir-card-top">
                  <span className="terroir-card-num mono">{card.num}</span>
                  <span className="terroir-card-tag">{card.molecule}</span>
                </div>
                <h3 className="codex-card-title">{card.title}</h3>
                <p className="codex-card-body">{card.mechanism}</p>
                <div className="codex-plain-note">
                  <span className="codex-plain-label">{c.biochemistry.plainLabel}</span>{' '}
                  <span>{card.plainMeaning}</span>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 02: Terroir & Melipona Bees Spotlight */}
      <section id="codex-terroir" className="section section-alabaster">
        <div className="container">
          <div className="section-header">
            <p className="eyebrow">{c.terroir.eyebrow}</p>
            <h2 className="editorial-h2">{c.terroir.title}</h2>
            <p className="section-subtitle">{c.terroir.lead}</p>
          </div>

          <div className="codex-terroir-grid">
            {c.terroir.cards.map((card) => (
              <article key={card.num} className="codex-bio-card">
                <div className="terroir-card-top">
                  <span className="terroir-card-num mono">{card.num}</span>
                  <span className="terroir-card-tag">{card.tag}</span>
                </div>
                <h3 className="codex-card-title">{card.title}</h3>
                <p className="codex-card-body">{card.body}</p>
              </article>
            ))}
          </div>

          {/* Dedicated Meliponini Ecological Deep Dive */}
          <article id="codex-meliponas" className="codex-melipona-spotlight">
            <div className="codex-melipona-head">
              <span className="codex-melipona-badge">
                {c.terroir.meliponaSpotlight.badge}
              </span>
              <h3 className="codex-melipona-title">
                {c.terroir.meliponaSpotlight.title}
              </h3>
            </div>

            <div className="codex-melipona-cols">
              <div className="codex-melipona-col">
                <h4>{c.terroir.meliponaSpotlight.whatTheyAreTitle}</h4>
                <p>{c.terroir.meliponaSpotlight.whatTheyAreBody}</p>
              </div>
              <div className="codex-melipona-col">
                <h4>{c.terroir.meliponaSpotlight.whyImportantTitle}</h4>
                <p>{c.terroir.meliponaSpotlight.whyImportantBody}</p>
              </div>
            </div>
          </article>
        </div>
      </section>

      {/* SECTION 03: Intact-Forest Purity Matrix */}
      <section id="codex-matriz" className="section section-porcelain">
        <div className="container">
          <div className="beyond-organic-panel">
            <div className="beyond-panel-head">
              <p className="eyebrow">{matrix.eyebrow}</p>
              <h2 className="beyond-panel-title">{matrix.title}</h2>
              <p className="beyond-panel-lead">{matrix.lead}</p>
            </div>

            <div className="beyond-matrix-scroll">
              <table className="beyond-matrix">
                <thead>
                  <tr>
                    <th scope="col">{matrix.colCriterion}</th>
                    <th scope="col">{matrix.colCommodity}</th>
                    <th scope="col">{matrix.colCertified}</th>
                    <th scope="col" className="beyond-col-oro">
                      {matrix.colZamora}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {matrix.rows.map((row) => (
                    <tr key={row.criterion}>
                      <td data-label={matrix.colCriterion}>{row.criterion}</td>
                      <td data-label={matrix.colCommodity}>{row.commodity}</td>
                      <td data-label={matrix.colCertified}>{row.certified}</td>
                      <td data-label={matrix.colZamora} className="beyond-col-oro">
                        {row.zamora}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="beyond-biosphere-note">
              <p className="beyond-biosphere-tag">{matrix.biosphereTag}</p>
              <p className="beyond-biosphere-body">{matrix.biosphereBody}</p>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 04: Glossary + Closing CTA */}
      <section id="codex-glosario" className="section section-alabaster">
        <div className="container">
          <div className="section-header">
            <p className="eyebrow">{c.glossary.eyebrow}</p>
            <h2 className="editorial-h2">{c.glossary.title}</h2>
            <p className="section-subtitle">{c.glossary.lead}</p>
          </div>

          <div className="codex-glossary-grid">
            {c.glossary.items.map((item) => (
              <article key={item.term} className="codex-glossary-card">
                <div className="codex-glossary-top">
                  <span className="codex-glossary-term">{item.term}</span>
                  <span className="codex-glossary-badge mono">{item.badge}</span>
                </div>
                <p className="codex-glossary-def">{item.definition}</p>
              </article>
            ))}
          </div>

          <div className="closing-buy-band">
            <div className="closing-buy-copy">
              <p className="eyebrow">{c.closing.eyebrow}</p>
              <h2 className="editorial-h2 closing-buy-title">{c.closing.title}</h2>
              <p className="closing-buy-sub">{c.closing.body}</p>
            </div>
            <div className="closing-buy-actions">
              <button
                type="button"
                className="btn btn-primary btn-lg"
                onClick={onOpenStorefront}
              >
                {availableBlocksCount > 0 ? c.hero.shopCta(availableBlocksCount) : c.closing.primaryCta}
              </button>
              <a
                href={buildWhatsAppUrl(whatsappPhone, closingWaMessage)}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-secondary btn-lg"
                onClick={() =>
                  trackWhatsAppLead(
                    hasCart
                      ? {
                          kind: 'cart',
                          source: 'science_codex',
                          lotId: cartLotIds.join(', '),
                          blockId: cartBlockIds.join(', '),
                          valueUsd: cartTotalUsd,
                        }
                      : { kind: 'general', source: 'science_codex' },
                  )
                }
              >
                <span className="wa-dot" aria-hidden="true" />
                <span>{closingWaLabel}</span>
              </a>
              <a
                href={WHATSAPP_CLUB_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-secondary btn-lg"
                onClick={() => trackWhatsAppLead({ kind: 'club', source: 'science_codex_club' })}
              >
                <span className="wa-dot" aria-hidden="true" />
                <span>{CONTENT[lang].club.codexBtn}</span>
              </a>
            </div>
          </div>
        </div>
      </section>
    </article>
  );
}
