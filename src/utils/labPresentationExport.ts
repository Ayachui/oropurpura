import type { LabDraftInput, LabEvaluation, LabFlavorRadar, LabKnowledgeEntry } from '../types/lab';

export type PresentationMode = 'rd_internal' | 'b2b_chef' | 'biohacker_science' | 'd2c_whatsapp';
export type PresentationLang = 'ru' | 'es' | 'en';

export const PRESENTATION_MODES: Array<{
  id: PresentationMode;
  titleRu: string;
  descRu: string;
  publicSafe: boolean;
}> = [
  {
    id: 'rd_internal',
    titleRu: 'Внутреннее R&D-досье',
    descRu: 'Полный состав, COGS, реология/порошок, приватные модули, синергия',
    publicSafe: false,
  },
  {
    id: 'b2b_chef',
    titleRu: 'Для B2B-шефа / закупщика',
    descRu: 'Вкусовой профиль, темперирование / приготовление, формат, Clean Label',
    publicSafe: true,
  },
  {
    id: 'biohacker_science',
    titleRu: 'Научное досье (Biohacker)',
    descRu: 'DP1–DP7, T/C, контуры синергии, КБЖУ, ссылки на нашу библиотеку',
    publicSafe: true,
  },
  {
    id: 'd2c_whatsapp',
    titleRu: 'Карточка для WhatsApp / соцсетей',
    descRu: 'Короткий выразительный питч с вкусом, ритуалом и эффектом',
    publicSafe: true,
  },
];

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildRadarSvgInline(radar: LabFlavorRadar): string {
  const axes: Array<{ k: keyof LabFlavorRadar; lbl: string }> = [
    { k: 'bitterness', lbl: 'Горечь' },
    { k: 'sweetness', lbl: 'Сладость' },
    { k: 'acidity', lbl: 'Кислотность' },
    { k: 'spiceAroma', lbl: 'Пряность' },
    { k: 'fluiditySilk', lbl: 'Текучесть' },
  ];
  const cx = 140;
  const cy = 128;
  const maxR = 82;
  const pt = (i: number, val: number) => {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / axes.length;
    const r = (Math.max(0, Math.min(10, val)) / 10) * maxR;
    return { x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) };
  };
  const rings = [4, 7, 10]
    .map((lvl) => {
      const pts = axes.map((_, i) => `${pt(i, lvl).x.toFixed(1)},${pt(i, lvl).y.toFixed(1)}`).join(' ');
      return `<polygon points="${pts}" fill="none" stroke="#c8c2d0" stroke-width="1"/>`;
    })
    .join('');
  const spokes = axes
    .map((_, i) => {
      const p = pt(i, 10);
      return `<line x1="${cx}" y1="${cy}" x2="${p.x.toFixed(1)}" y2="${p.y.toFixed(1)}" stroke="#d4cfda" stroke-width="1"/>`;
    })
    .join('');
  const poly = axes
    .map((ax, i) => `${pt(i, radar[ax.k]).x.toFixed(1)},${pt(i, radar[ax.k]).y.toFixed(1)}`)
    .join(' ');
  const labels = axes
    .map((ax, i) => {
      const a = -Math.PI / 2 + (i * 2 * Math.PI) / axes.length;
      const lx = cx + (maxR + 20) * Math.cos(a);
      const ly = cy + (maxR + 18) * Math.sin(a);
      const anc = Math.abs(Math.cos(a)) < 0.2 ? 'middle' : Math.cos(a) > 0 ? 'start' : 'end';
      return `<text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="${anc}" font-family="IBM Plex Mono, monospace" font-size="10" fill="#15131b">${ax.lbl} ${radar[ax.k].toFixed(1)}</text>`;
    })
    .join('');
  return `<svg viewBox="0 0 280 256" width="260" height="238" xmlns="http://www.w3.org/2000/svg">${rings}${spokes}<polygon points="${poly}" fill="rgba(59,7,100,0.18)" stroke="#3B0764" stroke-width="2"/>${labels}</svg>`;
}

export function buildPresentationMarkdown(params: {
  mode: PresentationMode;
  lang: PresentationLang;
  draft: LabDraftInput;
  evaluation: LabEvaluation;
  knowledge?: LabKnowledgeEntry[];
}): string {
  const { mode, lang, draft, evaluation } = params;
  const isPublic = mode !== 'rd_internal';
  const ingList =
    lang === 'es'
      ? evaluation.texts.ingredientsEs
      : lang === 'en'
        ? evaluation.texts.ingredientsEn
        : evaluation.texts.ingredientsRu;
  const notes =
    lang === 'es'
      ? evaluation.texts.tastingNotesEs
      : lang === 'en'
        ? evaluation.texts.tastingNotesEn
        : evaluation.texts.tastingNotesRu;
  const desc =
    lang === 'es'
      ? evaluation.texts.descriptionEs
      : lang === 'en'
        ? evaluation.texts.descriptionEn
        : evaluation.texts.descriptionRu;

  if (mode === 'd2c_whatsapp') {
    const header =
      lang === 'es'
        ? `✨ *ORO PÚRPURA — ${draft.name}*`
        : lang === 'en'
          ? `✨ *ORO PÚRPURA — ${draft.name}*`
          : `✨ *ORO PÚRPURA — ${draft.name}*`;
    return [
      header,
      `📍 Zamora-Chinchipe · ${evaluation.cacaoPct.toFixed(0)}% Cacao Púrpura Vivo (0% fermentación)`,
      '',
      desc,
      '',
      `👅 *Perfil de sabor:* ${notes}`,
      `🌿 *Ingredientes:* ${ingList}`,
      '',
      lang === 'es'
        ? `Porción: ~${evaluation.servingSizeG} g · ${evaluation.nutritionPerServing.kcal} kcal`
        : lang === 'en'
          ? `Serving: ~${evaluation.servingSizeG} g · ${evaluation.nutritionPerServing.kcal} kcal`
          : `Порция: ~${evaluation.servingSizeG} г · ${evaluation.nutritionPerServing.kcal} kcal`,
    ].join('\n');
  }

  const lines: string[] = [
    `# ORO PÚRPURA — ${draft.name}`,
    `> Режим: ${PRESENTATION_MODES.find((m) => m.id === mode)?.titleRu} · Формат: ${evaluation.productFormat} · Какао: ${evaluation.cacaoPct.toFixed(1)}%`,
    '',
    `## Профиль и описание`,
    desc,
    '',
    `## Вкусовой профиль`,
    notes,
    `- Горечь: ${evaluation.flavorRadar.bitterness}/10 | Сладость: ${evaluation.flavorRadar.sweetness}/10 | Кислотность: ${evaluation.flavorRadar.acidity}/10 | Пряность: ${evaluation.flavorRadar.spiceAroma}/10 | Текучесть/смачив.: ${evaluation.flavorRadar.fluiditySilk}/10`,
    '',
    `## Состав (${isPublic ? 'Clean Label' : 'Внутренняя рецептура'})`,
    ingList,
  ];

  if (!isPublic) {
    lines.push('', `### Точная развесовка партии (${Math.round(evaluation.totalMassG)} г)`);
    lines.push(`- База (${evaluation.baseFractionLabelRu}): ${evaluation.nibsMassG} г (${evaluation.cacaoPct.toFixed(1)}%)`);
    for (const item of evaluation.evaluatedItems) {
      const qty =
        item.ingredient.unit_mode === 'drops'
          ? `${item.dropsCount ?? 0} кап. (${item.amountGrams.toFixed(2)} г)`
          : `${item.amountGrams} г`;
      lines.push(`- ${item.ingredient.name_ru}: ${qty} (${item.weightPct.toFixed(2)}%)`);
    }
    lines.push(
      '',
      `### Экономика (R&D)`,
      `- COGS/кг: $${evaluation.economics.cogsPerKgUsd.toFixed(2)} | D2C: $${evaluation.economics.d2cPricePerKgUsd.toFixed(2)} (${evaluation.economics.d2cMarginPct}%) | B2B: $${evaluation.economics.b2bPricePerKgUsd.toFixed(2)}`,
    );
  }

  if (mode === 'biohacker_science' || mode === 'rd_internal') {
    lines.push(
      '',
      `## Биоактивность (порция ${evaluation.servingSizeG} г)`,
      `- (-)-Эпикатехин номинал: ${evaluation.bioavailability.epicatechinNominalMg} мг → биоэквивалент ${evaluation.bioavailability.epicatechinEffectiveMg} мг (×${evaluation.bioavailability.epicatechinMultiplier})`,
      `- Процианидины DP2–DP7: ${evaluation.bioavailability.procyanidinsDp2Dp7Mg} мг`,
      `- Общие полифенолы: ${evaluation.bioavailability.polyphenolsGaeMg} мг GAE`,
      `- Теобромин: ${evaluation.bioavailability.theobromineMg} мг | Кофеин: ${evaluation.bioavailability.caffeineMg} мг`,
      `- Индекс синергии: ${evaluation.synergyIndex}/100`,
    );
  }

  if (evaluation.powderMetrics) {
    lines.push(
      '',
      `## Физика порошка`,
      `- Концентрация активов (FFCS): ×${evaluation.powderMetrics.activeConcentrationFactor}`,
      `- Смачиваемость: ${evaluation.powderMetrics.wettabilityScore}/100 (${evaluation.powderMetrics.wettabilityLabelRu})`,
      `- Риск осадка: ${evaluation.powderMetrics.sedimentRisk} | Гигроскопичность: ${evaluation.powderMetrics.hygroscopicityIndex} (${evaluation.powderMetrics.cakingRisk})`,
    );
  }

  lines.push(
    '',
    `## КБЖУ`,
    `- На 100 г: ${evaluation.nutritionPer100g.kcal} ккал, Б ${evaluation.nutritionPer100g.protein} г, Ж ${evaluation.nutritionPer100g.fat} г, У ${evaluation.nutritionPer100g.carbs} г (сахар ${evaluation.nutritionPer100g.sugars} г), клетчатка ${evaluation.nutritionPer100g.fiber} г, Na ${evaluation.nutritionPer100g.sodiumMg} мг`,
    `- Порция ${evaluation.servingSizeG} г: ${evaluation.nutritionPerServing.kcal} ккал, Б ${evaluation.nutritionPerServing.protein} г, Ж ${evaluation.nutritionPerServing.fat} г, У ${evaluation.nutritionPerServing.carbs} г`,
  );

  if ((mode === 'biohacker_science' || mode === 'rd_internal') && params.knowledge?.length) {
    lines.push('', `## Научная база (из нашей библиотеки)`);
    for (const k of params.knowledge.slice(0, 4)) {
      lines.push(`- **${k.title}**: ${k.summary}`);
    }
  }

  return lines.join('\n');
}

export function buildPresentationHtml(params: {
  mode: PresentationMode;
  lang: PresentationLang;
  draft: LabDraftInput;
  evaluation: LabEvaluation;
  knowledge?: LabKnowledgeEntry[];
}): string {
  const { mode, lang, draft, evaluation } = params;
  const isPublic = mode !== 'rd_internal';
  const modeMeta = PRESENTATION_MODES.find((m) => m.id === mode)!;
  const ingList =
    lang === 'es'
      ? evaluation.texts.ingredientsEs
      : lang === 'en'
        ? evaluation.texts.ingredientsEn
        : evaluation.texts.ingredientsRu;
  const notes =
    lang === 'es'
      ? evaluation.texts.tastingNotesEs
      : lang === 'en'
        ? evaluation.texts.tastingNotesEn
        : evaluation.texts.tastingNotesRu;
  const desc =
    lang === 'es'
      ? evaluation.texts.descriptionEs
      : lang === 'en'
        ? evaluation.texts.descriptionEn
        : evaluation.texts.descriptionRu;

  const recipeTableHtml = !isPublic
    ? `<h2>Технологическая развесовка (${Math.round(evaluation.totalMassG)} г)</h2>
      <table><thead><tr><th>Ингредиент</th><th>Этап</th><th>Масса</th><th>Доля</th></tr></thead><tbody>
      <tr><td>${escapeHtml(evaluation.baseFractionLabelRu)}</td><td>grind</td><td>${evaluation.nibsMassG} г</td><td>${evaluation.cacaoPct.toFixed(1)}%</td></tr>
      ${evaluation.evaluatedItems
        .map(
          (i) =>
            `<tr><td>${escapeHtml(i.ingredient.name_ru)}${i.ingredient.private_lab_only ? ' 🔒' : ''}</td><td>${i.ingredient.addition_stage}</td><td>${i.ingredient.unit_mode === 'drops' ? `${i.dropsCount ?? 0} кап. (${i.amountGrams.toFixed(2)} г)` : `${i.amountGrams} г`}</td><td>${i.weightPct.toFixed(2)}%</td></tr>`,
        )
        .join('')}
      </tbody></table>`
    : '';

  const powderHtml = evaluation.powderMetrics
    ? `<h2>Физика порошка и поведение в напитках (pH флавилия)</h2>
      <div class="grid4">
        ${evaluation.powderMetrics.liquidProfiles
          .map(
            (l) =>
              `<div class="swatch-card"><div class="swatch" style="background:${l.colorHex}"></div><strong>${escapeHtml(l.labelRu)}</strong><div class="mono">pH ${l.estimatedPh} · стаб. ${l.flavyliumStabilityPct}%</div><p>${escapeHtml(l.bioavailabilityImpactRu)}</p></div>`,
          )
          .join('')}
      </div>`
    : '';

  const scienceHtml =
    mode === 'biohacker_science' || mode === 'rd_internal'
      ? `<h2>Биоактивный профиль (порция ${evaluation.servingSizeG} г)</h2>
        <div class="kpi-row">
          <div class="kpi"><span class="k">(-)-Эпикатехин</span><strong>${evaluation.bioavailability.epicatechinNominalMg} мг</strong><small>биоэквивалент ${evaluation.bioavailability.epicatechinEffectiveMg} мг (×${evaluation.bioavailability.epicatechinMultiplier})</small></div>
          <div class="kpi"><span class="k">DP2–DP7</span><strong>${evaluation.bioavailability.procyanidinsDp2Dp7Mg} мг</strong><small>микробиом и сосуды</small></div>
          <div class="kpi"><span class="k">Полифенолы</span><strong>${evaluation.bioavailability.polyphenolsGaeMg} мг</strong><small>GAE</small></div>
          <div class="kpi"><span class="k">Теобромин</span><strong>${evaluation.bioavailability.theobromineMg} мг</strong><small>кофеин ${evaluation.bioavailability.caffeineMg} мг</small></div>
        </div>`
      : '';

  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="UTF-8" />
<title>ORO PÚRPURA — ${escapeHtml(draft.name)}</title>
<style>
  @page { size: A4; margin: 14mm; }
  body { font-family: 'IBM Plex Sans', -apple-system, sans-serif; color: #15131B; background: #FAF8F4; margin: 0; padding: 28px; line-height: 1.5; }
  .sheet { max-width: 820px; margin: 0 auto; background: #fff; border: 1px solid #15131B; padding: 32px; }
  .stripe { display: grid; grid-template-columns: repeat(3, 1fr); height: 6px; margin-bottom: 20px; }
  .stripe i:nth-child(1) { background: #3B0764; } .stripe i:nth-child(2) { background: #065F46; } .stripe i:nth-child(3) { background: #9A6B16; }
  .mono { font-family: 'IBM Plex Mono', monospace; font-size: 12px; }
  .eyebrow { color: #3B0764; letter-spacing: 0.08em; text-transform: uppercase; font-weight: 700; }
  h1 { font-size: 28px; margin: 6px 0 10px; line-height: 1.15; }
  h2 { font-size: 16px; border-bottom: 1px solid #15131B; padding-bottom: 6px; margin-top: 24px; }
  .meta { display: flex; gap: 16px; flex-wrap: wrap; color: #524B5E; margin-bottom: 18px; }
  .split { display: grid; grid-template-columns: 1fr 270px; gap: 20px; align-items: center; }
  table { width: 100%; border-collapse: collapse; font-size: 13px; margin-top: 10px; }
  th, td { border: 1px solid #d7d2dc; padding: 7px 9px; text-align: left; }
  th { background: #F5F2EB; font-family: 'IBM Plex Mono', monospace; font-size: 11px; text-transform: uppercase; }
  .kpi-row { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; }
  .kpi { border: 1px solid #15131B; padding: 10px; background: #FAF8F4; }
  .kpi .k { display: block; font-size: 10px; text-transform: uppercase; color: #524B5E; }
  .kpi strong { font-size: 20px; color: #3B0764; display: block; margin: 4px 0; }
  .grid4 { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; }
  .swatch-card { border: 1px solid #d7d2dc; padding: 10px; font-size: 12px; }
  .swatch { height: 22px; margin-bottom: 6px; border: 1px solid rgba(0,0,0,0.15); }
  @media print { body { background: #fff; padding: 0; } .sheet { border: none; padding: 0; } }
</style>
</head>
<body>
<div class="sheet">
  <div class="stripe"><i></i><i></i><i></i></div>
  <div class="mono eyebrow">ORO PÚRPURA · ${escapeHtml(modeMeta.titleRu)}</div>
  <h1>${escapeHtml(draft.name)}</h1>
  <div class="meta mono">
    <span>КАКАО: ${evaluation.cacaoPct.toFixed(1)}%</span>
    <span>ФОРМАТ: ${evaluation.productFormat}</span>
    <span>ПОРЦИЯ: ${evaluation.servingSizeG} г</span>
    <span>СИНЕРГИЯ: ${evaluation.synergyIndex}/100</span>
    ${!isPublic ? `<span>COGS: $${evaluation.economics.cogsPerKgUsd.toFixed(2)}/кг</span>` : ''}
  </div>
  <div class="split">
    <div>
      <p>${escapeHtml(desc)}</p>
      <p><strong>Вкусовой профиль:</strong> ${escapeHtml(notes)}</p>
      <p><strong>Состав:</strong> ${escapeHtml(ingList)}</p>
      ${isPublic ? '' : `<p class="mono" style="color:#881337">🔒 Внутренний R&amp;D документ — не для публичного распространения.</p>`}
    </div>
    <div>${buildRadarSvgInline(evaluation.flavorRadar)}</div>
  </div>
  ${scienceHtml}
  ${powderHtml}
  ${recipeTableHtml}
  <h2>Пищевая ценность (КБЖУ)</h2>
  <table><thead><tr><th>Показатель</th><th>На 100 г</th><th>Порция ${evaluation.servingSizeG} г</th></tr></thead>
  <tbody>
    <tr><td>Энергия</td><td>${evaluation.nutritionPer100g.kcal} ккал</td><td>${evaluation.nutritionPerServing.kcal} ккал</td></tr>
    <tr><td>Жиры (насыщ.)</td><td>${evaluation.nutritionPer100g.fat} г (${evaluation.nutritionPer100g.satFat} г)</td><td>${evaluation.nutritionPerServing.fat} г (${evaluation.nutritionPerServing.satFat} г)</td></tr>
    <tr><td>Углеводы (сахара)</td><td>${evaluation.nutritionPer100g.carbs} г (${evaluation.nutritionPer100g.sugars} г)</td><td>${evaluation.nutritionPerServing.carbs} г (${evaluation.nutritionPerServing.sugars} г)</td></tr>
    <tr><td>Клетчатка</td><td>${evaluation.nutritionPer100g.fiber} г</td><td>${evaluation.nutritionPerServing.fiber} г</td></tr>
    <tr><td>Белки</td><td>${evaluation.nutritionPer100g.protein} г</td><td>${evaluation.nutritionPerServing.protein} г</td></tr>
    <tr><td>Натрий</td><td>${evaluation.nutritionPer100g.sodiumMg} мг</td><td>${evaluation.nutritionPerServing.sodiumMg} мг</td></tr>
  </tbody></table>
  <p class="mono" style="margin-top:22px;color:#524B5E">Zamora-Chinchipe, Ecuador · Cacao Nacional FMAD · ${new Date().toISOString().slice(0, 10)}</p>
</div>
</body></html>`;
}
