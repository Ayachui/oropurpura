import type { LotCategoryId } from '../types/inventory';

export type EquatorialTemplateMode = 'lot_card' | 'hero_scroll' | 'ritual_lifestyle';
export type EquatorialAspectRatio = '16:9' | '4:3' | '4:5' | '9:16';

const AUTHENTIC_PASTE_AND_NIBS =
  'authentic hand-broken irregular chunks of raw dense unfermented dark plum-charcoal purple cacao paste with a natural satin-matte waxy sheen, subtle pale crystalline cocoa-butter frost patterns, and fine tiny air-bubble pinholes, alongside rough angular crushed purple-black cacao nibs with tiny warm terracotta-tan flecks';

const AUTHENTIC_DRINK =
  'a slender thin-walled clear borosilicate glass filled with a freshly whisked, velvety steaming deep dusty plum-purple and smoky lavender-mauve cacao drink with fine aerated micro-foam and delicate wisps of rising steam catching the sunbeam (authentic muted purple-lilac cacao emulsion, never bright pink or magenta)';

const GUARDRAILS =
  'Natural editorial film grain, razor-sharp tactile micro-texture, cool mineral highlights, zero bright pink tones, zero brown chocolate tones, zero gold accents, zero rustic wood. Do not render any text.';

export function extractClientVisualBotanicals(formula: string, tastingNotes?: string): string {
  const hay = `${formula} ${tastingNotes ?? ''}`.toLowerCase();
  const matched: string[] = [];

  if (/vainilla|vanilla/.test(hay)) {
    matched.push('split dark vanilla pods and pale vanilla blossom');
  }
  if (/hibisco|jamaica|hibiscus/.test(hay)) {
    matched.push('pressed dried crimson hibiscus petals');
  }
  if (/sal marina|sea salt|sal\b/.test(hay)) {
    matched.push('pure cubic sea salt crystals');
  }
  if (/maca/.test(hay)) {
    matched.push('pale dried maca root slices');
  }
  if (/hierba luisa|lemon verbena|cedr[oó]n/.test(hay)) {
    matched.push('fresh green aromatic lemon verbena leaves with delicate water droplets');
  }
  if (/guayusa/.test(hay)) {
    matched.push('fresh dark-green Amazonian guayusa leaves with dew droplets');
  }
  if (/moringa/.test(hay)) {
    matched.push('delicate green moringa leaves');
  }
  if (/ishpingo/.test(hay)) {
    matched.push('dried aromatic Amazonian ishpingo calyces');
  }
  if (/pimienta|black pepper/.test(hay)) {
    matched.push('whole dark-charcoal black peppercorns');
  }

  if (matched.length > 0) return matched.join(', ');
  return formula.trim()
    ? `raw whole botanicals from "${formula.trim().slice(0, 140)}"`
    : 'fresh green aromatic lemon verbena leaves with delicate water droplets and crimson hibiscus petals';
}

export function buildClientEquatorialPrompt(params: {
  templateMode: EquatorialTemplateMode;
  aspectRatio: EquatorialAspectRatio;
  categoryId?: LotCategoryId;
  formulaOrBotanicals?: string;
  tastingNotes?: string;
  customAngle?: string;
}): string {
  const botanicals = extractClientVisualBotanicals(
    params.formulaOrBotanicals || '',
    params.tastingNotes,
  );
  const categoryId = params.categoryId ?? 'clasico';
  const angle = params.customAngle?.trim();

  if (params.templateMode === 'hero_scroll') {
    return `Ultra-realistic medium-format editorial macro photograph (${params.aspectRatio} aspect ratio) shot on a Hasselblad with a 120mm lens, set on a pale cold mineral porcelain surface (#F4F2F7 tone) in crisp diagonal high-altitude morning sunlight. ${AUTHENTIC_DRINK}. The raking morning sun shines directly through the glass, casting a luminous violet-mauve caustic light reflection across the pale porcelain surface. Directly beside the glass rest ${AUTHENTIC_PASTE_AND_NIBS} and ${botanicals}.${angle ? ` Focus: ${angle}.` : ''} ${GUARDRAILS}`;
  }

  if (params.templateMode === 'ritual_lifestyle') {
    return `Ultra-realistic medium-format editorial lifestyle photograph (${params.aspectRatio} aspect ratio) shot on a Hasselblad in crisp raking high-altitude morning sunlight over a pale cold mineral porcelain table (#F4F2F7) and honed light-grey Andean stone slab. Close-up of artisan hands using a sleek minimalist brushed stainless steel knife to cleave ${AUTHENTIC_PASTE_AND_NIBS} from a dense raw unfermented dark plum-charcoal purple cacao monolith block, alongside ${botanicals}. In the soft-focus foreground, ${AUTHENTIC_DRINK} catches the diagonal morning sunbeam, casting a luminous violet-mauve caustic glow onto the pale porcelain surface. Authentic human presence, zero kitchen clutter.${angle ? ` Focus: ${angle}.` : ''} ${GUARDRAILS}`;
  }

  if (categoryId === 'edicion') {
    return `Ultra-realistic medium-format editorial macro photograph (${params.aspectRatio} aspect ratio) shot on a Hasselblad with a 120mm lens (Edición de Colección — Tier 4), combining ${AUTHENTIC_DRINK} casting a glowing violet-mauve caustic reflection across pale cold mineral porcelain (#F4F2F7) and honed Andean stone beside ${AUTHENTIC_PASTE_AND_NIBS}, rare lot botanicals (${botanicals}), and subtle artisan hand interaction with a minimalist brushed stainless steel knife.${angle ? ` Focus: ${angle}.` : ''} ${GUARDRAILS}`;
  }

  if (categoryId === 'reserva') {
    return `Ultra-realistic medium-format editorial macro photograph (${params.aspectRatio} aspect ratio) shot on a Hasselblad with a 120mm lens, 45-degree angle on a honed pale light-grey Andean stone slab over cold mineral porcelain (#F4F2F7) with crisp prismatic violet-mauve caustic light ribbons cast from an off-frame optical glass block across ${AUTHENTIC_PASTE_AND_NIBS} and rare botanicals (${botanicals}).${angle ? ` Focus: ${angle}.` : ''} ${GUARDRAILS}`;
  }

  if (categoryId === 'seleccion') {
    return `Ultra-realistic medium-format editorial macro photograph (${params.aspectRatio} aspect ratio) shot on a Hasselblad with a 120mm lens, 45-degree angle on a honed pale light-grey Andean stone slab set against a cold mineral porcelain surface (#F4F2F7) in crisp raking morning sunlight with violet-mauve caustics, featuring ${AUTHENTIC_PASTE_AND_NIBS} and ${botanicals}.${angle ? ` Focus: ${angle}.` : ''} ${GUARDRAILS}`;
  }

  return `Ultra-realistic medium-format editorial macro photograph (${params.aspectRatio} aspect ratio) shot on a Hasselblad with a 120mm lens, 45-degree angle on a clean pale cold mineral porcelain surface (#F4F2F7) in crisp diagonal morning sunlight with subtle luminous violet-mauve caustics, showcasing ${AUTHENTIC_PASTE_AND_NIBS} and ${botanicals}.${angle ? ` Focus: ${angle}.` : ''} ${GUARDRAILS}`;
}
