import { useEffect, useMemo, useRef, useState } from 'react';
import type { LabDraftInput, LabEvaluation, LabProductionLog } from '../../types/lab';

interface LabProductionModeProps {
  draft: LabDraftInput;
  evaluation: LabEvaluation;
  saving: boolean;
  onUpdateProductionLog: (nextLog: LabProductionLog) => void;
  onCompleteBrew: (notes: string) => Promise<void>;
  onCompleteAndEvaluate?: (notes: string) => Promise<void>;
  onExportToSection01: () => Promise<void>;
  onExit: () => void;
}

interface ProtocolStep {
  id: string;
  num: string;
  title: string;
  tempBadge: string;
  description: string;
  timerSeconds: number | null;
  timerLabel?: string;
}

function formatTimer(sec: number): string {
  const safe = Math.max(0, Math.floor(sec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function playStepDoneAlert(): void {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate([220, 100, 220, 100, 320]);
    }
  } catch {
    // ignore
  }
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.16);
      gain.gain.setValueAtTime(0.001, now + i * 0.16);
      gain.gain.exponentialRampToValueAtTime(0.22, now + i * 0.16 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.16 + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.16);
      osc.stop(now + i * 0.16 + 0.3);
    });
  } catch {
    // ignore audio block
  }
}

export function LabProductionMode({
  draft,
  evaluation,
  saving,
  onUpdateProductionLog,
  onCompleteBrew,
  onCompleteAndEvaluate,
  onExportToSection01,
  onExit,
}: LabProductionModeProps) {
  const [wakeActive, setWakeActive] = useState(false);
  const [phase, setPhase] = useState<'weighing' | 'protocol' | 'finish'>('weighing');
  const [notes, setNotes] = useState(draft.productionLog.operatorNotes || '');
  const [brewSavedMsg, setBrewSavedMsg] = useState('');

  const checkedIds = useMemo(
    () => new Set(draft.productionLog.checkedIngredientIds),
    [draft.productionLog.checkedIngredientIds],
  );
  const completedSteps = useMemo(
    () => new Set(draft.productionLog.completedSteps),
    [draft.productionLog.completedSteps],
  );

  // Screen Wake Lock API (TZ Section 6)
  useEffect(() => {
    let sentinel: { release?: () => Promise<void>; addEventListener?: (e: string, cb: () => void) => void } | null =
      null;
    let disposed = false;

    const acquire = async () => {
      try {
        const nav = navigator as unknown as {
          wakeLock?: { request: (type: 'screen') => Promise<typeof sentinel> };
        };
        if (!nav.wakeLock) return;
        const lock = await nav.wakeLock.request('screen');
        if (disposed) {
          await lock?.release?.();
          return;
        }
        sentinel = lock;
        setWakeActive(true);
        lock?.addEventListener?.('release', () => {
          if (!disposed) setWakeActive(false);
        });
      } catch {
        setWakeActive(false);
      }
    };

    void acquire();
    const onVis = () => {
      if (document.visibilityState === 'visible' && !disposed) {
        void acquire();
      }
    };
    document.addEventListener('visibilitychange', onVis);

    return () => {
      disposed = true;
      document.removeEventListener('visibilitychange', onVis);
      void sentinel?.release?.();
    };
  }, []);

  // Build weighing groups (Step A)
  const activeItems = evaluation.evaluatedItems.filter((i) => i.amountGrams > 0);
  const group1Grind = activeItems.filter((i) => i.ingredient.addition_stage === 'grind');
  const group2Aroma = activeItems.filter((i) => i.ingredient.addition_stage === 'aroma_45');
  const group3Thermo = activeItems.filter((i) => i.ingredient.addition_stage === 'thermo_36');

  const baseWeighId = evaluation.baseFractionId || 'purple_nibs';
  const totalCheckable = 1 + activeItems.length;
  const checkedCount =
    (checkedIds.has(baseWeighId) || checkedIds.has('purple_nibs') ? 1 : 0) +
    activeItems.filter((i) => checkedIds.has(i.ingredient.id)).length;

  const toggleWeighCheck = (id: string) => {
    const next = new Set(checkedIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    onUpdateProductionLog({
      ...draft.productionLog,
      checkedIngredientIds: Array.from(next),
      operatorNotes: notes,
    });
  };

  // Build dynamic Tech Protocol 3.0 steps based on productFormat
  const protocolSteps = useMemo<ProtocolStep[]>(() => {
    if (evaluation.productFormat === 'powder_blend') {
      return [
        {
          id: 'pow_predry',
          num: '01',
          title: 'Контроль влажности сырья и панелы',
          tempBadge: '< 1.2% RH · ≤ 40 °C',
          description:
            'Проверить сухость FMAD-порошка и подсушить панелу (< 1.0–1.2% влаги), особенно перед смешиванием с гибискусом и макой в климате Саморы.',
          timerSeconds: 5 * 60,
          timerLabel: '05:00',
        },
        {
          id: 'pow_sieve',
          num: '02',
          title: 'Просеивание через сито 80–100 µm',
          tempBadge: 'БЕЗ КОМКОВ',
          description:
            'Отсеять все ботанические пудры и панелу для снижения осадка и равномерной окраски антоцианами.',
          timerSeconds: 4 * 60,
          timerLabel: '04:00',
        },
        {
          id: 'pow_geomix',
          num: '03',
          title: 'Геометрическое смешивание микро-доз',
          tempBadge: 'СУХОЙ ЦЕХ',
          description:
            'Сначала соединить соль, перец, ишпинго, ваниль и гибискус с равной частью порошка FMAD. Затем ступенчато вмешать остальную базу и панелу до идеальной однородности.',
          timerSeconds: 8 * 60,
          timerLabel: '08:00',
        },
        {
          id: 'pow_cup_test',
          num: '04',
          title: 'Контрольное заваривание (15 г / 180 мл)',
          tempBadge: '72–75 °C',
          description:
            'Взбить порцию в воде 72–75 °C (и при желании в растительном молоке). Оценить смачиваемость, осадок через 5 мин и фиолетовый оттенок.',
          timerSeconds: 5 * 60,
          timerLabel: '05:00',
        },
        {
          id: 'pow_pack',
          num: '05',
          title: 'Барьерная фасовка и герметизация',
          tempBadge: '< 50% RH',
          description:
            'Немедленно расфасовать в металлизированный дой-пак или плотную банку с контролем влагозащиты. Подписать этикеткой 100×70 мм.',
          timerSeconds: null,
        },
      ];
    }

    if (evaluation.productFormat === 'chocolate_butter' && evaluation.temperingProfile) {
      const tp = evaluation.temperingProfile;
      const list: ProtocolStep[] = [
        {
          id: 'cb_bloom',
          num: '01',
          title: 'Spice Blooming в масле Golden FMAD',
          tempBadge: '60 °C · 15 МИН',
          description:
            'Растопить свободное масло Golden FMAD, вмешать липофильные специи (перец, куркуму, имбирь, ишпинго, ахи, копайбу). Настоять 15 минут при 60 °C для мицеллярного раскрытия.',
          timerSeconds: 15 * 60,
          timerLabel: '15:00',
        },
        {
          id: 'cb_grind',
          num: '02',
          title: 'Объединение с пастой 18 µm и панелой',
          tempBadge: 'T ≤ 45 °C',
          description:
            'Влить ароматизированное масло в цельнобобовую пасту FMAD, порционно ввести панелу и соль, вымешать до однородной глянцевой текучести.',
          timerSeconds: 20 * 60,
          timerLabel: '20:00',
        },
      ];
      if (evaluation.hasThermolabileItems) {
        list.push({
          id: 'step_thermo_36',
          num: '03',
          title: 'Низкотемпературный ввод (термолабильный)',
          tempBadge: '36.0–37.0 °C',
          description: 'Остудить массу до 36.0–37.0 °C и вмешать термолабильную навеску без перегрева.',
          timerSeconds: 3 * 60,
          timerLabel: '03:00',
        });
      }
      const nextN = evaluation.hasThermolabileItems ? 4 : 3;
      list.push(
        {
          id: 'cb_silk',
          num: String(nextN).padStart(2, '0'),
          title: `Silk-темперирование (${tp.silkPct}% Silk)`,
          tempBadge: `${tp.seedingTempC} °C`,
          description: `Пред-охладить до ${tp.preCoolingTempC} °C, ввести ${tp.silkPct}% затравки Silk при ${tp.seedingTempC} °C, вымешивать ${tp.mixingMinutes} мин.`,
          timerSeconds: Math.round(tp.mixingMinutes * 60),
          timerLabel: `${String(Math.floor(tp.mixingMinutes)).padStart(2, '0')}:30`,
        },
        {
          id: 'cb_cast',
          num: String(nextN + 1).padStart(2, '0'),
          title: 'Отливка и охлаждение',
          tempBadge: `${tp.castingTempC} °C → ${tp.coolingTunnelTempC}`,
          description: `Отлить при ${tp.castingTempC} °C, охладить в камере ${tp.coolingTunnelTempC} в течение ${tp.coolingMinutes} мин.`,
          timerSeconds: tp.coolingMinutes * 60,
          timerLabel: `${tp.coolingMinutes}:00`,
        },
      );
      return list;
    }

    const list: ProtocolStep[] = [
      {
        id: 'step_crush',
        num: '01',
        title: evaluation.productFormat === 'paste_whole' ? 'Подготовка цельного боба' : 'Дробление крупки',
        tempBadge: 'БЕЗ ПЕРЕГРЕВА',
        description:
          evaluation.productFormat === 'paste_whole'
            ? 'Проверить чистоту и влажность цельных FMAD-бобов (6–8%), импульсно раздробить перед меланжером.'
            : 'Блендер, импульсный режим 15–20 сек до фракции 0.5–1.5 мм без перегрева ядра.',
        timerSeconds: 20,
        timerLabel: '00:20',
      },
      {
        id: 'step_grind',
        num: '02',
        title: 'Помол базы (0% добавленного масла)',
        tempBadge: 'T ≤ 45 °C',
        description:
          'Шаровая мельница / гранитный меланжер. Сначала перетереть основу до текучей массы (20–30 мин), затем порционно ввести подсушенную панелу (< 1.2% влажности) и морскую соль. Довести до дисперсности 18–20 µm.',
        timerSeconds: 25 * 60,
        timerLabel: '25:00',
      },
      {
        id: 'step_aroma',
        num: '03',
        title: 'Сухая ароматизация',
        tempBadge: '43–45 °C',
        description:
          'Удерживая массу при 43–45 °C, вмешать смолотые специи (< 80 µm) и накапать олеорезин копайбы. Вымешивать 5–10 мин до полного смачивания природным маслом ядра.',
        timerSeconds: 7 * 60,
        timerLabel: '07:00',
      },
    ];

    if (evaluation.hasThermolabileItems) {
      list.push({
        id: 'step_thermo_36',
        num: '04',
        title: 'Низкотемпературный ввод (термолабильный)',
        tempBadge: '36.0–37.0 °C',
        description:
          'Ослабить пружины, остудить массу до 36.0–37.0 °C, равномерно вмешать термолабильную навеску за 3 мин без механохимического перегрева.',
        timerSeconds: 3 * 60,
        timerLabel: '03:00',
      });
    }

    const shiftNum = evaluation.hasThermolabileItems ? 5 : 4;
    list.push(
      {
        id: 'step_shear_temper',
        num: String(shiftNum).padStart(2, '0'),
        title: 'Сдвиговое темперирование (БЕЗ Шелка)',
        tempBadge: '31.0–31.5 °C',
        description:
          'Охладить массу до 31.0–31.5 °C. Интенсивное механическое вымешивание (сдвиг) 10–15 мин для разрушения нестабильных кристаллов Форм III–IV и нуклеации стабильной Формы V (β₂). Контроль: паста вязкая, шелковистая, с выраженным глянцем.',
        timerSeconds: 12 * 60,
        timerLabel: '12:00',
      },
      {
        id: 'step_mold_cool',
        num: String(shiftNum + 1).padStart(2, '0'),
        title: 'Свободная формовка и стабилизация',
        tempBadge: '13–15 °C · <55% RH',
        description:
          'Разложить в пищевые контейнеры в компактные монолиты фактического веса (150–1,000 г). Охладить в климатическом шкафу при 13–15 °C в течение 20–25 мин при влажности < 55%.',
        timerSeconds: 22 * 60,
        timerLabel: '22:00',
      },
    );

    return list;
  }, [evaluation.hasThermolabileItems, evaluation.productFormat, evaluation.temperingProfile]);

  // Countdown timer state per step
  const [remainingMap, setRemainingMap] = useState<Record<string, number>>(() =>
    Object.fromEntries(
      protocolSteps.filter((s) => s.timerSeconds !== null).map((s) => [s.id, s.timerSeconds!]),
    ),
  );
  const [runningStepId, setRunningStepId] = useState<string | null>(null);
  const intervalRef = useRef<number | null>(null);

  useEffect(() => {
    if (!runningStepId) {
      if (intervalRef.current !== null) {
        window.clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      return;
    }

    intervalRef.current = window.setInterval(() => {
      setRemainingMap((prev) => {
        const curr = prev[runningStepId] ?? 0;
        if (curr <= 1) {
          playStepDoneAlert();
          setRunningStepId(null);
          return { ...prev, [runningStepId]: 0 };
        }
        return { ...prev, [runningStepId]: curr - 1 };
      });
    }, 1000);

    return () => {
      if (intervalRef.current !== null) {
        window.clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [runningStepId]);

  const toggleStepDone = (stepId: string) => {
    const next = new Set(completedSteps);
    if (next.has(stepId)) next.delete(stepId);
    else next.add(stepId);
    onUpdateProductionLog({
      ...draft.productionLog,
      completedSteps: Array.from(next),
      operatorNotes: notes,
    });
  };

  const handleToggleTimer = (step: ProtocolStep) => {
    if (step.timerSeconds === null) return;
    if (runningStepId === step.id) {
      setRunningStepId(null);
      return;
    }
    setRemainingMap((prev) => ({
      ...prev,
      [step.id]: (prev[step.id] ?? 0) > 0 ? prev[step.id]! : step.timerSeconds!,
    }));
    setRunningStepId(step.id);
  };

  const handleResetTimer = (step: ProtocolStep) => {
    if (step.timerSeconds === null) return;
    if (runningStepId === step.id) setRunningStepId(null);
    setRemainingMap((prev) => ({ ...prev, [step.id]: step.timerSeconds! }));
  };

  const handleFinishBrew = async () => {
    await onCompleteBrew(notes);
    setBrewSavedMsg('✓ Партия отмечена как «Сварено» и сохранена в облачный журнал Lab.');
  };

  return (
    <div className="lab-prod-shell" role="region" aria-label="Режим цеха">
      {/* Top Production Header */}
      <header className="lab-prod-header">
        <button type="button" className="lab-prod-exit mono" onClick={onExit}>
          ← Выйти из цеха
        </button>
        <div className="lab-prod-status-row mono">
          <span className={`lab-wake-pill ${wakeActive ? 'is-on' : ''}`}>
            {wakeActive ? '● Экран активен' : '○ Wake Lock'}
          </span>
          <span className="lab-prod-mass">{Math.round(evaluation.totalMassG)} г</span>
        </div>
      </header>

      <div className="lab-prod-title-bar">
        <span className="lab-card-eyebrow mono">РЕЖИМ ЦЕХА · ПРОТОКОЛ ORO PÚRPURA 2.1</span>
        <h2 className="lab-prod-h2">{draft.name || 'Безымянный замес'}</h2>
      </div>

      {/* 3-Step Phase Bar */}
      <div className="lab-prod-phases" role="tablist" aria-label="Этапы варки">
        <button
          type="button"
          role="tab"
          aria-selected={phase === 'weighing'}
          className={`lab-phase-btn mono ${phase === 'weighing' ? 'is-active' : ''}`}
          onClick={() => setPhase('weighing')}
        >
          <span>А. Навески</span>
          <strong>
            {checkedCount}/{totalCheckable}
          </strong>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={phase === 'protocol'}
          className={`lab-phase-btn mono ${phase === 'protocol' ? 'is-active' : ''}`}
          onClick={() => setPhase('protocol')}
        >
          <span>Б. Протокол</span>
          <strong>
            {completedSteps.size}/{protocolSteps.length}
          </strong>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={phase === 'finish'}
          className={`lab-phase-btn mono ${phase === 'finish' ? 'is-active' : ''}`}
          onClick={() => setPhase('finish')}
        >
          <span>В. Итог</span>
          <strong>{draft.status === 'brewed' ? '✓' : '→'}</strong>
        </button>
      </div>

      <div className="lab-prod-body">
        {/* STEP A: Interactive Weighing Checklist */}
        {phase === 'weighing' && (
          <div className="lab-stack">
            {/* Group 1: Grind */}
            <section className="lab-card">
              <div className="lab-card-eyebrow mono">ГРУППА 1 - В ДРОБЛЕНИЕ И ПОМОЛ (T ≤ 45 °C)</div>

              <button
                type="button"
                className={`lab-weigh-row ${checkedIds.has(baseWeighId) || checkedIds.has('purple_nibs') ? 'is-done' : ''}`}
                onClick={() => toggleWeighCheck(baseWeighId)}
              >
                <span className="lab-weigh-box mono">
                  {checkedIds.has(baseWeighId) || checkedIds.has('purple_nibs') ? '✓' : ''}
                </span>
                <div className="lab-weigh-info">
                  <strong>{evaluation.baseFractionLabelRu}</strong>
                  <small>
                    {evaluation.productFormat === 'powder_blend'
                      ? 'Порошковая фракция FMAD · просеять через сито'
                      : evaluation.baseFractionId === 'purple_whole_paste'
                        ? 'Цельный фиолетовый боб с веллой · ~47% жира'
                        : 'Без веллы · базовая фракция FMAD'}
                  </small>
                </div>
                <span className="lab-weigh-val mono">{evaluation.nibsMassG.toFixed(1)} г</span>
              </button>

              {group1Grind.map((item) => {
                const done = checkedIds.has(item.ingredient.id);
                return (
                  <button
                    key={item.ingredient.id}
                    type="button"
                    className={`lab-weigh-row ${done ? 'is-done' : ''}`}
                    onClick={() => toggleWeighCheck(item.ingredient.id)}
                  >
                    <span className="lab-weigh-box mono">{done ? '✓' : ''}</span>
                    <div className="lab-weigh-info">
                      <strong>{item.ingredient.name_ru}</strong>
                      {item.ingredient.id === 'panela' && (
                        <small>Обязательно подсушена до влажности &lt; 1.2% · вводить порциями</small>
                      )}
                    </div>
                    <span className="lab-weigh-val mono">
                      {item.amountGrams.toFixed(item.ingredient.id === 'panela' ? 1 : 1)} г
                    </span>
                  </button>
                );
              })}
            </section>

            {/* Group 2: Dry Aroma 43-45°C */}
            {group2Aroma.length > 0 && (
              <section className="lab-card">
                <div className="lab-card-eyebrow mono">
                  ГРУППА 2 - В СУХУЮ АРОМАТИЗАЦИЮ (43–45 °C)
                </div>
                <p className="lab-hint" style={{ marginTop: 0 }}>
                  Сухие специи заранее смолоты на ножевой мельнице до &lt; 80 µm.
                </p>

                {group2Aroma.map((item) => {
                  const done = checkedIds.has(item.ingredient.id);
                  const isDrops = item.ingredient.unit_mode === 'drops';
                  return (
                    <button
                      key={item.ingredient.id}
                      type="button"
                      className={`lab-weigh-row ${done ? 'is-done' : ''} ${isDrops ? 'is-drops-highlight' : ''}`}
                      onClick={() => toggleWeighCheck(item.ingredient.id)}
                    >
                      <span className="lab-weigh-box mono">{done ? '✓' : ''}</span>
                      <div className="lab-weigh-info">
                        <strong>{item.ingredient.name_ru}</strong>
                        <small>
                          {isDrops
                            ? `Пипетка · ≈ ${item.amountGrams.toFixed(2)} г (${(item.dropsPerKg ?? 0).toFixed(1)} кап/кг)`
                            : `Доля ${item.weightPct.toFixed(2)}% · измельчить < 80 µm`}
                        </small>
                      </div>
                      <span className={`lab-weigh-val mono ${isDrops ? 'is-drops-big' : ''}`}>
                        {isDrops ? `${item.dropsCount ?? 0} кап` : `${item.amountGrams.toFixed(1)} г`}
                      </span>
                    </button>
                  );
                })}
              </section>
            )}

            {/* Group 3: Conditional Thermolabile 36.0-37.0°C */}
            {group3Thermo.length > 0 && (
              <section className="lab-card lab-thermo-card">
                <div className="lab-card-eyebrow mono">
                  ГРУППА 3 - ТЕРМОЛАБИЛЬНЫЙ ВВОД (СТРОГО 36.0–37.0 °C)
                </div>
                <p className="lab-hint" style={{ marginTop: 0 }}>
                  Ослабьте пружины и остудите массу до 36–37 °C перед закладкой! Точность весов 0.01 г.
                </p>
                {group3Thermo.map((item) => {
                  const done = checkedIds.has(item.ingredient.id);
                  return (
                    <button
                      key={item.ingredient.id}
                      type="button"
                      className={`lab-weigh-row ${done ? 'is-done' : ''}`}
                      onClick={() => toggleWeighCheck(item.ingredient.id)}
                    >
                      <span className="lab-weigh-box mono">{done ? '✓' : ''}</span>
                      <div className="lab-weigh-info">
                        <strong>{item.ingredient.name_ru}</strong>
                        <small>Ввод за 3 мин до темперирования</small>
                      </div>
                      <span className="lab-weigh-val mono">{item.amountGrams.toFixed(2)} г</span>
                    </button>
                  );
                })}
              </section>
            )}

            <button
              type="button"
              className="lab-cta-primary"
              onClick={() => setPhase('protocol')}
            >
              Навески готовы → К тех-протоколу 2.1
            </button>
          </div>
        )}

        {/* STEP B: Interactive Tech Protocol 2.1 with Countdown Timers */}
        {phase === 'protocol' && (
          <div className="lab-stack">
            {protocolSteps.map((step) => {
              const isDone = completedSteps.has(step.id);
              const isRunning = runningStepId === step.id;
              const rem = remainingMap[step.id] ?? step.timerSeconds ?? 0;

              return (
                <article
                  key={step.id}
                  className={`lab-proto-card ${isDone ? 'is-done' : ''} ${isRunning ? 'is-running' : ''}`}
                >
                  <div className="lab-proto-head">
                    <div className="lab-proto-meta mono">
                      <span className="lab-proto-num">ШАГ {step.num}</span>
                      <span className="lab-proto-temp">{step.tempBadge}</span>
                    </div>
                    <button
                      type="button"
                      className={`lab-proto-check mono ${isDone ? 'is-done' : ''}`}
                      onClick={() => toggleStepDone(step.id)}
                    >
                      {isDone ? '✓ Готово' : 'Отметить'}
                    </button>
                  </div>

                  <h3 className="lab-proto-title">{step.title}</h3>
                  <p className="lab-proto-desc">{step.description}</p>

                  {step.timerSeconds !== null && (
                    <div className="lab-timer-bar">
                      <div className="lab-timer-readout mono">{formatTimer(rem)}</div>
                      <div className="lab-timer-actions">
                        <button
                          type="button"
                          className={`lab-timer-btn mono ${isRunning ? 'is-pause' : ''}`}
                          onClick={() => handleToggleTimer(step)}
                        >
                          {isRunning ? '⏸ Пауза' : rem === 0 ? '↻ Повторить' : '▶ Старт'}
                        </button>
                        <button
                          type="button"
                          className="lab-timer-reset mono"
                          onClick={() => handleResetTimer(step)}
                        >
                          Сброс
                        </button>
                      </div>
                    </div>
                  )}
                </article>
              );
            })}

            <button type="button" className="lab-cta-primary" onClick={() => setPhase('finish')}>
              Перейти к завершению варки →
            </button>
          </div>
        )}

        {/* STEP C: Finish Brew & Hand Off to Section 01 */}
        {phase === 'finish' && (
          <div className="lab-stack">
            <section className="lab-card">
              <div className="lab-card-eyebrow mono">ШАГ В // ФИКСАЦИЯ ПАРТИИ</div>
              <h2 className="lab-card-h2">Завершение варки</h2>

              <div className="lab-field" style={{ marginTop: '12px' }}>
                <label htmlFor="lab-op-notes" className="lab-label mono">
                  Заметки оператора по факту варки
                </label>
                <textarea
                  id="lab-op-notes"
                  rows={4}
                  className="lab-input"
                  placeholder="Фактическое время помола, реальная вязкость, блеск при 31.2 °C, вкусовые впечатления от пробы..."
                  value={notes}
                  onChange={(e) => {
                    setNotes(e.target.value);
                    onUpdateProductionLog({
                      ...draft.productionLog,
                      operatorNotes: e.target.value,
                    });
                  }}
                />
              </div>

              {brewSavedMsg && <p className="lab-micro-hint is-ok">{brewSavedMsg}</p>}

              {evaluation.hasPrivateLabOnly && (
                <div className="lab-compliance-block" style={{ marginTop: '12px' }}>
                  <div className="lab-compliance-head mono">⛔ PRIVATE R&amp;D</div>
                  <p>
                    Рецепт содержит закрытый компонент ({evaluation.privateIngredientNamesRu.join(', ')})
                    и сохраняется только во внутренний журнал Lab.
                  </p>
                </div>
              )}

              <div className="lab-final-ctas" style={{ marginTop: '14px' }}>
                {onCompleteAndEvaluate && (
                  <button
                    type="button"
                    className="lab-cta-primary"
                    disabled={saving}
                    onClick={() => void onCompleteAndEvaluate(notes)}
                  >
                    🎙️ Завершить и оценить партию (голос / шкалы) →
                  </button>
                )}

                <button
                  type="button"
                  className="lab-cta-emerald"
                  disabled={saving}
                  onClick={() => void handleFinishBrew()}
                >
                  {saving ? 'Сохраняю...' : '✓ Завершить варку (Статус: Сварено)'}
                </button>

                <button
                  type="button"
                  className="lab-cta-primary"
                  disabled={saving || evaluation.hasPrivateLabOnly}
                  onClick={() => void onExportToSection01()}
                >
                  {evaluation.hasPrivateLabOnly
                    ? '⛔ Передача в Секцию 01 заблокирована'
                    : '🏭 Передать в Секцию 01 - Создать лот и внести веса блоков →'}
                </button>
              </div>
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
