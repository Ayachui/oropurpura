import { useEffect, useRef, useState } from 'react';
import type {
  LabChatMessage,
  LabChatProposedAction,
  LabChatSessionRecord,
  LabCitation,
  LabDraftInput,
  LabEvaluation,
  LabKnowledgeCategory,
} from '../../types/lab';
import { deleteLabChatSessionApi, sendLabChatApi } from '../../utils/labApi';
import { copyOrderText } from '../../utils/whatsapp';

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
  onSaveToKnowledge?: (payload: {
    category: LabKnowledgeCategory;
    title: string;
    summary: string;
    content_md: string;
    tags: string[];
    sources: LabCitation[];
  }) => Promise<void>;
  onSaveToHypothesis?: (payload: {
    title: string;
    statement: string;
    triggerSummary: string;
    citations: LabCitation[];
  }) => Promise<void>;
  onCloseMobile?: () => void;
}

const QUICK_PROMPTS = [
  'Как смягчить терпкость без добавления сахара?',
  'Предложи 2 любознательных A/B-теста для этой партии',
  'Пересчитай рецепт в порошковый бленд FMAD 12%',
  'Что наука говорит про стабильность антоцианов и pH?',
];

function renderInlineMarkdown(text: string): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((seg, i) => {
    if (seg.startsWith('**') && seg.endsWith('**') && seg.length > 4) {
      return <strong key={i}>{seg.slice(2, -2)}</strong>;
    }
    if (seg.startsWith('`') && seg.endsWith('`') && seg.length > 2) {
      return (
        <code key={i} className="lab3-chat-code mono">
          {seg.slice(1, -1)}
        </code>
      );
    }
    return <span key={i}>{seg}</span>;
  });
}

function formatSimpleMarkdown(text: string): React.ReactNode[] {
  const lines = text.split('\n');
  return lines.map((line, idx) => {
    const trimmed = line.trim();
    if (!trimmed) return <div key={idx} style={{ height: 6 }} />;
    if (/^-{3,}$/.test(trimmed) || /^\*{3,}$/.test(trimmed)) {
      return <hr key={idx} className="lab3-chat-hr" />;
    }
    if (/^#{1,4}\s+/.test(trimmed)) {
      return (
        <h4 key={idx} className="lab3-chat-h4">
          {renderInlineMarkdown(trimmed.replace(/^#{1,4}\s+/, ''))}
        </h4>
      );
    }
    if (trimmed.startsWith('• ') || trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
      return (
        <div key={idx} className="lab3-chat-bullet">
          <span>•</span>
          <div>{renderInlineMarkdown(trimmed.slice(2))}</div>
        </div>
      );
    }
    return (
      <p key={idx} className="lab3-chat-p">
        {renderInlineMarkdown(trimmed)}
      </p>
    );
  });
}

function deriveTitleFromMessage(
  msgText: string,
  prevUserText?: string,
  fallback = 'Заметка из диалога',
): string {
  const headingMatch = /^#{1,4}\s+(.+)$/m.exec(msgText);
  if (headingMatch?.[1]) {
    return headingMatch[1].replace(/[*`]/g, '').trim().slice(0, 96);
  }
  if (prevUserText?.trim()) {
    return prevUserText.trim().slice(0, 96);
  }
  const firstLine = msgText
    .split('\n')
    .map((l) => l.replace(/[#*`]/g, '').trim())
    .find((l) => l.length > 6);
  return firstLine ? firstLine.slice(0, 96) : fallback;
}

function deriveSummary(msgText: string): string {
  return msgText
    .replace(/[#*`]/g, '')
    .replace(/^-{3,}$/gm, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 240);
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
  onSaveToKnowledge,
  onSaveToHypothesis,
  onCloseMobile,
}: LabAiChatPanelProps) {
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [useExternalSearch, setUseExternalSearch] = useState(false);
  const [error, setError] = useState('');
  const [dictating, setDictating] = useState(false);
  const [appliedLocalIds, setAppliedLocalIds] = useState<Set<string>>(new Set());
  const [copiedId, setCopiedId] = useState<string>('');
  const [savedKbIds, setSavedKbIds] = useState<Set<string>>(new Set());
  const [savedHypIds, setSavedHypIds] = useState<Set<string>>(new Set());
  const [savingKbId, setSavingKbId] = useState<string>('');
  const [savingHypId, setSavingHypId] = useState<string>('');
  const [savingSessionKb, setSavingSessionKb] = useState(false);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const recogRef = useRef<{ stop: () => void } | null>(null);

  const activeSession = sessions.find((s) => s.id === activeSessionId) ?? null;
  const messages: LabChatMessage[] = activeSession?.messages ?? [];

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages.length, sending]);

  const handleCopyMessage = async (msgId: string, text: string) => {
    const ok = await copyOrderText(text);
    if (ok) {
      setCopiedId(msgId);
      window.setTimeout(() => setCopiedId((prev) => (prev === msgId ? '' : prev)), 2200);
    }
  };

  const handleSaveMsgToKb = async (m: LabChatMessage, idx: number) => {
    if (!onSaveToKnowledge || savingKbId) return;
    const prevUser = idx > 0 && messages[idx - 1]?.role === 'user' ? messages[idx - 1].text : undefined;
    const hasCitations = Boolean(m.citations && m.citations.length > 0);
    setSavingKbId(m.id);
    try {
      await onSaveToKnowledge({
        category: hasCitations ? 'external_paper' : 'experiment_finding',
        title: deriveTitleFromMessage(m.text, prevUser),
        summary: deriveSummary(m.text),
        content_md: prevUser ? `### Вопрос\n${prevUser}\n\n### Разбор лаборатории\n${m.text}` : m.text,
        tags: ['диалог_ии', evaluation.productFormat, ...(hasCitations ? ['источники'] : [])],
        sources: m.citations ?? [],
      });
      setSavedKbIds((prev) => new Set(prev).add(m.id));
    } finally {
      setSavingKbId('');
    }
  };

  const handleSaveMsgToHyp = async (m: LabChatMessage, idx: number) => {
    if (!onSaveToHypothesis || savingHypId) return;
    const prevUser = idx > 0 && messages[idx - 1]?.role === 'user' ? messages[idx - 1].text : undefined;
    setSavingHypId(m.id);
    try {
      await onSaveToHypothesis({
        title: deriveTitleFromMessage(m.text, prevUser, 'Гипотеза из диалога с ИИ'),
        statement: deriveSummary(m.text),
        triggerSummary: prevUser
          ? `Из диалога: «${prevUser.slice(0, 80)}»`
          : 'Сохранено из диалога с ИИ-лабораторией',
        citations: m.citations ?? [],
      });
      setSavedHypIds((prev) => new Set(prev).add(m.id));
    } finally {
      setSavingHypId('');
    }
  };

  const handleArchiveSessionToKb = async () => {
    if (!onSaveToKnowledge || !activeSession || messages.length === 0 || savingSessionKb) return;
    setSavingSessionKb(true);
    try {
      const mergedCitations: LabCitation[] = [];
      const seen = new Set<string>();
      for (const m of messages) {
        for (const c of m.citations ?? []) {
          const k = c.url || c.pmid || c.title;
          if (!seen.has(k)) {
            seen.add(k);
            mergedCitations.push(c);
          }
        }
      }
      const lastAssistant = [...messages].reverse().find((m) => m.role === 'assistant');
      const transcript = messages
        .map((m) => `### ${m.role === 'user' ? 'Вопрос' : 'Лаборатория'}\n${m.text}`)
        .join('\n\n---\n\n');
      await onSaveToKnowledge({
        category: mergedCitations.length > 0 ? 'external_paper' : 'experiment_finding',
        title: `Диалог: ${activeSession.title}`.slice(0, 120),
        summary: lastAssistant ? deriveSummary(lastAssistant.text) : `Архив диалога (${messages.length} сообщ.)`,
        content_md: transcript,
        tags: ['диалог_ии', 'архив_сессии', evaluation.productFormat],
        sources: mergedCitations,
      });
      setSavedKbIds((prev) => new Set(prev).add(`session_${activeSession.id}`));
    } finally {
      setSavingSessionKb(false);
    }
  };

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
            <>
              {onSaveToKnowledge && messages.length > 0 && (
                <button
                  type="button"
                  className="lab3-icon-btn mono"
                  title="Сохранить весь диалог в Библиотеку знаний"
                  disabled={savingSessionKb || savedKbIds.has(`session_${activeSession.id}`)}
                  onClick={() => void handleArchiveSessionToKb()}
                >
                  {savedKbIds.has(`session_${activeSession.id}`) ? '✓' : savingSessionKb ? '…' : '📚'}
                </button>
              )}
              <button
                type="button"
                className="lab3-icon-btn mono"
                title="Удалить диалог"
                onClick={() => void handleDeleteCurrent()}
              >
                🗑
              </button>
            </>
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
          messages.map((m, idx) => {
            const isCopied = copiedId === m.id;
            const isSavedKb = savedKbIds.has(m.id);
            const isSavedHyp = savedHypIds.has(m.id);
            return (
              <div key={m.id} className={`lab3-msg is-${m.role}`}>
                <div className="lab3-msg-head">
                  <span className="lab3-msg-meta mono">
                    {m.role === 'user' ? 'ВЫ' : 'ЛАБОРАТОРИЯ'}
                  </span>
                  <button
                    type="button"
                    className="lab3-msg-mini-btn mono"
                    onClick={() => void handleCopyMessage(m.id, m.text)}
                  >
                    {isCopied ? '✓ Скопировано' : 'Копировать'}
                  </button>
                </div>
                <div className="lab3-msg-body">{formatSimpleMarkdown(m.text)}</div>

                {m.citations && m.citations.length > 0 && (
                  <div className="lab3-citations">
                    <span className="lab3-citations-label mono">ИСТОЧНИКИ</span>
                    {m.citations.map((c, cIdx) => (
                      <a
                        key={`${c.url || c.pmid || cIdx}`}
                        href={c.url || (c.pmid ? `https://pubmed.ncbi.nlm.nih.gov/${c.pmid}/` : '#')}
                        target="_blank"
                        rel="noreferrer"
                        className="lab3-citation-link mono"
                      >
                        ↗ {c.title.slice(0, 68)}
                      </a>
                    ))}
                  </div>
                )}

                {m.role === 'assistant' && (onSaveToKnowledge || onSaveToHypothesis) && (
                  <div className="lab3-msg-actions">
                    {onSaveToKnowledge && (
                      <button
                        type="button"
                        className={`lab3-msg-action-btn mono ${isSavedKb ? 'is-done' : ''}`}
                        disabled={isSavedKb || savingKbId === m.id}
                        onClick={() => void handleSaveMsgToKb(m, idx)}
                      >
                        {isSavedKb
                          ? '✓ В библиотеке'
                          : savingKbId === m.id
                            ? 'Сохраняю…'
                            : '📚 В библиотеку'}
                      </button>
                    )}
                    {onSaveToHypothesis && (
                      <button
                        type="button"
                        className={`lab3-msg-action-btn mono ${isSavedHyp ? 'is-done' : ''}`}
                        disabled={isSavedHyp || savingHypId === m.id}
                        onClick={() => void handleSaveMsgToHyp(m, idx)}
                      >
                        {isSavedHyp
                          ? '✓ В гипотезах'
                          : savingHypId === m.id
                            ? 'Сохраняю…'
                            : '🔬 В гипотезы'}
                      </button>
                    )}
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
            );
          })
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
