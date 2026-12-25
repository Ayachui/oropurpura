import { useState } from 'react';
import type {
  LabEvaluation,
  LabEvaluationRecord,
  LabFlavorRadar,
  LabSynergyCircuitId,
} from '../../types/lab';

interface LabPhysicsAnalysisPanelProps {
  evaluation: LabEvaluation;
  latestEvaluationRecord?: LabEvaluationRecord | null;
  onGoToOutput: () => void;
  onGoToEvaluate: () => void;
}

const RADAR_AXES: Array<{ key: keyof LabFlavorRadar; label: string }> = [
  { key: 'bitterness', label: 'Горечь' },
  { key: 'sweetness', label: 'Сладость' },
  { key: 'acidity', label: 'Кислотность' },
  { key: 'spiceAroma', label: 'Пряность' },
  { key: 'fluiditySilk', label: 'Текучесть' },
];

function FlavorRadarOverlaySvg({
  predicted,
  actual,
}: {
  predicted: LabFlavorRadar;
  actual?: LabFlavorRadar | null;
}) {
  const cx = 165;
  const cy = 152;
  const maxR = 96;
  const levels = [2, 4, 6, 8, 10];
  const count = RADAR_AXES.length;

  const angleFor = (idx: number) => -Math.PI / 2 + (idx * 2 * Math.PI) / count;
  const pointFor = (idx: number, value: number) => {
    const r = (Math.max(0, Math.min(10, value)) / 10) * maxR;
    const a = angleFor(idx);
    return { x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) };
  };

  const toPoly = (r: LabFlavorRadar) =>
    RADAR_AXES.map((axis, idx) => {
      const pt = pointFor(idx, r[axis.key]);
      return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
    }).join(' ');

  return (
    <div className="lab-radar-wrap">
      <svg
        viewBox="0 0 330 304"
        className="lab-radar-svg"
        role="img"
        aria-label="Сенсорный радар: прогноз и фактическая дегустация"
      >
        {levels.map((lvl) => {
          const pts = RADAR_AXES.map((_, idx) => {
            const p = pointFor(idx, lvl);
            return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
          }).join(' ');
          return (
            <polygon
              key={lvl}
              points={pts}
              fill={lvl === 10 ? '#FAF8F4' : 'none'}
              stroke="rgba(21,19,27,0.14)"
              strokeWidth={lvl === 10 ? 1.3 : 1}
            />
          );
        })}

        {RADAR_AXES.map((axis, idx) => {
          const outer = pointFor(idx, 10);
          return (
            <line
              key={axis.key}
              x1={cx}
              y1={cy}
              x2={outer.x}
              y2={outer.y}
              stroke="rgba(21,19,27,0.16)"
              strokeWidth={1}
            />
          );
        })}

        {/* Predicted Polygon (Royal Purple solid) */}
        <polygon
          points={toPoly(predicted)}
          fill="rgba(59, 7, 100, 0.16)"
          stroke="#3B0764"
          strokeWidth={2.4}
          strokeLinejoin="miter"
        />

        {/* Actual Tasting Polygon (Botanical Emerald dashed) */}
        {actual && (
          <polygon
            points={toPoly(actual)}
            fill="rgba(6, 95, 70, 0.12)"
            stroke="#065F46"
            strokeWidth={2.2}
            strokeDasharray="6 4"
            strokeLinejoin="miter"
          />
        )}

        {RADAR_AXES.map((axis, idx) => {
          const pt = pointFor(idx, predicted[axis.key]);
          const apt = actual ? pointFor(idx, actual[axis.key]) : null;
          return (
            <g key={axis.key}>
              <circle cx={pt.x} cy={pt.y} r={4} fill="#3B0764" stroke="#FFFFFF" strokeWidth={1.5} />
              {apt && (
                <circle
                  cx={apt.x}
                  cy={apt.y}
                  r={3.8}
                  fill="#065F46"
                  stroke="#FFFFFF"
                  strokeWidth={1.4}
                />
              )}
            </g>
          );
        })}

        {RADAR_AXES.map((axis, idx) => {
          const a = angleFor(idx);
          const lx = cx + (maxR + 24) * Math.cos(a);
          const ly = cy + (maxR + 22) * Math.sin(a);
          const anchor =
            Math.abs(Math.cos(a)) < 0.2 ? 'middle' : Math.cos(a) > 0 ? 'start' : 'end';
          return (
            <g key={axis.key}>
              <text x={lx} y={ly} textAnchor={anchor} className="lab-radar-label">
                {axis.label}
              </text>
              <text x={lx} y={ly + 13} textAnchor={anchor} className="lab-radar-val">
                {predicted[axis.key].toFixed(1)}
                {actual ? ` / факт ${actual[axis.key].toFixed(1)}` : '/10'}
              </text>
            </g>
          );
        })}
      </svg>

      <div className="lab3-radar-legend mono">
        <span className="lab3-legend-item">
          <i className="is-purple" /> Прогноз модели
        </span>
        {actual ? (
          <span className="lab3-legend-item">
            <i className="is-emerald" /> Последняя дегустация
          </span>
        ) : (
          <span className="lab3-legend-muted">Нет дегустации для этого рецепта</span>
        )}
      </div>
    </div>
  );
}

export function LabPhysicsAnalysisPanel({
  evaluation,
  latestEvaluationRecord,
  onGoToOutput,
  onGoToEvaluate,
}: LabPhysicsAnalysisPanelProps) {
  const [expandedCircuitId, setExpandedCircuitId] = useState<LabSynergyCircuitId | null>('SGLT1');
  const {
    bioavailability,
    powderMetrics,
    temperingProfile,
    synergyCircuits,
    synergyIndex,
    rheologyZone,
    appliedCalibrationNotes,
  } = evaluation;

  const actualRadar: LabFlavorRadar | null = latestEvaluationRecord
    ? {
        bitterness: latestEvaluationRecord.scores.bitternessActual,
        sweetness: latestEvaluationRecord.scores.sweetnessActual,
        acidity: latestEvaluationRecord.scores.acidityActual,
        spiceAroma: evaluation.flavorRadar.spiceAroma,
        fluiditySilk: latestEvaluationRecord.scores.textureSolubility,
      }
    : null;

  const isPowder = evaluation.productFormat === 'powder_blend' && powderMetrics !== null;

  const rheologyMeta =
    rheologyZone === 'critical'
      ? {
          badge: 'КРИТИЧЕСКАЯ ГУСТОТА · РИСК ЗАКЛИНИВАНИЯ',
          tone: 'critical',
          text: 'Жирность ниже безопасной зоны или доля сухих нежировых добавок > 35%. Поднимите долю какао-фракции, добавьте Golden FMAD масло или уменьшите сухие порошки.',
        }
      : rheologyZone === 'viscous'
        ? {
            badge: 'ВЯЗКАЯ МАТРИЦА · КОНТРОЛЬ ВЛАГИ',
            tone: 'warning',
            text: 'Требуется предварительная подсушка панелы (< 1.2% влаги) и порционный ввод в тёплую массу с контролем температуры.',
          }
        : {
            badge: 'ОПТИМУМ ПОМОЛА И ОТЛИВКИ',
            tone: 'optimal',
            text: 'Липидная фаза и твёрдые частицы сбалансированы — стабильная работа меланжера и глянцевый съём плитки.',
          };

  const riskLabel = (r: 'low' | 'moderate' | 'high') =>
    r === 'low' ? 'Низкий' : r === 'moderate' ? 'Средний' : 'Высокий';

  return (
    <div className="lab-stack">
      {/* 1. Synergy Index + Bioavailability Multipliers */}
      <section className="lab-card">
        <div className="lab-card-eyebrow mono">
          01 // БИОДОСТУПНОСТЬ НА ПОРЦИЮ {bioavailability.servingSizeG} Г
        </div>
        <div className="lab-synergy-hero">
          <div>
            <h2 className="lab-card-h2">Индекс синергии и усвоения</h2>
            <p className="lab-synergy-summary">{evaluation.effectProfileSummaryRu}</p>
          </div>
          <div className="lab-synergy-score mono">
            <strong>{synergyIndex}</strong>
            <span>/ 100</span>
          </div>
        </div>

        <div className="lab3-bio-badges mono">
          {bioavailability.cckLipidBrake && (
            <span className="lab3-pill is-ochre">CCK липидный тормоз</span>
          )}
          {bioavailability.trpv1Active && (
            <span className="lab3-pill is-ruby">TRPV1 Ахи · +{Math.round(bioavailability.capsaicinMg * 100) / 100} мг капс.</span>
          )}
          {bioavailability.appliedCalibrationsCount > 0 && (
            <span className="lab3-pill is-emerald">
              Самообучение: {bioavailability.appliedCalibrationsCount} калибр.
            </span>
          )}
          <span className="lab3-pill is-purple">{evaluation.baseFractionLabelRu}</span>
        </div>

        <div className="lab-actives-grid mono">
          <div className="lab-active-cell">
            <span>(-)-ЭПИКАТЕХИН (DP1)</span>
            <strong>~{bioavailability.epicatechinNominalMg.toFixed(0)} мг</strong>
            <small>
              Биоэкв. ~{bioavailability.epicatechinEffectiveMg.toFixed(0)} мг (×
              {bioavailability.epicatechinMultiplier.toFixed(2)})
            </small>
          </div>
          <div className="lab-active-cell">
            <span>ПРОЦИАНИДИНЫ DP2–DP7</span>
            <strong>~{bioavailability.procyanidinsDp2Dp7Mg.toFixed(0)} мг</strong>
            <small>Полифенолы {bioavailability.polyphenolsGaeMg.toFixed(0)} мг GAE</small>
          </div>
          <div className="lab-active-cell">
            <span>ТЕОБРОМИН / КОФЕИН</span>
            <strong>~{bioavailability.theobromineMg.toFixed(0)} мг</strong>
            <small>Кофеин: {bioavailability.caffeineMg.toFixed(1)} мг</small>
          </div>
          <div className="lab-active-cell">
            <span>МУЛЬТИПЛИКАТОРЫ</span>
            <strong>
              Курк ×{bioavailability.curcuminMultiplier.toFixed(1)}
            </strong>
            <small>
              Минер. ×{bioavailability.mineralMultiplier.toFixed(2)} · Анандамид ×
              {bioavailability.anandamideMultiplier.toFixed(2)}
            </small>
          </div>
        </div>
      </section>

      {/* 2. Powder Physics & 4-Liquid Flavylium pH Simulator OR Rheology + Tempering */}
      {isPowder && powderMetrics ? (
        <>
          <section className="lab-card">
            <div className="lab-card-eyebrow mono">
              02 // ФИЗИКА ПОРОШКОВОГО БЛЕНДА FMAD · FFCS
            </div>
            <div className="lab3-powder-head">
              <div>
                <h2 className="lab-card-h2">Смачиваемость, слёживание и концентрация</h2>
                <p className="lab3-muted-p">{powderMetrics.storageProtocolRu}</p>
              </div>
              <div className="lab3-ffcs-badge mono">
                <span>FFCS КОНЦЕНТРАЦИЯ</span>
                <strong>×{powderMetrics.activeConcentrationFactor.toFixed(2)}</strong>
                <small>{powderMetrics.fatFreeCocoaSolidsPct.toFixed(1)}% сух. обезж.</small>
              </div>
            </div>

            <div className="lab3-powder-metrics">
              <div className="lab3-metric-box">
                <div className="lab3-metric-head mono">
                  <span>СМАЧИВАЕМОСТЬ</span>
                  <strong>
                    {powderMetrics.wettabilityScore}/100 · {powderMetrics.wettabilityLabelRu}
                  </strong>
                </div>
                <div className="lab3-progress-track">
                  <div
                    className={`lab3-progress-fill ${
                      powderMetrics.wettabilityScore >= 70
                        ? 'is-emerald'
                        : powderMetrics.wettabilityScore >= 45
                          ? 'is-ochre'
                          : 'is-ruby'
                    }`}
                    style={{ width: `${Math.max(4, Math.min(100, powderMetrics.wettabilityScore))}%` }}
                  />
                </div>
                <small className="mono">Остаточный жир базы: {powderMetrics.baseFatPct.toFixed(1)}%</small>
              </div>

              <div className="lab3-metric-box">
                <div className="lab3-metric-head mono">
                  <span>РИСК ОСАДКА</span>
                  <strong className={`is-risk-${powderMetrics.sedimentRisk}`}>
                    {riskLabel(powderMetrics.sedimentRisk)}
                  </strong>
                </div>
                <small className="mono">
                  Нерастворимая клетчатка: {powderMetrics.insolubleFiberPct.toFixed(1)}%
                </small>
              </div>

              <div className="lab3-metric-box">
                <div className="lab3-metric-head mono">
                  <span>ГИГРОСКОПИЧНОСТЬ (ЗАМОРА)</span>
                  <strong className={`is-risk-${powderMetrics.cakingRisk}`}>
                    {powderMetrics.hygroscopicityIndex}/100 · {riskLabel(powderMetrics.cakingRisk)}
                  </strong>
                </div>
                <div className="lab3-progress-track">
                  <div
                    className={`lab3-progress-fill ${
                      powderMetrics.cakingRisk === 'low'
                        ? 'is-emerald'
                        : powderMetrics.cakingRisk === 'moderate'
                          ? 'is-ochre'
                          : 'is-ruby'
                    }`}
                    style={{
                      width: `${Math.max(4, Math.min(100, powderMetrics.hygroscopicityIndex))}%`,
                    }}
                  />
                </div>
                <small className="mono">Влажность Саморы 80–90%: герметичная фольга</small>
              </div>
            </div>
          </section>

          <section className="lab-card">
            <div className="lab-card-eyebrow mono">
              03 // СИМУЛЯТОР 4 ЖИДКОСТЕЙ · ФЛАВИЛИЙ И pH-ЦВЕТ
            </div>
            <h2 className="lab-card-h2">Поведение антоцианов в чашке</h2>
            <div className="lab3-liquid-grid">
              {powderMetrics.liquidProfiles.map((liq) => (
                <article key={liq.id} className="lab3-liquid-card">
                  <div className="lab3-liquid-top">
                    <span
                      className="lab3-liquid-swatch"
                      style={{ backgroundColor: liq.colorHex }}
                      aria-hidden="true"
                    />
                    <div>
                      <strong>{liq.labelRu}</strong>
                      <div className="lab3-liquid-meta mono">
                        pH ~{liq.estimatedPh.toFixed(1)} · Стабильность {liq.flavyliumStabilityPct}%
                      </div>
                    </div>
                  </div>
                  <div className="lab3-liquid-color-name mono">{liq.colorNameRu}</div>
                  <p className="lab3-liquid-note">{liq.bioavailabilityImpactRu}</p>
                  <p className="lab3-liquid-rec">{liq.recommendationRu}</p>
                </article>
              ))}
            </div>
          </section>
        </>
      ) : (
        <section className={`lab-card lab-rheo-card is-${rheologyMeta.tone}`}>
          <div className="lab-card-eyebrow mono">
            02 // РЕОЛОГИЧЕСКИЙ БАРОМЕТР · {evaluation.freeButterPct > 0 ? 'С МАСЛОМ GOLDEN FMAD' : '0% ДОБАВЛЕННОГО МАСЛА'}
          </div>
          <div className={`lab-rheo-banner mono is-${rheologyMeta.tone}`}>{rheologyMeta.badge}</div>
          <div className="lab-rheo-kpis mono">
            <div className="lab-rheo-kpi">
              <span>ОБЩАЯ ЖИРНОСТЬ</span>
              <strong>{evaluation.totalFatPct.toFixed(1)}%</strong>
              <small>Своб. масло Golden FMAD: {evaluation.freeButterPct.toFixed(1)}%</small>
            </div>
            <div className="lab-rheo-kpi">
              <span>СУХИЕ НЕЖИРОВЫЕ</span>
              <strong>{evaluation.dryNonFatPct.toFixed(1)}%</strong>
              <small>Ботаника: {evaluation.botanicalPowderPct.toFixed(2)}%</small>
            </div>
          </div>
          <p className="lab-rheo-desc">{rheologyMeta.text}</p>

          {temperingProfile && (
            <div className="lab3-temper-box">
              <div className="lab-card-eyebrow mono">
                ВОРОТА SPICE BLOOMING И SILK-ТЕМПЕРИРОВАНИЯ · {temperingProfile.matrixNameRu}
              </div>
              <div className="lab3-temper-grid mono">
                <div>
                  <span>BLOOMING 60 °C</span>
                  <strong>{temperingProfile.spiceBloomingActive ? 'АКТИВЕН' : 'НЕ ТРЕБУЕТСЯ'}</strong>
                </div>
                <div>
                  <span>ОХЛАЖДЕНИЕ</span>
                  <strong>{temperingProfile.preCoolingTempC} °C</strong>
                </div>
                <div>
                  <span>ПОСЕВ SILK</span>
                  <strong>
                    {temperingProfile.seedingTempC} °C · {temperingProfile.silkPct}%
                  </strong>
                </div>
                <div>
                  <span>ЗАЛИВКА / ТУННЕЛЬ</span>
                  <strong>
                    {temperingProfile.castingTempC} °C · {temperingProfile.coolingTunnelTempC}
                  </strong>
                </div>
              </div>
            </div>
          )}
        </section>
      )}

      {/* 3/4. Dual Radar Overlay */}
      <section className="lab-card">
        <div className="lab-card-eyebrow mono">
          {isPowder ? '04' : '03'} // РАДАР ВКУСА: ПРОГНОЗ VS ФАКТ
        </div>
        <div className="lab3-section-row">
          <h2 className="lab-card-h2">Сенсорный профиль партии</h2>
          <button type="button" className="lab3-btn-ghost mono" onClick={onGoToEvaluate}>
            🎙️ Оценить пробу →
          </button>
        </div>
        <FlavorRadarOverlaySvg predicted={evaluation.flavorRadar} actual={actualRadar} />
      </section>

      {/* 7 Synergy Circuits */}
      <section className="lab-card">
        <div className="lab-card-eyebrow mono">
          {isPowder ? '05' : '04'} // 7 КОНТУРОВ БИОХИМИЧЕСКОЙ СИНЕРГИИ
        </div>
        <div className="lab-circuits-grid">
          {synergyCircuits.map((circuit) => {
            const isOpen = expandedCircuitId === circuit.id;
            return (
              <button
                key={circuit.id}
                type="button"
                aria-expanded={isOpen}
                className={`lab-circuit-card is-${circuit.status} ${isOpen ? 'is-expanded' : ''}`}
                onClick={() =>
                  setExpandedCircuitId((prev) => (prev === circuit.id ? null : circuit.id))
                }
              >
                <div className="lab-circuit-top">
                  <span className="lab-circuit-code mono">{circuit.code}</span>
                  <span className={`lab-circuit-badge mono is-${circuit.status}`}>
                    {circuit.shortStatusRu}
                  </span>
                </div>
                <strong className="lab-circuit-title">{circuit.titleRu}</strong>
                {isOpen && (
                  <div className="lab-circuit-detail">
                    <p>{circuit.mechanismRu}</p>
                    <p className="lab-circuit-tip">{circuit.tipRu}</p>
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* Active Self-Learning Calibrations */}
      {appliedCalibrationNotes.length > 0 && (
        <section className="lab-card lab3-cal-card">
          <div className="lab-card-eyebrow mono">
            АКТИВНЫЕ КАЛИБРОВКИ САМООБУЧЕНИЯ ({appliedCalibrationNotes.length})
          </div>
          <ul className="lab3-cal-list">
            {appliedCalibrationNotes.map((note, idx) => (
              <li key={idx}>{note}</li>
            ))}
          </ul>
        </section>
      )}

      {/* Warnings */}
      <section className="lab-card">
        <div className="lab-card-eyebrow mono">
          АКТИВНЫЕ ПРАВИЛА И ПРЕДУПРЕЖДЕНИЯ ({evaluation.warnings.length})
        </div>
        {evaluation.warnings.length === 0 ? (
          <div className="lab-micro-hint is-ok">
            Все технологические, порошковые и синергетические правила соблюдены.
          </div>
        ) : (
          <div className="lab-alerts-strip">
            {evaluation.warnings.map((w) => (
              <div key={w.id} className={`lab-micro-hint is-${w.level}`}>
                <strong>{w.title}:</strong> {w.message}
              </div>
            ))}
          </div>
        )}
      </section>

      <button type="button" className="lab-cta-primary" onClick={onGoToOutput}>
        Перейти к презентациям, этикеткам и экспорту →
      </button>
    </div>
  );
}
