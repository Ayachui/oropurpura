import { useEffect, useRef, useState } from 'react';
import type {
  LabChatMessage,
  LabChatProposedAction,
  LabChatSessionRecord,
  LabDraftInput,
  LabEvaluation,
} from '../../types/lab';
import { deleteLabChatSessionApi, sendLabChatApi } from '../../utils/labApi';

interface LabAiChatPanelProps {
  sessions: LabChatSessionRecord[];
  activeSessionId: string | null;
  draft: LabDraftInput;
  evaluation: LabEvaluation;
  almacenLotContext?: Record<string, unknown> | null;
  onSelectSession: (id: string | null) => void;
  onSessionUpdated: (session: LabChatSessionRecord) => void;
  onSessionDeleted: (id: string) => void;
  onApplyProposedAction: (action: LabChatProposedAction, sessionId: string, messageId: string) => Promise<void>;
  onCloseMobile?: () => void;
}

const QUICK_PROMPTS = [
  'Как смягчить терпкость без добавления сахара?',
  'Предложи 2 любознательных A/B-теста для этой партии',
  'Пересчитай рецепт в порошковый бленд FMAD 12%',
  'Что наука говорит про стабильность антоцианов и pH?',
];

function formatSimpleMarkdown(text: string): React.ReactNode[] {
  const lines = text.split('\n');
  return lines.map((line, idx) => {
    const trimmed = line.trim();
    if (!trimmed) return <div key={idx} style={{ height: 6 }} />;
    const parts = trimmed.split(/(\*\*[^*]+\*\*)/g).map((seg, i) =>
      seg.startsWith('**') && seg.endsWith('**') ? (
        <strong key={i}>{seg.slice(2, -2)}</strong>
      ) : (
        <span key={i}>{seg}</span>
      ),
    );
    if (trimmed.startsWith('### ')) {
      return (
        <h4 key={idx} className="lab3-chat-h4">
          {trimmed.slice(4)}
        </h4>
      );
    }
    if (trimmed.startsWith('• ') || trimmed.startsWith('- ')) {
      return (
        <div key={idx} className="lab3-chat-bullet">
          • {trimmed.slice(2)}
        </div>
      );
    }
    return (
      <p key={idx} className="lab3-chat-p">
        {parts}
      </p>
    );
  });
}

export function LabAiChatPanel({
  sessions,
  activeSessionId,
  draft,
  evaluation,
  almacenLotContext,
  onSelectSession,
  onSessionUpdated,
  onSessionDeleted,
  onApplyProposedAction,
  onCloseMobile,
}: LabAiChatPanelProps) {
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [useExternalSearch, setUseExternalSearch] = useState(false);
  const [error, setError] = useState('');
  const [dictating, setDictating] = useState(false);
  const [appliedLocalIds, setAppliedLocalIds] = useState<Set<string>>(new Set());
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const recogRef = useRef<{ stop: () => void } | null>(null);

  const activeSession = sessions.find((s) => s.id === activeSessionId) ?? null;
  const messages: LabChatMessage[] = activeSession?.messages ?? [];

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages.length, sending]);

  const handleSend = async (overrideText?: string) => {
    const text = (overrideText ?? input).trim();
    if (!text || sending) return;
    setError('');
    if (!overrideText) setInput('');
    setSending(true);
    try {
      const res = await sendLabChatApi({
        sessionId: activeSession?.id,
        message: text,
        recipeId: draft.id ?? null,
        recipeContext: {
          name: draft.name,
          productFormat: evaluation.productFormat,
          baseFractionId: evaluation.baseFractionId,
          cacaoPct: evaluation.cacaoPct,
          totalMassG: evaluation.totalMassG,
          servingSizeG: evaluation.servingSizeG,
          nibsSensory: draft.nibsSensory,
          items: evaluation.evaluatedItems.map((i) => ({
            ingredientId: i.ingredient.id,
            name: i.ingredient.name_ru,
            weightPct: i.weightPct,
            amountGrams: i.amountGrams,
            dropsCount: i.dropsCount,
          })),
        },
        evaluationContext: {
          synergyIndex: evaluation.synergyIndex,
          flavorRadar: evaluation.flavorRadar,
          rheologyZone: evaluation.rheologyZone,
          totalFatPct: evaluation.totalFatPct,
          cogsPerKgUsd: evaluation.economics.cogsPerKgUsd,
          bioavailability: evaluation.bioavailability,
          powderMetrics: evaluation.powderMetrics
            ? {
                wettabilityScore: evaluation.powderMetrics.wettabilityScore,
                cakingRisk: evaluation.powderMetrics.cakingRisk,
                sedimentRisk: evaluation.powderMetrics.sedimentRisk,
                activeConcentrationFactor: evaluation.powderMetrics.activeConcentrationFactor,
              }
            : null,
          warnings: evaluation.warnings.map((w) => w.title),
        },
        almacenLotContext: almacenLotContext ?? null,
        useExternalSearch,
      });
      if (res.ok && res.session) {
        onSessionUpdated(res.session);
        onSelectSession(res.session.id);
      } else {
        setError(res.error || 'Не удалось получить ответ ИИ-партнёра');
        if (!overrideText) setInput(text);
      }
    } finally {
      setSending(false);
    }
  };

  const toggleVoiceInput = () => {
    if (dictating && recogRef.current) {
      recogRef.current.stop();
      setDictating(false);
      return;
    }
    const w = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        continuous: boolean;
        interimResults: boolean;
        onresult: (e: { results: ArrayLike<{ 0: { transcript: string } }> }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
        stop: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        continuous: boolean;
        interimResults: boolean;
        onresult: (e: { results: ArrayLike<{ 0: { transcript: string } }> }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
        stop: () => void;
      };
    };
    const SR = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!SR) {
      setError('Голосовая диктовка не поддерживается этим браузером — используйте запись во вкладке «Оценка».');
      return;
    }
    const recog = new SR();
    recog.lang = 'ru-RU';
    recog.continuous = false;
    recog.interimResults = false;
    recog.onresult = (event) => {
      const text = event.results[0]?.[0]?.transcript?.trim();
      if (text) setInput((prev) => (prev ? `${prev} ${text}` : text));
    };
    recog.onerror = () => setDictating(false);
    recog.onend = () => setDictating(false);
    recogRef.current = recog;
    setDictating(true);
    recog.start();
  };

  const handleActionClick = async (action: LabChatProposedAction, msgId: string) => {
    if (!activeSession) return;
    await onApplyProposedAction(action, activeSession.id, msgId);
    setAppliedLocalIds((prev) => {
      const next = new Set(prev);
      next.add(action.id);
      return next;
    });
  };

  const handleDeleteCurrent = async () => {
    if (!activeSession) return;
    await deleteLabChatSessionApi(activeSession.id);
    onSessionDeleted(activeSession.id);
    onSelectSession(null);
  };

  return (
    <aside className="lab3-ai-panel" aria-label="ИИ-собеседник и со-исследователь">
      <div className="lab3-ai-head">
        <div>
          <span className="lab-card-eyebrow mono">СО-ИССЛЕДОВАТЕЛЬ · ИИ</span>
          <h3 className="lab3-ai-title">Диалог с лабораторией</h3>
        </div>
        <div className="lab3-ai-head-actions">
          <button
            type="button"
            className="lab3-icon-btn mono"
            title="Новый диалог"
            onClick={() => onSelectSession(null)}
          >
            + Новый
          </button>
          {onCloseMobile && (
            <button
              type="button"
              className="lab3-icon-btn mono"
              onClick={onCloseMobile}
            >
              ✕
            </button>
          )}
        </div>
      </div>

      {/* Session selector */}
      {sessions.length > 0 && (
        <div className="lab3-ai-session-bar">
          <select
            className="lab-input mono lab3-session-select"
            value={activeSessionId || ''}
            onChange={(e) => onSelectSession(e.target.value || null)}
            aria-label="Выбрать диалог"
          >
            <option value="">— Новый диалог —</option>
            {sessions.map((s) => (
              <option key={s.id} value={s.id}>
                {s.title}
              </option>
            ))}
          </select>
          {activeSession && (
            <button
              type="button"
              className="lab3-icon-btn mono"
              title="Удалить диалог"
              onClick={() => void handleDeleteCurrent()}
            >
              🗑
            </button>
          )}
        </div>
      )}

      {/* Context Pill */}
      <div className="lab3-ai-context mono">
        <span>Видит: «{(draft.name || 'черновик').slice(0, 26)}»</span>
        <span>· {evaluation.cacaoPct.toFixed(0)}%</span>
        <span>· Син. {evaluation.synergyIndex}</span>
      </div>

      {/* Messages */}
      <div ref={scrollRef} className="lab3-ai-messages">
        {messages.length === 0 ? (
          <div className="lab3-ai-empty">
            <p className="lab3-ai-empty-lead">
              Думаем вместе над <strong>пользой, красотой, синергией и вкусом</strong>. Спросите свободно или выберите идею:
            </p>
            <div className="lab3-quick-prompts">
              {QUICK_PROMPTS.map((q) => (
                <button
                  key={q}
                  type="button"
                  className="lab3-quick-chip"
                  onClick={() => void handleSend(q)}
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((m) => (
            <div key={m.id} className={`lab3-msg is-${m.role}`}>
              <div className="lab3-msg-meta mono">
                {m.role === 'user' ? 'ВЫ' : 'ЛАБОРАТОРИЯ'}
              </div>
              <div className="lab3-msg-body">{formatSimpleMarkdown(m.text)}</div>

              {m.citations && m.citations.length > 0 && (
                <div className="lab3-citations">
                  {m.citations.map((c, idx) => (
                    <a
                      key={`${c.url || c.pmid || idx}`}
                      href={c.url || (c.pmid ? `https://pubmed.ncbi.nlm.nih.gov/${c.pmid}/` : '#')}
                      target="_blank"
                      rel="noreferrer"
                      className="lab3-citation-link mono"
                    >
                      ↗ {c.title.slice(0, 62)}
                    </a>
                  ))}
                </div>
              )}

              {m.proposed_actions && m.proposed_actions.length > 0 && (
                <div className="lab3-actions-list">
                  {m.proposed_actions.map((act) => {
                    const isApplied =
                      appliedLocalIds.has(act.id) ||
                      (m.applied_action_ids?.includes(act.id) ?? false);
                    return (
                      <div key={act.id} className="lab3-action-card">
                        <div className="lab3-action-summary">{act.summary || act.label}</div>
                        <button
                          type="button"
                          disabled={isApplied}
                          className={`lab3-action-btn mono ${isApplied ? 'is-applied' : ''}`}
                          onClick={() => void handleActionClick(act, m.id)}
                        >
                          {isApplied ? '✓ Применено' : `→ ${act.label}`}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ))
        )}
        {sending && (
          <div className="lab3-msg is-assistant">
            <div className="lab3-msg-meta mono">ЛАБОРАТОРИЯ</div>
            <div className="lab3-msg-body lab3-thinking">
              Думаю над формулой и синергией{useExternalSearch ? ' (с поиском PubMed и Google)' : ''}...
            </div>
          </div>
        )}
      </div>

      {error && <div className="lab3-ai-error mono">{error}</div>}

      {/* Composer */}
      <div className="lab3-ai-composer">
        <label className="lab3-search-toggle mono">
          <input
            type="checkbox"
            checked={useExternalSearch}
            onChange={(e) => setUseExternalSearch(e.target.checked)}
          />
          <span>🌐 Подключить внешнюю науку (PubMed + Google)</span>
        </label>

        <div className="lab3-composer-row">
          <textarea
            rows={2}
            className="lab-input lab3-chat-input"
            placeholder="Спросите свободно: «а что если добавить 0.8% гибискуса в порошок?»"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                void handleSend();
              }
            }}
          />
        </div>
        <div className="lab3-composer-btns">
          <button
            type="button"
            className={`lab3-voice-btn mono ${dictating ? 'is-recording' : ''}`}
            onClick={toggleVoiceInput}
            title="Голосовой ввод (RU)"
          >
            {dictating ? '● Слушаю…' : '🎙️ Голос'}
          </button>
          <button
            type="button"
            className="lab-btn-primary mono"
            disabled={sending || !input.trim()}
            onClick={() => void handleSend()}
          >
            Отправить →
          </button>
        </div>
      </div>
    </aside>
  );
}
