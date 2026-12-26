import { useMemo, useState } from 'react';
import type { LabKnowledgeCategory, LabKnowledgeEntry } from '../../types/lab';
import {
  createLabKnowledgeApi,
  deleteLabKnowledgeApi,
  searchLabLiteratureApi,
  type ExternalResearchResult,
} from '../../utils/labApi';

interface LabKnowledgeTabProps {
  entries: LabKnowledgeEntry[];
  onCreated: (e: LabKnowledgeEntry) => void;
  onDeleted: (id: string) => void;
}

const CAT_LABELS: Record<LabKnowledgeCategory, string> = {
  fmad_tech: 'FMAD технология',
  biochemistry: 'Биохимия',
  synergy: 'Синергия',
  rheology: 'Реология и масло',
  powder_physics: 'Физика порошков',
  terroir: 'Терруар Саморы',
  recipe_codex: 'Канон рецептур',
  external_paper: 'Внешняя наука',
  experiment_finding: 'Наши выводы',
};

export function LabKnowledgeTab({ entries, onCreated, onDeleted }: LabKnowledgeTabProps) {
  const [mode, setMode] = useState<'local' | 'external'>('local');
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<LabKnowledgeCategory | 'all'>('all');
  const [selectedId, setSelectedId] = useState<string | null>(entries[0]?.id ?? null);
  const [creating, setCreating] = useState(false);

  // External search
  const [extQuery, setExtQuery] = useState('');
  const [extBusy, setExtBusy] = useState(false);
  const [extResult, setExtResult] = useState<ExternalResearchResult | null>(null);
  const [extError, setExtError] = useState('');

  // Create form
  const [newTitle, setNewTitle] = useState('');
  const [newCat, setNewCat] = useState<LabKnowledgeCategory>('experiment_finding');
  const [newSummary, setNewSummary] = useState('');
  const [newBody, setNewBody] = useState('');
  const [newTags, setNewTags] = useState('');
  const [toast, setToast] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return entries.filter((e) => {
      if (categoryFilter !== 'all' && e.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        e.title.toLowerCase().includes(q) ||
        e.summary.toLowerCase().includes(q) ||
        e.content_md.toLowerCase().includes(q) ||
        e.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [entries, categoryFilter, query]);

  const activeEntry = filtered.find((e) => e.id === selectedId) ?? filtered[0] ?? null;

  const handleCreateEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newBody.trim()) return;
    const res = await createLabKnowledgeApi({
      category: newCat,
      title: newTitle.trim(),
      summary: newSummary.trim() || newBody.trim().slice(0, 180),
      content_md: newBody.trim(),
      tags: newTags.split(',').map((s) => s.trim()).filter(Boolean),
      key_metrics: [],
      sources: [],
      linked_recipe_ids: [],
      confidence: 'working',
    });
    onCreated(res.data);
    setSelectedId(res.data.id);
    setCreating(false);
    setNewTitle('');
    setNewSummary('');
    setNewBody('');
    setNewTags('');
    setToast('✓ Заметка сохранена в библиотеку');
  };

  const handleExternalSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!extQuery.trim()) return;
    setExtBusy(true);
    setExtError('');
    try {
      const res = await searchLabLiteratureApi(extQuery.trim());
      if (res.ok && res.data) {
        setExtResult(res.data);
      } else {
        setExtError(res.error || 'Не удалось выполнить поиск');
      }
    } finally {
      setExtBusy(false);
    }
  };

  const handleSaveExternalBrief = async () => {
    if (!extResult) return;
    const res = await createLabKnowledgeApi({
      category: 'external_paper',
      title: `Обзор литературы: ${extResult.query}`,
      summary: extResult.briefRu.replace(/[#*`]/g, '').slice(0, 260),
      content_md: extResult.briefRu,
      tags: ['PubMed', 'внешняя_наука'],
      key_metrics: [{ label: 'Найдено статей PubMed', value: String(extResult.papers.length) }],
      sources: extResult.citations,
      linked_recipe_ids: [],
      confidence: 'working',
    });
    onCreated(res.data);
    setMode('local');
    setSelectedId(res.data.id);
    setToast('✓ Научный обзор сохранён в нашу библиотеку!');
  };

  return (
    <div className="lab-stack">
      <div className="lab-segmented" role="tablist">
        <button
          type="button"
          className={`lab-seg-btn ${mode === 'local' ? 'is-active' : ''}`}
          onClick={() => setMode('local')}
        >
          📚 Наша библиотека ({entries.length})
        </button>
        <button
          type="button"
          className={`lab-seg-btn ${mode === 'external' ? 'is-active' : ''}`}
          onClick={() => setMode('external')}
        >
          🌐 Поиск внешней науки (PubMed + Google)
        </button>
      </div>

      {toast && <div className="lab3-banner-ok mono">{toast}</div>}

      {mode === 'local' ? (
        <>
          <section className="lab-card">
            <div className="lab3-kb-toolbar">
              <input
                type="search"
                className="lab-input lab3-kb-search"
                placeholder="Поиск по исследованиям, тегам, молекулам..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              <div className="lab3-kb-toolbar-row">
                <select
                  className="lab-input mono lab3-kb-cat-select"
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value as LabKnowledgeCategory | 'all')}
                >
                  <option value="all">Все разделы ({entries.length})</option>
                  {(Object.keys(CAT_LABELS) as LabKnowledgeCategory[]).map((c) => (
                    <option key={c} value={c}>
                      {CAT_LABELS[c]}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  className="lab-btn-primary mono lab3-kb-add-btn"
                  onClick={() => setCreating((v) => !v)}
                >
                  + Запись
                </button>
              </div>
            </div>

            {creating && (
              <form onSubmit={(e) => void handleCreateEntry(e)} className="lab3-inline-form">
                <div className="lab-two-col">
                  <div className="lab-field">
                    <label className="lab-label mono">Заголовок</label>
                    <input className="lab-input" required value={newTitle} onChange={(e) => setNewTitle(e.target.value)} />
                  </div>
                  <div className="lab-field">
                    <label className="lab-label mono">Раздел</label>
                    <select className="lab-input" value={newCat} onChange={(e) => setNewCat(e.target.value as LabKnowledgeCategory)}>
                      {(Object.keys(CAT_LABELS) as LabKnowledgeCategory[]).map((c) => (
                        <option key={c} value={c}>{CAT_LABELS[c]}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="lab-field">
                  <label className="lab-label mono">Краткое резюме</label>
                  <input className="lab-input" value={newSummary} onChange={(e) => setNewSummary(e.target.value)} />
                </div>
                <div className="lab-field">
                  <label className="lab-label mono">Полный текст / наблюдения (Markdown)</label>
                  <textarea rows={5} className="lab-input" required value={newBody} onChange={(e) => setNewBody(e.target.value)} />
                </div>
                <div className="lab-field">
                  <label className="lab-label mono">Теги (через запятую)</label>
                  <input className="lab-input" value={newTags} onChange={(e) => setNewTags(e.target.value)} placeholder="FMAD, порошок, вкус" />
                </div>
                <button type="submit" className="lab-btn-primary mono">Сохранить в библиотеку</button>
              </form>
            )}
          </section>

          <div className="lab3-kb-split">
            <div className="lab3-kb-list">
              {filtered.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`lab3-kb-item ${activeEntry?.id === item.id ? 'is-active' : ''}`}
                  onClick={() => setSelectedId(item.id)}
                >
                  <span className="mono lab3-kb-cat">{CAT_LABELS[item.category]}</span>
                  <strong>{item.title}</strong>
                  <span className="lab3-kb-snip">{item.summary}</span>
                </button>
              ))}
            </div>

            <article className="lab-card lab3-kb-reader">
              {activeEntry ? (
                <>
                  <div className="lab3-eval-head">
                    <span className="lab3-badge mono">{CAT_LABELS[activeEntry.category]}</span>
                    <div className="lab3-row-actions">
                      <button
                        type="button"
                        className="lab3-icon-btn mono"
                        onClick={() => {
                          void navigator.clipboard?.writeText(`${activeEntry.title}\n\n${activeEntry.summary}\n\n${activeEntry.content_md}`);
                          setToast('✓ Скопировано из библиотеки');
                        }}
                      >
                        Копировать
                      </button>
                      {!activeEntry.is_seed && (
                        <button
                          type="button"
                          className="lab3-icon-btn mono"
                          onClick={async () => {
                            await deleteLabKnowledgeApi(activeEntry.id);
                            onDeleted(activeEntry.id);
                          }}
                        >
                          Удалить
                        </button>
                      )}
                    </div>
                  </div>
                  <h2 className="lab-card-h2" style={{ marginTop: 8 }}>{activeEntry.title}</h2>
                  <p className="lab3-kb-summary">{activeEntry.summary}</p>

                  {activeEntry.key_metrics.length > 0 && (
                    <div className="lab3-kb-metrics">
                      {activeEntry.key_metrics.map((m, i) => (
                        <div key={i} className="lab3-kb-metric">
                          <span className="mono">{m.label}</span>
                          <strong>{m.value}</strong>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="lab3-kb-content">
                    {activeEntry.content_md.split('\n').map((line, idx) => {
                      const t = line.trim();
                      if (!t) return <div key={idx} style={{ height: 6 }} />;
                      if (/^-{3,}$/.test(t) || /^\*{3,}$/.test(t)) return <hr key={idx} className="lab3-chat-hr" />;
                      if (/^#{1,4}\s+/.test(t)) return <h3 key={idx}>{t.replace(/^#{1,4}\s+/, '').replace(/\*\*/g, '')}</h3>;
                      const renderSegs = (raw: string) =>
                        raw.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).map((seg, sIdx) => {
                          if (seg.startsWith('**') && seg.endsWith('**') && seg.length > 4) {
                            return <strong key={sIdx}>{seg.slice(2, -2)}</strong>;
                          }
                          if (seg.startsWith('`') && seg.endsWith('`') && seg.length > 2) {
                            return <code key={sIdx} className="lab3-chat-code mono">{seg.slice(1, -1)}</code>;
                          }
                          return <span key={sIdx}>{seg}</span>;
                        });
                      if (t.startsWith('- ') || t.startsWith('• ') || t.startsWith('* ')) {
                        return (
                          <div key={idx} className="lab3-chat-bullet">
                            <span>•</span>
                            <div>{renderSegs(t.slice(2))}</div>
                          </div>
                        );
                      }
                      return <p key={idx}>{renderSegs(t)}</p>;
                    })}
                  </div>

                  {activeEntry.sources.length > 0 && (
                    <div className="lab3-kb-sources">
                      <div className="mono lab-label">Источники</div>
                      {activeEntry.sources.map((s, i) => (
                        <div key={i}>
                          {s.url ? (
                            <a href={s.url} target="_blank" rel="noreferrer" className="lab3-citation-link mono">
                              ↗ {s.title}
                            </a>
                          ) : (
                            <span className="mono" style={{ fontSize: '0.78rem', color: 'var(--lab-muted)' }}>
                              · {s.title}
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </>
              ) : (
                <p className="lab-hint">Выберите исследование слева.</p>
              )}
            </article>
          </div>
        </>
      ) : (
        <section className="lab-card">
          <div className="lab-card-eyebrow mono">PUBMED E-UTILITIES + GOOGLE SEARCH GROUNDING</div>
          <h2 className="lab-card-h2">Поиск свежих научных доказательств</h2>
          <form onSubmit={(e) => void handleExternalSearch(e)} className="lab3-search-form">
            <input
              type="search"
              className="lab-input"
              value={extQuery}
              onChange={(e) => setExtQuery(e.target.value)}
              placeholder="Например: unfermented cocoa anthocyanin pH stability powder"
            />
            <button type="submit" className="lab-btn-primary mono" disabled={extBusy || !extQuery.trim()}>
              {extBusy ? 'Ищу…' : 'Найти →'}
            </button>
          </form>

          {extError && <div className="lab3-ai-error mono" style={{ marginTop: 10 }}>{extError}</div>}

          {extResult && (
            <div style={{ marginTop: 16 }}>
              <div className="lab3-eval-head">
                <strong className="mono">АНАЛИТИЧЕСКИЙ БРИФ ПО «{extResult.query}»</strong>
                <button
                  type="button"
                  className="lab-btn-primary mono"
                  onClick={() => void handleSaveExternalBrief()}
                >
                  📚 Сохранить в нашу библиотеку
                </button>
              </div>
              <pre className="lab3-md-preview" style={{ marginTop: 10 }}>{extResult.briefRu}</pre>

              {extResult.papers.length > 0 && (
                <div className="lab3-list" style={{ marginTop: 12 }}>
                  {extResult.papers.map((p) => (
                    <article key={p.pmid} className="lab3-eval-card">
                      <a href={p.url} target="_blank" rel="noreferrer" className="lab3-paper-link">
                        <strong>{p.title}</strong> ↗
                      </a>
                      <div className="mono lab-hint" style={{ margin: '4px 0' }}>
                        {p.authors} · {p.journal} {p.year} · PMID {p.pmid}
                      </div>
                      {p.snippet && <p className="lab3-eval-note">{p.snippet}</p>}
                    </article>
                  ))}
                </div>
              )}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
