import type { LotCategoryId } from '../types/inventory';

export type EquatorialTemplateMode = 'lot_card' | 'hero_scroll' | 'ritual_lifestyle';
export type EquatorialAspectRatio = '16:9' | '4:3' | '4:5' | '9:16';

const AUTHENTIC_PASTE_AND_NIBS =
  'authentic hand-broken irregular chunks of raw dense unfermented deep royal violet-plum and cool aubergine-amethyst purple cacao paste (unmistakably rich cool purple-violet anthocyanin color across every surface and fractured interior edge - strictly never brown, never dark chocolate-brown, never brownish-black, never charcoal-brown) with a natural satin-matte waxy sheen, subtle pale lavender-white crystalline cocoa-butter frost patterns, and fine tiny air-bubble pinholes (never crumbly brown sponge cake and never thin curled chocolate shavings), alongside a clean pile of 100% pure hull-free, shell-free angular crushed deep royal violet-plum and amethyst-purple cacao nibs in the exact same uniform cool purple-violet color and shades as the cacao paste (strictly zero brown pieces, zero orange, tan, beige, or terracotta flecks, zero cacao husk, zero shell fragments, zero chaff, zero impurities)';

const AUTHENTIC_DRINK =
  'a slender thin-walled clear borosilicate glass filled with a freshly whisked, velvety steaming deep dusty plum-purple and smoky lavender-mauve cacao drink with fine aerated micro-foam and delicate wisps of rising steam catching the sunbeam (authentic muted purple-lilac cacao emulsion, never bright pink or magenta)';

const GUARDRAILS =
  'Natural editorial film grain, razor-sharp tactile micro-texture, cool architectural mineral highlights, unmistakably cool deep royal violet-plum purple cacao color throughout both paste and nibs, zero brown or chocolate-brown hues on the cacao, zero tan, orange, or terracotta bits and zero husk debris in the nibs, zero whole or split cacao beans, zero bright pink or neon magenta tones, zero glossy tempered candy coatings, zero gold accents or gold foil, zero rustic wooden boards, zero ceramic coffee mugs. Do not render any text.';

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
  if (/copaiba/.test(hay)) {
    matched.push('tiny clear amber drops of pure Amazonian copaiba resin on clean stone');
  }
  if (/aj[ií]|chili/.test(hay)) {
    matched.push('whole deep crimson Amazonian chili peppers');
  }
  if (/canela|cinnamon/.test(hay)) {
    matched.push('raw split aromatic cinnamon bark quills');
  }
  if (/cardamomo|cardamom/.test(hay)) {
    matched.push('whole pale-green cardamom pods');
  }
  if (/jengibre|ginger/.test(hay)) {
    matched.push('thin translucent fresh ginger root slices');
  }

  if (matched.length > 0) return matched.join(', ');
  return formula.trim()
    ? `raw whole botanicals from "${formula.trim().slice(0, 140)}"`
    : 'fresh green aromatic lemon verbena leaves with delicate water droplets and crimson hibiscus petals';
}

export interface SocialScenePreset {
  id: string;
  label: string;
  templateMode: EquatorialTemplateMode;
  aspectRatio: EquatorialAspectRatio;
  recommendedPillar: 'product' | 'benefit' | 'origin';
  botanicalsText: string;
  customAngle: string;
}

export const SOCIAL_SCENE_PRESETS: SocialScenePreset[] = [
  {
    id: 'wa-morning-cup',
    label: '☕ Elixir Mañana (9:16)',
    templateMode: 'hero_scroll',
    aspectRatio: '9:16',
    recommendedPillar: 'benefit',
    botanicalsText: 'hierba luisa fresca con gotas de rocío, guayusa y vainilla amazónica',
    customAngle: 'Morning sunlight pouring through steaming borosilicate glass casting luminous violet-mauve caustics across pale porcelain',
  },
  {
    id: 'wa-amazon-synergy',
    label: '🌿 Sinergia Especias (9:16)',
    templateMode: 'lot_card',
    aspectRatio: '9:16',
    recommendedPillar: 'product',
    botanicalsText: 'ishpingo amazónico, flor de Jamaica, maca, pimienta negra, sal marina y vainilla',
    customAngle: 'Overhead architectural still life separating 100% pure purple cacao chunks and nibs from whole Amazonian spices on Andean stone',
  },
  {
    id: 'wa-ritual-30s',
    label: '🔪 Ritual 30s (9:16)',
    templateMode: 'ritual_lifestyle',
    aspectRatio: '9:16',
    recommendedPillar: 'product',
    botanicalsText: 'vainilla natural, cristales cúbicos de sal marina y hojas de hierba luisa',
    customAngle: 'Artisan hands cleaving dense deep royal purple cacao block beside minimalist stainless tablespoon and steaming glass',
  },
  {
    id: 'wa-gourmet-tasting',
    label: '✨ Degustación Gourmet (9:16)',
    templateMode: 'lot_card',
    aspectRatio: '9:16',
    recommendedPillar: 'benefit',
    botanicalsText: 'cristales cúbicos de sal marina, vainilla amazónica y pétalos de hibisco',
    customAngle: 'Macro tasting close-up highlighting waxy purple cocoa-butter frost patterns and tiny air-bubble pinholes on Andean stone',
  },
  {
    id: 'wa-origin-vault',
    label: '⛰️ Origen Zamora + Vacío (9:16)',
    templateMode: 'lot_card',
    aspectRatio: '9:16',
    recommendedPillar: 'origin',
    botanicalsText: 'hojas frescas de guayusa amazónica con gotas de rocío e ishpingo',
    customAngle: 'Architectural vertical specimen framing raw royal violet monolith beside prismatic optical glass caustics on cold stone',
  },
  {
    id: 'ig-feed-4x5',
    label: '📸 Post Feed 4:5 (IG/FB)',
    templateMode: 'hero_scroll',
    aspectRatio: '4:5',
    recommendedPillar: 'product',
    botanicalsText: 'pétalos de hibisco, hierba luisa y sal marina',
    customAngle: 'Balanced 4:5 editorial hero showcasing plum-lavender cacao emulsion, fractured purple chunks, and hull-free purple nibs',
  },
];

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
    return `Ultra-realistic medium-format editorial macro photograph (${params.aspectRatio} aspect ratio) shot on a Hasselblad with a 120mm lens, set on a pale cold mineral porcelain surface (#F4F2F7 tone) in crisp diagonal high-altitude morning sunlight. ${AUTHENTIC_DRINK}. The raking morning sun shines directly through the glass, casting a luminous violet-mauve caustic light reflection across the pale porcelain surface. Directly beside the glass rest ${AUTHENTIC_PASTE_AND_NIBS}, with whole botanicals placed cleanly nearby separated from (never mixed into) the pure purple cacao nibs pile (${botanicals}).${angle ? ` Focus: ${angle}.` : ''} ${GUARDRAILS}`;
  }

  if (params.templateMode === 'ritual_lifestyle') {
    return `Ultra-realistic medium-format editorial lifestyle photograph (${params.aspectRatio} aspect ratio) shot on a Hasselblad in crisp raking high-altitude morning sunlight over a pale cold mineral porcelain table (#F4F2F7) and honed light-grey Andean stone slab. Close-up of artisan hands using a sleek minimalist brushed stainless steel knife to cleave ${AUTHENTIC_PASTE_AND_NIBS} from a dense raw unfermented deep royal violet-plum and cool aubergine-amethyst purple cacao monolith block (unmistakably rich cool purple-violet, never brown), with whole botanicals placed cleanly separated from (never mixed into) the pure purple cacao nibs pile (${botanicals}). In the soft-focus foreground, ${AUTHENTIC_DRINK} catches the diagonal morning sunbeam, casting a luminous violet-mauve caustic glow onto the pale porcelain surface. Authentic human presence, zero kitchen clutter.${angle ? ` Focus: ${angle}.` : ''} ${GUARDRAILS}`;
  }

  if (categoryId === 'edicion') {
    return `Ultra-realistic medium-format editorial macro photograph (${params.aspectRatio} aspect ratio) shot on a Hasselblad with a 120mm lens (Edición de Colección - Tier 4), combining ${AUTHENTIC_DRINK} casting a glowing violet-mauve caustic reflection across pale cold mineral porcelain (#F4F2F7) and honed Andean stone beside ${AUTHENTIC_PASTE_AND_NIBS}, rare lot botanicals placed cleanly on the stone separated from (never mixed into) the pure purple cacao nibs pile (${botanicals}), and subtle artisan hand interaction with a minimalist brushed stainless steel knife.${angle ? ` Focus: ${angle}.` : ''} ${GUARDRAILS}`;
  }

  if (categoryId === 'reserva') {
    return `Ultra-realistic medium-format editorial macro photograph (${params.aspectRatio} aspect ratio) shot on a Hasselblad with a 120mm lens, 45-degree angle on a honed pale light-grey Andean stone slab over cold mineral porcelain (#F4F2F7) with crisp prismatic violet-mauve caustic light ribbons cast from an off-frame optical glass block across ${AUTHENTIC_PASTE_AND_NIBS}, and rare botanicals placed cleanly on the stone separated from (never mixed into) the pure purple cacao nibs pile (${botanicals}).${angle ? ` Focus: ${angle}.` : ''} ${GUARDRAILS}`;
  }

  if (categoryId === 'seleccion') {
    return `Ultra-realistic medium-format editorial macro photograph (${params.aspectRatio} aspect ratio) shot on a Hasselblad with a 120mm lens, 45-degree angle on a honed pale light-grey Andean stone slab set against a cold mineral porcelain surface (#F4F2F7) in crisp raking morning sunlight with violet-mauve caustics, featuring ${AUTHENTIC_PASTE_AND_NIBS}, and whole lot botanicals placed cleanly on the stone separated from (never mixed into) the pure purple cacao nibs pile (${botanicals}).${angle ? ` Focus: ${angle}.` : ''} ${GUARDRAILS}`;
  }

  return `Ultra-realistic medium-format editorial macro photograph (${params.aspectRatio} aspect ratio) shot on a Hasselblad with a 120mm lens, 45-degree angle on a clean pale cold mineral porcelain surface (#F4F2F7) in crisp diagonal morning sunlight with subtle luminous violet-mauve caustics, showcasing ${AUTHENTIC_PASTE_AND_NIBS}, with whole lot botanicals placed cleanly on the stone/porcelain separated from (never mixed into) the pure purple cacao nibs pile (${botanicals}).${angle ? ` Focus: ${angle}.` : ''} ${GUARDRAILS}`;
}
