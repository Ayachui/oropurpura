import { useMemo, useState } from 'react';
import type {
  LabHypothesisRecord,
  LabHypothesisStatus,
  LabKnowledgeEntry,
  LabPillarTag,
} from '../../types/lab';
import {
  createLabHypothesisApi,
  createLabKnowledgeApi,
  deleteLabHypothesisApi,
  updateLabHypothesisApi,
} from '../../utils/labApi';

interface LabHypothesesTabProps {
  hypotheses: LabHypothesisRecord[];
  proposing: boolean;
  onProposeNow: () => Promise<void>;
  onHypothesisCreated: (h: LabHypothesisRecord) => void;
  onHypothesisUpdated: (h: LabHypothesisRecord) => void;
  onHypothesisDeleted: (id: string) => void;
  onKnowledgeCreated: (k: LabKnowledgeEntry) => void;
}

const PILLAR_META: Record<LabPillarTag, { labelRu: string; cls: string }> = {
  benefit: { labelRu: 'Польза', cls: 'is-emerald' },
  beauty: { labelRu: 'Красота', cls: 'is-purple' },
  synergy: { labelRu: 'Синергия', cls: 'is-ochre' },
  flavor: { labelRu: 'Вкус', cls: 'is-ruby' },
};

const STATUS_LABELS: Record<LabHypothesisStatus, string> = {
  proposed: 'Предложено',
  planned: 'В плане',
  running: 'В работе',
  validated: 'Подтверждено',
  rejected: 'Отклонено',
  archived: 'Архив',
};

export function LabHypothesesTab({
  hypotheses,
  proposing,
  onProposeNow,
  onHypothesisCreated,
  onHypothesisUpdated,
  onHypothesisDeleted,
  onKnowledgeCreated,
}: LabHypothesesTabProps) {
  const [statusFilter, setStatusFilter] = useState<LabHypothesisStatus | 'all'>('all');
  const [pillarFilter, setPillarFilter] = useState<LabPillarTag | 'all'>('all');
  const [creatingOpen, setCreatingOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [statement, setStatement] = useState('');
  const [controlSpec, setControlSpec] = useState('');
  const [variantSpec, setVariantSpec] = useState('');
  const [expected, setExpected] = useState('');
  const [pillars, setPillars] = useState<LabPillarTag[]>(['flavor', 'synergy']);
  const [conclusionDrafts, setConclusionDrafts] = useState<Record<string, string>>({});
  const [toast, setToast] = useState('');

  const filtered = useMemo(() => {
    return hypotheses.filter((h) => {
      if (statusFilter !== 'all' && h.status !== statusFilter) return false;
      if (pillarFilter !== 'all' && !h.pillar_tags.includes(pillarFilter)) return false;
      return true;
    });
  }, [hypotheses, statusFilter, pillarFilter]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const res = await createLabHypothesisApi({
      title: title.trim(),
      pillar_tags: pillars.length > 0 ? pillars : ['synergy'],
      status: 'planned',
      trigger_source: 'manual',
      trigger_summary: 'Создано вручную',
      hypothesis_statement: statement.trim(),
      control_spec: controlSpec.trim(),
      variant_spec: variantSpec.trim(),
      metrics_to_measure: ['Баланс (1–10)', 'Вкус', 'Красота', 'Эффект'],
      expected_outcome: expected.trim(),
    });
    onHypothesisCreated(res.data);
    setTitle('');
    setStatement('');
    setControlSpec('');
    setVariantSpec('');
    setExpected('');
    setCreatingOpen(false);
    setToast('✓ Гипотеза добавлена в бэклог');
  };

  const handleStatusChange = async (h: LabHypothesisRecord, nextStatus: LabHypothesisStatus) => {
    const conclusion = conclusionDrafts[h.id] ?? h.conclusion;
    const res = await updateLabHypothesisApi(h.id, { status: nextStatus, conclusion }, h);
    onHypothesisUpdated(res.data);
  };

  const handlePromoteToKnowledge = async (h: LabHypothesisRecord) => {
    const conclusion = (conclusionDrafts[h.id] ?? h.conclusion ?? '').trim();
    const res = await createLabKnowledgeApi({
      category: 'experiment_finding',
      title: `Вывод эксперимента: ${h.title}`,
      summary: conclusion || h.expected_outcome || h.hypothesis_statement.slice(0, 220),
      content_md: [
        `### Гипотеза`,
        h.hypothesis_statement,
        `### Дизайн A/B`,
        `- **Контроль:** ${h.control_spec || '—'}`,
        `- **Вариант:** ${h.variant_spec || '—'}`,
        `### Итоговый вывод`,
        conclusion || h.expected_outcome || 'Подтверждено практической серией.',
      ].join('\n\n'),
      tags: ['эксперимент', ...h.pillar_tags],
      key_metrics: [],
      sources: h.external_citations,
      linked_recipe_ids: h.linked_recipe_id ? [h.linked_recipe_id] : [],
      confidence: 'working',
    });
    onKnowledgeCreated(res.data);
    setToast('✓ Вывод сохранён в Библиотеку знаний!');
  };

  const handleDelete = async (id: string) => {
    await deleteLabHypothesisApi(id);
    onHypothesisDeleted(id);
  };

  return (
    <div className="lab-stack">
      <section className="lab-card">
        <div className="lab3-section-head">
          <div>
            <div className="lab-card-eyebrow mono">ДВИЖОК ЛЮБОПЫТСТВА · АВТОПРЕДЛОЖЕНИЯ И A/B ТЕСТЫ</div>
            <h2 className="lab-card-h2">Исследования и гипотезы</h2>
          </div>
          <div className="lab3-row-actions">
            <button
              type="button"
              className="lab-btn-primary mono"
              disabled={proposing}
              onClick={() => void onProposeNow()}
            >
              {proposing ? '⏳ Думаю…' : '✨ Предложить исследования сейчас'}
            </button>
            <button
              type="button"
              className="lab-btn-secondary mono"
              onClick={() => setCreatingOpen((v) => !v)}
            >
              + Своя гипотеза
            </button>
          </div>
        </div>

        {toast && <div className="lab3-banner-ok mono" style={{ marginTop: 10 }}>{toast}</div>}

        {creatingOpen && (
          <form onSubmit={(e) => void handleCreate(e)} className="lab3-inline-form">
            <div className="lab-field">
              <label className="lab-label mono">Название эксперимента</label>
              <input className="lab-input" value={title} onChange={(e) => setTitle(e.target.value)} required placeholder="Например: Влияние щепотки кардамона на порошок FMAD 12%" />
            </div>
            <div className="lab-field">
              <label className="lab-label mono">Гипотеза</label>
              <textarea rows={2} className="lab-input" value={statement} onChange={(e) => setStatement(e.target.value)} placeholder="Что и почему ожидаем получить?" />
            </div>
            <div className="lab-two-col">
              <div className="lab-field">
                <label className="lab-label mono">Контроль (A)</label>
                <input className="lab-input" value={controlSpec} onChange={(e) => setControlSpec(e.target.value)} placeholder="Текущий рецепт" />
              </div>
              <div className="lab-field">
                <label className="lab-label mono">Вариант (B)</label>
                <input className="lab-input" value={variantSpec} onChange={(e) => setVariantSpec(e.target.value)} placeholder="+0.25% кардамона" />
              </div>
            </div>
            <div className="lab-field">
              <label className="lab-label mono">Ожидаемый результат</label>
              <input className="lab-input" value={expected} onChange={(e) => setExpected(e.target.value)} />
            </div>
            <div className="lab3-pill-group">
              {(Object.keys(PILLAR_META) as LabPillarTag[]).map((pt) => {
                const active = pillars.includes(pt);
                return (
                  <button
                    key={pt}
                    type="button"
                    className={`lab3-pill mono ${active ? 'is-active' : ''}`}
                    onClick={() =>
                      setPillars((prev) =>
                        prev.includes(pt) ? prev.filter((x) => x !== pt) : [...prev, pt],
                      )
                    }
                  >
                    {PILLAR_META[pt].labelRu}
                  </button>
                );
              })}
            </div>
            <div className="lab3-row-actions">
              <button type="submit" className="lab-btn-primary mono">Сохранить гипотезу</button>
              <button type="button" className="lab-btn-secondary mono" onClick={() => setCreatingOpen(false)}>Отмена</button>
            </div>
          </form>
        )}

        <div className="lab3-filter-row">
          <select
            className="lab-input mono"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as LabHypothesisStatus | 'all')}
          >
            <option value="all">Все статусы ({hypotheses.length})</option>
            {(Object.keys(STATUS_LABELS) as LabHypothesisStatus[]).map((st) => (
              <option key={st} value={st}>
                {STATUS_LABELS[st]}
              </option>
            ))}
          </select>

          <div className="lab3-pill-group">
            <button
              type="button"
              className={`lab3-pill mono ${pillarFilter === 'all' ? 'is-active' : ''}`}
              onClick={() => setPillarFilter('all')}
            >
              Все
            </button>
            {(Object.keys(PILLAR_META) as LabPillarTag[]).map((p) => (
              <button
                key={p}
                type="button"
                className={`lab3-pill mono ${pillarFilter === p ? 'is-active' : ''}`}
                onClick={() => setPillarFilter(p)}
              >
                {PILLAR_META[p].labelRu}
              </button>
            ))}
          </div>
        </div>
      </section>

      {filtered.length === 0 ? (
        <section className="lab-card">
          <p className="lab-hint" style={{ margin: 0 }}>
            Гипотез пока нет. Нажмите «Предложить исследования сейчас» — система проанализирует текущий рецепт, фракцию FMAD и лот Almacén.
          </p>
        </section>
      ) : (
        <div className="lab3-hyp-grid">
          {filtered.map((h) => (
            <article key={h.id} className="lab-card lab3-hyp-card">
              <div className="lab3-eval-head">
                <div className="lab3-pill-group">
                  {h.pillar_tags.map((pt) => (
                    <span key={pt} className={`lab3-pillar mono ${PILLAR_META[pt].cls}`}>
                      {PILLAR_META[pt].labelRu}
                    </span>
                  ))}
                  <span className="lab3-trigger mono">{h.trigger_source}</span>
                </div>
                <select
                  className="lab3-status-select mono"
                  value={h.status}
                  onChange={(e) => void handleStatusChange(h, e.target.value as LabHypothesisStatus)}
                >
                  {(Object.keys(STATUS_LABELS) as LabHypothesisStatus[]).map((st) => (
                    <option key={st} value={st}>
                      {STATUS_LABELS[st]}
                    </option>
                  ))}
                </select>
              </div>

              <h3 className="lab3-hyp-title">{h.title}</h3>
              {h.trigger_summary && <div className="lab-hint mono">Триггер: {h.trigger_summary}</div>}
              <p className="lab3-hyp-body">{h.hypothesis_statement}</p>

              {(h.control_spec || h.variant_spec) && (
                <div className="lab3-ab-grid">
                  <div className="lab3-ab-cell">
                    <span className="mono">КОНТРОЛЬ A</span>
                    <div>{h.control_spec || '—'}</div>
                  </div>
                  <div className="lab3-ab-cell is-variant">
                    <span className="mono">ВАРИАНТ B</span>
                    <div>{h.variant_spec || '—'}</div>
                  </div>
                </div>
              )}

              {h.metrics_to_measure.length > 0 && (
                <div className="lab3-metrics-row mono">
                  Метрики: {h.metrics_to_measure.join(' · ')}
                </div>
              )}

              <div className="lab-field" style={{ marginTop: 10 }}>
                <input
                  className="lab-input"
                  placeholder="Вывод по результатам эксперимента..."
                  value={conclusionDrafts[h.id] ?? h.conclusion ?? ''}
                  onChange={(e) =>
                    setConclusionDrafts((prev) => ({ ...prev, [h.id]: e.target.value }))
                  }
                />
              </div>

              <div className="lab3-row-actions" style={{ marginTop: 8 }}>
                {h.status === 'validated' && (
                  <button
                    type="button"
                    className="lab-btn-primary mono"
                    onClick={() => void handlePromoteToKnowledge(h)}
                  >
                    📚 Сохранить вывод в Библиотеку
                  </button>
                )}
                <button
                  type="button"
                  className="lab-btn-secondary mono"
                  onClick={() => void handleDelete(h.id)}
                >
                  Удалить
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
