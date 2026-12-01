import { useState } from 'react';
import type { LabEvaluation, LabFlavorRadar, LabSynergyCircuitId } from '../../types/lab';

interface LabAnalysisTabProps {
  evaluation: LabEvaluation;
  onGoToOutput: () => void;
}

const RADAR_AXES: Array<{ key: keyof LabFlavorRadar; label: string }> = [
  { key: 'bitterness', label: 'Горечь' },
  { key: 'sweetness', label: 'Сладость' },
  { key: 'acidity', label: 'Кислотность' },
  { key: 'spiceAroma', label: 'Пряность' },
  { key: 'fluiditySilk', label: 'Текучесть' },
];

function FlavorRadarSvg({ radar }: { radar: LabFlavorRadar }) {
  const cx = 160;
  const cy = 148;
  const maxR = 94;
  const levels = [2, 4, 6, 8, 10];
  const count = RADAR_AXES.length;

  const angleFor = (idx: number) => -Math.PI / 2 + (idx * 2 * Math.PI) / count;
  const pointFor = (idx: number, value: number) => {
    const r = (Math.max(0, Math.min(10, value)) / 10) * maxR;
    const a = angleFor(idx);
    return { x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) };
  };

  const polygonPoints = RADAR_AXES.map((axis, idx) => {
    const pt = pointFor(idx, radar[axis.key]);
    return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
  }).join(' ');

  return (
    <div className="lab-radar-wrap">
      <svg
        viewBox="0 0 320 296"
        className="lab-radar-svg"
        role="img"
        aria-label="Сенсорный радар вкуса и реологии (5 осей, 0–10)"
      >
        {/* Concentric pentagons */}
        {levels.map((lvl) => {
          const pts = RADAR_AXES.map((_, idx) => {
            const p = pointFor(idx, lvl);
            return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
          }).join(' ');
          return (
            <polygon
              key={lvl}
              points={pts}
              fill={lvl === 10 ? '#FAF9FC' : 'none'}
              stroke="rgba(18,16,22,0.16)"
              strokeWidth={lvl === 10 ? 1.4 : 1}
            />
          );
        })}

        {/* Axis spokes */}
        {RADAR_AXES.map((axis, idx) => {
          const outer = pointFor(idx, 10);
          return (
            <line
              key={axis.key}
              x1={cx}
              y1={cy}
              x2={outer.x}
              y2={outer.y}
              stroke="rgba(18,16,22,0.18)"
              strokeWidth={1}
            />
          );
        })}

        {/* Data polygon */}
        <polygon
          points={polygonPoints}
          fill="rgba(59, 7, 100, 0.22)"
          stroke="#3B0764"
          strokeWidth={2.5}
          strokeLinejoin="miter"
        />

        {/* Data vertex dots */}
        {RADAR_AXES.map((axis, idx) => {
          const pt = pointFor(idx, radar[axis.key]);
          return (
            <circle
              key={axis.key}
              cx={pt.x}
              cy={pt.y}
              r={4.2}
              fill="#3B0764"
              stroke="#FFFFFF"
              strokeWidth={1.6}
            />
          );
        })}

        {/* Axis labels + numeric values */}
        {RADAR_AXES.map((axis, idx) => {
          const a = angleFor(idx);
          const lx = cx + (maxR + 24) * Math.cos(a);
          const ly = cy + (maxR + 22) * Math.sin(a);
          const anchor =
            Math.abs(Math.cos(a)) < 0.2 ? 'middle' : Math.cos(a) > 0 ? 'start' : 'end';
          return (
            <g key={axis.key}>
              <text
                x={lx}
                y={ly}
                textAnchor={anchor}
                className="lab-radar-label"
              >
                {axis.label}
              </text>
              <text
                x={lx}
                y={ly + 14}
                textAnchor={anchor}
                className="lab-radar-val"
              >
                {radar[axis.key].toFixed(1)}/10
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export function LabAnalysisTab({ evaluation, onGoToOutput }: LabAnalysisTabProps) {
  const [expandedCircuitId, setExpandedCircuitId] = useState<LabSynergyCircuitId | null>('SGLT1');

  const { nativeActives20g, synergyCircuits, synergyIndex, rheologyZone } = evaluation;

  const rheologyMeta =
    rheologyZone === 'critical'
      ? {
          badge: 'КРИТИЧЕСКАЯ ГУСТОТА · SUGAR SEIZING',
          tone: 'critical',
          text: 'Жирность < 33.0% или сухие нежировые > 35.0% — высокий риск заклинивания жерновов/шаров без добавленного масла. Поднимите долю крупки ≥ 65% или снизьте порошки.',
        }
      : rheologyZone === 'viscous'
        ? {
            badge: 'ВЯЗКАЯ МАТРИЦА · ОСТОРОЖНО',
            tone: 'warning',
            text: 'Жирность 33.0–35.4% или сухие нежировые 32.1–35.0% — требуется тщательная сушка панелы (< 1.2% влажности) и порционный ввод в тёплую массу.',
          }
        : {
            badge: 'ОПТИМУМ ПОМОЛА И ОТЛИВКИ',
            tone: 'optimal',
            text: 'Жирность ≥ 35.5% и сухие нежировые ≤ 32.0% — стабильный помол в мельнице/меланжере и глянцевая сдвиговая отливка при 0% добавленного масла.',
          };

  return (
    <div className="lab-stack">
      {/* 1. Native Actives per 20g + Synergy Index */}
      <section className="lab-card">
        <div className="lab-card-eyebrow mono">01 // БИОХИМИЯ ПОРЦИИ 20 Г СТРУЖКИ</div>
        <div className="lab-synergy-hero">
          <div>
            <h2 className="lab-card-h2">Индекс синергии</h2>
            <p className="lab-synergy-summary">{evaluation.effectProfileSummaryRu}</p>
          </div>
          <div className="lab-synergy-score mono">
            <strong>{synergyIndex}</strong>
            <span>/ 100</span>
          </div>
        </div>

        <div className="lab-actives-grid mono">
          <div className="lab-active-cell">
            <span>(-)-ЭПИКАТЕХИН (DP1)</span>
            <strong>~{nativeActives20g.epicatechinMg.toFixed(0)} мг</strong>
            <small>18.2 мг/г крупки</small>
          </div>
          <div className="lab-active-cell">
            <span>ПОЛИФЕНОЛЫ DP1–DP7</span>
            <strong>~{nativeActives20g.polyphenolsGaeMg.toFixed(0)} мг</strong>
            <small>87.5 мг GAE/г</small>
          </div>
          <div className="lab-active-cell">
            <span>НАТИВНЫЙ ТЕОБРОМИН</span>
            <strong>~{nativeActives20g.theobromineMg.toFixed(0)} мг</strong>
            <small>22.8 мг/г ядра</small>
          </div>
          <div className="lab-active-cell">
            <span>КОФЕИН (ГУАЮСА)</span>
            <strong>{nativeActives20g.caffeineMg.toFixed(1)} мг</strong>
            <small>{nativeActives20g.caffeineMg > 0 ? '30 мг/г листа' : 'Без гуаюсы'}</small>
          </div>
        </div>
      </section>

      {/* 2. 7 Interactive Biochemical Synergy Circuits */}
      <section className="lab-card">
        <div className="lab-card-eyebrow mono">02 // 7 КОНТУРОВ СИНЕРГИИ (ТАПНИТЕ ДЛЯ МЕХАНИЗМА)</div>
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

      {/* 3. SVG Flavor & Texture Radar */}
      <section className="lab-card">
        <div className="lab-card-eyebrow mono">03 // РАДАР ВКУСА И ТЕКСТУРЫ (0–10)</div>
        <h2 className="lab-card-h2">Сенсорный профиль партии</h2>
        <FlavorRadarSvg radar={evaluation.flavorRadar} />
      </section>

      {/* 4. Rheology Barometer (0% Added Cocoa Butter) */}
      <section className={`lab-card lab-rheo-card is-${rheologyMeta.tone}`}>
        <div className="lab-card-eyebrow mono">04 // РЕОЛОГИЧЕСКИЙ БАРОМЕТР (0% ДОБАВЛЕННОГО МАСЛА)</div>
        <div className={`lab-rheo-banner mono is-${rheologyMeta.tone}`}>{rheologyMeta.badge}</div>

        <div className="lab-rheo-kpis mono">
          <div className="lab-rheo-kpi">
            <span>ОБЩАЯ ЖИРНОСТЬ МАТРИЦЫ</span>
            <strong>{evaluation.totalFatPct.toFixed(1)}%</strong>
            <small>Оптимум ≥ 35.5% · Крит. &lt; 33.0%</small>
          </div>
          <div className="lab-rheo-kpi">
            <span>СУХИЕ НЕЖИРОВЫЕ ДОБАВКИ</span>
            <strong>{evaluation.dryNonFatPct.toFixed(1)}%</strong>
            <small>Оптимум ≤ 32.0% · Крит. &gt; 35.0%</small>
          </div>
        </div>

        <p className="lab-rheo-desc">{rheologyMeta.text}</p>
      </section>

      {/* 5. Active Guardrails / Warnings Feed */}
      <section className="lab-card">
        <div className="lab-card-eyebrow mono">
          05 // АКТИВНЫЕ ПРАВИЛА И ПРЕДУПРЕЖДЕНИЯ ({evaluation.warnings.length})
        </div>
        {evaluation.warnings.length === 0 ? (
          <div className="lab-micro-hint is-ok">
            Все 10 технологических и синергетических правил соблюдены — критических отклонений нет.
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
        Перейти к этикетке, КБЖУ и экономике →
      </button>
    </div>
  );
}
