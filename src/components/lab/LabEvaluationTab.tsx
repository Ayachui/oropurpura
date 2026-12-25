import { useRef, useState } from 'react';
import type {
  LabDraftInput,
  LabEvaluation,
  LabEvaluationRecord,
  LabEvaluationScores,
  LabHypothesisRecord,
  LabLiquidType,
  LabRulePatchRecord,
  LabSettings,
} from '../../types/lab';
import {
  createLabEvaluationApi,
  decideLabPatchApi,
  submitLabVoiceEvaluateApi,
} from '../../utils/labApi';

interface LabEvaluationTabProps {
  draft: LabDraftInput;
  evaluation: LabEvaluation;
  evaluations: LabEvaluationRecord[];
  patches: LabRulePatchRecord[];
  onEvaluationSaved: (
    rec: LabEvaluationRecord,
    newPatches: LabRulePatchRecord[],
    newHypotheses: LabHypothesisRecord[],
  ) => void;
  onPatchDecided: (patch: LabRulePatchRecord, nextSettings?: LabSettings) => void;
}

const SCORE_FIELDS: Array<{
  key: keyof LabEvaluationScores;
  labelRu: string;
  lowRu: string;
  highRu: string;
}> = [
  { key: 'overallBalance', labelRu: 'Общий баланс и гармония', lowRu: 'Слабо', highRu: 'Идеал' },
  { key: 'bitternessActual', labelRu: 'Горечь (факт)', lowRu: 'Мягкая', highRu: 'Сильная' },
  { key: 'astringencyActual', labelRu: 'Терпкость (вяжущесть)', lowRu: 'Шёлк', highRu: 'Вяжет' },
  { key: 'acidityActual', labelRu: 'Кислотность (факт)', lowRu: 'Ровная', highRu: 'Яркая' },
  { key: 'sweetnessActual', labelRu: 'Сладость (факт)', lowRu: 'Горько', highRu: 'Сладко' },
  { key: 'textureSolubility', labelRu: 'Текстура / растворимость', lowRu: 'Песок/комки', highRu: 'Бархат' },
  { key: 'colorBeauty', labelRu: 'Цвет и красота подачи', lowRu: 'Тусклый', highRu: 'Рубин/Пурпур' },
  { key: 'bodyEffect', labelRu: 'Эффект и состояние (тело/фокус)', lowRu: 'Слабо', highRu: 'Ясно/Глубоко' },
  { key: 'commercialPotential', labelRu: 'Коммерческий потенциал', lowRu: 'Нишевый', highRu: 'Хит' },
];

const LIQUID_LABELS: Record<LabLiquidType, string> = {
  none_solid: 'Всухую (плитка/паста)',
  water: 'Горячая вода 72–75 °C',
  acidic_water: 'Кислая вода / гибискус / лимон',
  plant_milk: 'Растительное молоко',
  dairy_milk: 'Коровье молоко',
};

export function LabEvaluationTab({
  draft,
  evaluation,
  evaluations,
  patches,
  onEvaluationSaved,
  onPatchDecided,
}: LabEvaluationTabProps) {
  const [subTab, setSubTab] = useState<'evaluate' | 'patches'>('evaluate');
  const [scores, setScores] = useState<LabEvaluationScores>({
    overallBalance: 7.5,
    bitternessActual: evaluation.flavorRadar.bitterness,
    astringencyActual: 4.5,
    acidityActual: evaluation.flavorRadar.acidity,
    sweetnessActual: evaluation.flavorRadar.sweetness,
    textureSolubility: evaluation.flavorRadar.fluiditySilk,
    colorBeauty: 8,
    bodyEffect: 8,
    commercialPotential: 8,
  });
  const [liquidTested, setLiquidTested] = useState<LabLiquidType>(
    evaluation.productFormat === 'powder_blend' ? 'water' : 'none_solid',
  );
  const [notes, setNotes] = useState('');
  const [voiceTranscript, setVoiceTranscript] = useState('');
  const [aiSummary, setAiSummary] = useState('');
  const [recording, setRecording] = useState(false);
  const [parsing, setParsing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [decidingId, setDecidingId] = useState<string>('');
  const [feedback, setFeedback] = useState('');
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const pendingPatchesCount = patches.filter((p) => p.status === 'pending').length;

  const applyParsedVoice = (parsed: {
    transcript: string;
    scores: Record<string, number>;
    liquid_tested?: string;
    operator_notes: string;
    ai_summary: string;
  }) => {
    setVoiceTranscript(parsed.transcript || '');
    setAiSummary(parsed.ai_summary || '');
    setNotes((prev) => parsed.operator_notes || prev || parsed.transcript || '');
    if (
      parsed.liquid_tested &&
      parsed.liquid_tested in LIQUID_LABELS
    ) {
      setLiquidTested(parsed.liquid_tested as LabLiquidType);
    }
    setScores((prev) => ({
      overallBalance: Number(parsed.scores.overallBalance ?? prev.overallBalance),
      bitternessActual: Number(parsed.scores.bitternessActual ?? prev.bitternessActual),
      astringencyActual: Number(parsed.scores.astringencyActual ?? prev.astringencyActual),
      acidityActual: Number(parsed.scores.acidityActual ?? prev.acidityActual),
      sweetnessActual: Number(parsed.scores.sweetnessActual ?? prev.sweetnessActual),
      textureSolubility: Number(parsed.scores.textureSolubility ?? prev.textureSolubility),
      colorBeauty: Number(parsed.scores.colorBeauty ?? prev.colorBeauty),
      bodyEffect: Number(parsed.scores.bodyEffect ?? prev.bodyEffect),
      commercialPotential: Number(parsed.scores.commercialPotential ?? prev.commercialPotential),
    }));
  };

  const toggleRecording = async () => {
    setFeedback('');
    if (recording && recorderRef.current) {
      recorderRef.current.stop();
      setRecording(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      chunksRef.current = [];
      const mr = new MediaRecorder(stream);
      mr.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      mr.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, { type: mr.mimeType || 'audio/webm' });
        if (blob.size < 400) return;
        setParsing(true);
        try {
          const res = await submitLabVoiceEvaluateApi({
            audioBlob: blob,
            recipeId: draft.id || '',
            recipeName: draft.name,
            productFormat: evaluation.productFormat,
            predictedRadar: evaluation.flavorRadar as unknown as Record<string, number>,
            recipeContext: {
              cacaoPct: evaluation.cacaoPct,
              items: evaluation.evaluatedItems.map((i) => ({
                id: i.ingredient.id,
                pct: i.weightPct,
              })),
            },
          });
          if (res.ok && res.parsed) {
            applyParsedVoice(res.parsed);
            setFeedback('✓ Голос разобран в 9 шкал оценки! Проверьте и нажмите «Сохранить».');
          } else {
            setFeedback(`⚠ ${res.error || 'Не удалось разобрать аудио'}`);
          }
        } finally {
          setParsing(false);
        }
      };
      recorderRef.current = mr;
      mr.start();
      setRecording(true);
    } catch {
      setFeedback('Нет доступа к микрофону — можно просто написать отзыв текстом и нажать «Разобрать ИИ».');
    }
  };

  const handleAnalyzeTextNote = async () => {
    if (!notes.trim()) return;
    setParsing(true);
    setFeedback('');
    try {
      const res = await submitLabVoiceEvaluateApi({
        text: notes,
        recipeId: draft.id || '',
        recipeName: draft.name,
        productFormat: evaluation.productFormat,
        predictedRadar: evaluation.flavorRadar as unknown as Record<string, number>,
        recipeContext: {
          cacaoPct: evaluation.cacaoPct,
          items: evaluation.evaluatedItems.map((i) => ({
            id: i.ingredient.id,
            pct: i.weightPct,
          })),
        },
      });
      if (res.ok && res.parsed) {
        applyParsedVoice(res.parsed);
        setFeedback('✓ Текстовый отзыв разобран в оценки.');
      } else {
        setFeedback(`⚠ ${res.error || 'Не удалось разобрать текст'}`);
      }
    } finally {
      setParsing(false);
    }
  };

  const handleSaveEvaluation = async () => {
    setSaving(true);
    setFeedback('');
    try {
      const res = await createLabEvaluationApi({
        recipe_id: draft.id || '',
        recipe_name: draft.name,
        product_format: evaluation.productFormat,
        almacen_batch_id: draft.almacenBatchId,
        scores,
        predicted_radar: evaluation.flavorRadar,
        liquid_tested: liquidTested,
        voice_transcript: voiceTranscript || undefined,
        operator_notes: notes,
        ai_summary: aiSummary || undefined,
      });
      if (res.ok && res.evaluation) {
        const pCount = res.suggestedPatches?.length ?? 0;
        const hCount = res.suggestedHypotheses?.length ?? 0;
        onEvaluationSaved(
          res.evaluation,
          res.suggestedPatches ?? [],
          res.suggestedHypotheses ?? [],
        );
        setFeedback(
          `✓ Оценка сохранена! Предложено патчей: ${pCount}, новых гипотез: ${hCount}.`,
        );
        if (pCount > 0) setSubTab('patches');
      } else {
        setFeedback(`⚠ ${res.error || 'Ошибка сохранения оценки'}`);
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDecidePatch = async (id: string, decision: 'approve' | 'reject' | 'revert') => {
    setDecidingId(id);
    setFeedback('');
    try {
      const res = await decideLabPatchApi(id, decision);
      if (res.ok && res.patch) {
        onPatchDecided(res.patch, res.settings);
        setFeedback(
          decision === 'approve'
            ? '✓ Патч применён к движку расчёта!'
            : decision === 'revert'
              ? '↩ Патч откачен к прежним значениям.'
              : 'Патч отклонён.',
        );
      } else {
        setFeedback(`⚠ ${res.error || 'Ошибка обновления патча'}`);
      }
    } finally {
      setDecidingId('');
    }
  };

  const deltaLabel = (actual: number, pred: number) => {
    const d = Math.round((actual - pred) * 10) / 10;
    if (Math.abs(d) < 0.2) return null;
    const tone = Math.abs(d) >= 2 ? 'is-ruby' : 'is-ochre';
    return (
      <span className={`lab3-delta-chip mono ${tone}`}>
        Δ {d > 0 ? `+${d}` : d} к прогнозу
      </span>
    );
  };

  return (
    <div className="lab-stack">
      <div className="lab-segmented" role="tablist">
        <button
          type="button"
          className={`lab-seg-btn ${subTab === 'evaluate' ? 'is-active' : ''}`}
          onClick={() => setSubTab('evaluate')}
        >
          🎙️ Оценка партии ({evaluations.length})
        </button>
        <button
          type="button"
          className={`lab-seg-btn ${subTab === 'patches' ? 'is-active' : ''}`}
          onClick={() => setSubTab('patches')}
        >
          🧠 Патчи самообучения {pendingPatchesCount > 0 ? `(${pendingPatchesCount} новых)` : ''}
        </button>
      </div>

      {feedback && <div className="lab3-banner-ok mono">{feedback}</div>}

      {subTab === 'evaluate' ? (
        <>
          <section className="lab-card">
            <div className="lab-card-eyebrow mono">ГОЛОС + 9 ШКАЛ · СРАВНЕНИЕ С ПРОГНОЗОМ</div>
            <h2 className="lab-card-h2">Оценить «{draft.name || 'партию'}»</h2>

            <div className="lab3-voice-box">
              <button
                type="button"
                className={`lab3-mic-btn mono ${recording ? 'is-recording' : ''}`}
                disabled={parsing}
                onClick={() => void toggleRecording()}
              >
                {recording ? '⏹ Остановить и разобрать' : parsing ? '⏳ Разбираю голос…' : '🎙️ Надиктовать отзыв голосом'}
              </button>
              <span className="lab-hint" style={{ margin: 0 }}>
                Скажите свободно: <em>«Вышло слишком вязко на 40 минуте, горечь мягче прогноза, но цвет рубиновый огонь, добавили 0.2% соли»</em>
              </span>
            </div>

            <div className="lab-field" style={{ marginTop: 12 }}>
              <label className="lab-label mono">Свободная заметка / транскрипт</label>
              <textarea
                rows={3}
                className="lab-input"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Опишите вкус, аромат, текстуру, цвет напитка и эффект..."
              />
              <div style={{ marginTop: 6 }}>
                <button
                  type="button"
                  className="lab-btn-secondary mono"
                  disabled={parsing || !notes.trim()}
                  onClick={() => void handleAnalyzeTextNote()}
                >
                  ✨ Разобрать текст в шкалы (ИИ)
                </button>
              </div>
            </div>

            {aiSummary && (
              <div className="lab3-ai-summary-box">
                <strong className="mono">РЕЗЮМЕ ИИ:</strong> {aiSummary}
              </div>
            )}

            <div className="lab-field" style={{ marginTop: 12 }}>
              <label className="lab-label mono">Среда дегустации</label>
              <select
                className="lab-input"
                value={liquidTested}
                onChange={(e) => setLiquidTested(e.target.value as LabLiquidType)}
              >
                {(Object.keys(LIQUID_LABELS) as LabLiquidType[]).map((k) => (
                  <option key={k} value={k}>
                    {LIQUID_LABELS[k]}
                  </option>
                ))}
              </select>
            </div>

            <div className="lab3-score-grid">
              {SCORE_FIELDS.map((f) => {
                const pred =
                  f.key === 'bitternessActual'
                    ? evaluation.flavorRadar.bitterness
                    : f.key === 'acidityActual'
                      ? evaluation.flavorRadar.acidity
                      : f.key === 'sweetnessActual'
                        ? evaluation.flavorRadar.sweetness
                        : f.key === 'textureSolubility'
                          ? evaluation.flavorRadar.fluiditySilk
                          : null;
                return (
                  <div key={f.key} className="lab3-score-row">
                    <div className="lab3-score-head">
                      <span>{f.labelRu}</span>
                      <div className="lab3-score-right">
                        {pred !== null && deltaLabel(scores[f.key], pred)}
                        <strong className="mono">{scores[f.key].toFixed(1)}/10</strong>
                      </div>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={10}
                      step={0.5}
                      value={scores[f.key]}
                      onChange={(e) =>
                        setScores((prev) => ({ ...prev, [f.key]: Number(e.target.value) }))
                      }
                      className="lab-slider"
                    />
                    <div className="lab3-score-ends mono">
                      <span>{f.lowRu}</span>
                      {pred !== null && <span>Прогноз: {pred.toFixed(1)}</span>}
                      <span>{f.highRu}</span>
                    </div>
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              className="lab-cta-emerald"
              style={{ marginTop: 16 }}
              disabled={saving}
              onClick={() => void handleSaveEvaluation()}
            >
              {saving ? 'Сохраняю и анализирую дельты…' : '✓ Сохранить оценку и проверить патчи обучения'}
            </button>
          </section>

          <section className="lab-card">
            <div className="lab-card-eyebrow mono">ИСТОРИЯ ДЕГУСТАЦИЙ</div>
            <h2 className="lab-card-h2">Прошлые оценки</h2>
            {evaluations.length === 0 ? (
              <p className="lab-hint">Пока нет сохранённых дегустаций. Запишите первую выше — система начнёт учиться на ваших фактах.</p>
            ) : (
              <div className="lab3-list">
                {evaluations.map((ev) => (
                  <article key={ev.id} className="lab3-eval-card">
                    <div className="lab3-eval-head">
                      <strong>{ev.recipe_name}</strong>
                      <span className="lab3-badge mono">Баланс {ev.scores.overallBalance}/10</span>
                    </div>
                    <div className="lab3-eval-meta mono">
                      <span>{new Date(ev.evaluated_at).toLocaleDateString('ru-RU')}</span>
                      <span>· {ev.product_format}</span>
                      <span>· Цвет {ev.scores.colorBeauty}/10</span>
                      <span>· Терпк. {ev.scores.astringencyActual}/10</span>
                      <span>· Эффект {ev.scores.bodyEffect}/10</span>
                    </div>
                    {ev.operator_notes && <p className="lab3-eval-note">{ev.operator_notes}</p>}
                    {ev.deltas && (
                      <div className="lab3-eval-deltas mono">
                        Δ горечь {ev.deltas.bitterness >= 0 ? '+' : ''}{ev.deltas.bitterness} · Δ сладость {ev.deltas.sweetness >= 0 ? '+' : ''}{ev.deltas.sweetness} · Δ кислот. {ev.deltas.acidity >= 0 ? '+' : ''}{ev.deltas.acidity} · Δ текст. {ev.deltas.texture >= 0 ? '+' : ''}{ev.deltas.texture}
                      </div>
                    )}
                  </article>
                ))}
              </div>
            )}
          </section>
        </>
      ) : (
        <section className="lab-card">
          <div className="lab-card-eyebrow mono">САМООБУЧЕНИЕ · КОНТРОЛЬ ЧЕЛОВЕКОМ (1 КЛИК)</div>
          <h2 className="lab-card-h2">Предложенные изменения правил и калибровок</h2>
          <p className="lab-hint">
            Система никогда не меняет формулы втайне. Когда дегустации расходятся с прогнозом, она предлагает патч — вы подтверждаете, отклоняете или откатываете его в 1 клик.
          </p>

          {patches.length === 0 ? (
            <p className="lab-hint">Пока нет патчей. Оцените сваренную партию или попросите ИИ предложить калибровку.</p>
          ) : (
            <div className="lab3-list">
              {patches.map((p) => (
                <article key={p.id} className={`lab3-patch-card is-${p.status}`}>
                  <div className="lab3-eval-head">
                    <strong>{p.title}</strong>
                    <span className={`lab3-status-pill mono is-${p.status}`}>
                      {p.status === 'pending'
                        ? 'Ожидает'
                        : p.status === 'approved'
                          ? 'Активно'
                          : p.status === 'reverted'
                            ? 'Откачено'
                            : 'Отклонено'}
                    </span>
                  </div>
                  <p style={{ margin: '6px 0', fontSize: '0.9rem' }}>{p.rationale}</p>
                  {p.evidence_summary && (
                    <div className="lab-hint" style={{ margin: '4px 0' }}>
                      Основание: {p.evidence_summary}
                    </div>
                  )}
                  <div className="lab3-patch-payload mono">
                    Цель: {p.target_type} → {p.target_id} · {JSON.stringify(p.payload)}
                  </div>

                  <div className="lab3-row-actions" style={{ marginTop: 10 }}>
                    {p.status === 'pending' && (
                      <>
                        <button
                          type="button"
                          className="lab-btn-primary mono"
                          disabled={decidingId === p.id}
                          onClick={() => void handleDecidePatch(p.id, 'approve')}
                        >
                          ✓ Применить патч
                        </button>
                        <button
                          type="button"
                          className="lab-btn-secondary mono"
                          disabled={decidingId === p.id}
                          onClick={() => void handleDecidePatch(p.id, 'reject')}
                        >
                          Отклонить
                        </button>
                      </>
                    )}
                    {p.status === 'approved' && (
                      <button
                        type="button"
                        className="lab-btn-secondary mono"
                        disabled={decidingId === p.id}
                        onClick={() => void handleDecidePatch(p.id, 'revert')}
                      >
                        ↩ Откатить
                      </button>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
