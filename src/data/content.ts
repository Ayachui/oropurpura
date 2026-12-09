import type { Lang } from '../types/inventory';

export interface SiteContent {
  meta: {
    title: string;
  };
  common: {
    parentPrefix: string;
    copyText: string;
    copied: string;
    allLotsLabel: string;
    backToHome: string;
    floatingBuyLabel: string;
    floatingBlocksCount: (count: number) => string;
  };
  ticker: {
    stream: (count: number) => string;
    availablePrefix: string;
    blockSingular: string;
    blockPlural: string;
    soldOutLabel: string;
  };
  nav: {
    blocks: string;
    difference: string;
    benefits: string;
    howToUse: string;
    origin: string;
    b2b: string;
    faq: string;
    buyCta: string;
    whatsappDirect: string;
  };
  hero: {
    eyebrow: string;
    h1: string;
    subtitle: string;
    chips: string[];
    ctaPrimary: string;
    ctaSecondary: string;
    stockNote: (count: number) => string;
    visualBadge: string;
    visualAlt: string;
  };
  difference: {
    eyebrow: string;
    title: string;
    subtitle: string;
    colMetric: string;
    colConventional: string;
    colOro: string;
    photoAlt: string;
    photoLegendLeft: string;
    photoLegendMid: string;
    photoLegendRight: string;
    photoCaption: string;
    ctaPrompt: string;
    ctaBtn: string;
    rows: Array<{
      metric: string;
      conventional: string;
      oro: string;
      highlight?: string;
    }>;
  };
  homeLots: {
    eyebrow: string;
    title: string;
    subtitle: string;
    viewAllBtn: (count: number) => string;
    chooseLotBtn: string;
    soldOutBtn: string;
    fromPrice: (price: string) => string;
    availableCount: (count: number) => string;
    editionSize: (total: number) => string;
    availableOfTotal: (avail: number, total: number) => string;
    perCupHint: (cupPrice: string) => string;
  };
  benefits: {
    eyebrow: string;
    title: string;
    lead: string;
    photoAlt: string;
    photoTag: string;
    photoCaption: string;
    cards: Array<{
      num: string;
      tag: string;
      title: string;
      description: string;
    }>;
    disclaimer: string;
  };
  howToUse: {
    eyebrow: string;
    title: string;
    subtitle: string;
    photoAlt: string;
    photoTag: string;
    photoCaption: string;
    quickSteps: Array<{
      step: string;
      label: string;
    }>;
    doses: Array<{
      amount: string;
      measure: string;
      title: string;
      tempBadge: string;
      description: string;
    }>;
  };
  homeCtas: {
    afterRitualEyebrow: string;
    afterRitualTitle: string;
    afterRitualSub: string;
    afterRitualBtn: string;
    afterOriginEyebrow: string;
    afterOriginTitle: string;
    afterOriginSub: string;
    afterOriginBtn: string;
    closingEyebrow: string;
    closingTitle: string;
    closingSub: (count: number) => string;
    closingBtn: string;
    closingWaBtn: string;
  };
  showcase: {
    eyebrow: string;
    title: string;
    subtitle: string;
    provenancePillars: string[];
    step1Eyebrow: string;
    step1Title: string;
    step1Hint: string;
    tierScaleLabel: string;
    allCategoriesLabel: string;
    categoryFilterAria: string;
    selectedBadge: string;
    chooseLotCta: string;
    fromPriceLabel: (price: string) => string;
    compareAllLabel: string;
    allBlocksCta: (count: number) => string;
    allBlocksTitle: string;
    allBlocksSubtitle: (blockCount: number, lotCount: number) => string;
    lotSortLabel: string;
    lotSortOptions: {
      priceAsc: string;
      priceDesc: string;
      stockDesc: string;
      newest: string;
    };
    blockSortLabel: string;
    blockSortOptions: {
      weightAsc: string;
      weightDesc: string;
      priceAsc: string;
      priceDesc: string;
    };
    harvestCountLabel: (count: number) => string;
    swipeHint: string;
    detailsToggleShow: string;
    detailsToggleHide: string;
    blocksCountHeading: (count: number) => string;
    soldOutShort: string;
    viewLotLink: string;
    editionSubline: (totalBlocks: number, altitude: string, cupPrice: string) => string;
    editionShort: (totalBlocks: number) => string;
    editionBadge: (totalBlocks: number) => string;
    blocksRemainingOfTotal: (avail: number, total: number) => string;
    cupRateFormat: (cupPrice: string) => string;
    step2Eyebrow: string;
    step2Title: string;
    steps: string[];
    starterBadge: string;
    lotStatusBadge: string;
    harvestLabel: string;
    originLabel: string;
    altitudeLabel: string;
    tastingLabel: string;
    formulaLabel: string;
    almacenLabel: string;
    logisticsNotice: string;
    blockPrefix: string;
    statusAvailable: string;
    plusShipping: string;
    reserveCta: string;
    servingsFormat: (cups: number) => string;
    availableShort: (count: number) => string;
    noLotsFallback: string;
  };
  origin: {
    eyebrow: string;
    title: string;
    subtitle: string;
    pillars: Array<{
      num: string;
      tag: string;
      title: string;
      body: string;
    }>;
    beyondMatrix: {
      eyebrow: string;
      title: string;
      lead: string;
      colCriterion: string;
      colCommodity: string;
      colCertified: string;
      colZamora: string;
      rows: Array<{
        criterion: string;
        commodity: string;
        certified: string;
        zamora: string;
      }>;
      biosphereTag: string;
      biosphereBody: string;
    };
    zamoraTitle: string;
    zamoraBody: string;
    tznkBadge: string;
    tznkLinkLabel: string;
    founderRole: string;
    founderName: string;
    founderBio: string;
    packagingTag: string;
    packagingMeta: string;
    packagingCaption: string;
    terroirTag: string;
    terroirMeta: string;
    terroirCaption: string;
  };
  b2b: {
    eyebrow: string;
    title: string;
    priceValue: string;
    priceLabel: string;
    minValue: string;
    minLabel: string;
    description: string;
    ctaLabel: string;
  };
  logistics: {
    shippingTitle: string;
    shippingBody: string;
    paymentsTitle: string;
    paymentsSummary: string;
  };
  faq: {
    eyebrow: string;
    title: string;
    subtitle: string;
    items: Array<{
      id: string;
      q: string;
      a: string;
    }>;
  };
  waitlist: {
    eyebrow: string;
    soldOutTitle: string;
    soldOutBody: string;
    lotSoldOutTitle: string;
    lotSoldOutBody: string;
    lowStockNotice: string;
    ctaLabel: string;
    lotCtaLabel: string;
    shortCardBtn: string;
  };
  footer: {
    address: string;
    ecosystem: string;
    rights: string;
  };
}

export const CONTENT: Record<Lang, SiteContent> = {
  es: {
    meta: {
      title: 'ORO PÚRPURA — No es chocolate. Es cacao púrpura vivo.',
    },
    common: {
      parentPrefix: 'by',
      copyText: 'Copiar texto',
      copied: 'Copiado ✓',
      allLotsLabel: 'Todos los lotes',
      backToHome: '← Volver al inicio',
      floatingBuyLabel: 'Comprar',
      floatingBlocksCount: (count) =>
        count === 1 ? '1 bloque disp.' : `${count} bloques disp.`,
    },
    ticker: {
      stream: (count) =>
        `MICRO-LOTES DE ALTURA ZAMORA-CHINCHIPE (700–1,400 M) • BEYOND ORGANIC • 0% FERMENTACIÓN • EDICIÓN LIMITADA • DISPONIBLES: ${count} ${
          count === 1 ? 'BLOQUE' : 'BLOQUES'
        }`,
      availablePrefix: 'DISPONIBLES:',
      blockSingular: 'BLOQUE',
      blockPlural: 'BLOQUES',
      soldOutLabel: 'LOTE AGOTADO',
    },
    nav: {
      blocks: 'Bloques',
      difference: 'Diferencia',
      benefits: 'Beneficios',
      howToUse: 'Cómo Usar',
      origin: 'Origen',
      b2b: 'B2B',
      faq: 'FAQ',
      buyCta: 'Comprar',
      whatsappDirect: 'WhatsApp',
    },
    hero: {
      eyebrow: 'ZAMORA-CHINCHIPE (700–1,400 M) • ORIGEN 5300+ AÑOS • BEYOND ORGANIC',
      h1: 'NO ES CHOCOLATE. ES CACAO PÚRPURA VIVO.',
      subtitle:
        'Cacao Nacional relicto cosechado a mano en chakras policultivo de Zamora-Chinchipe, sin fermentar ni tostar y sellado al vacío en origen (0% fumigación portuaria). Parte trozos y prepáralo en 30 segundos para enfoque limpio, circulación y vitalidad.',
      chips: [
        'Genética Nacional T/C 5.7–6.8 · 700–1,400 m',
        'Beyond Organic · Meliponas & Cd < 0.3 mg/kg',
        'Sellado en Zamora · Direct Trade +200%',
      ],
      ctaPrimary: 'Elegir mi bloque disponible →',
      ctaSecondary: '¿Por qué es diferente?',
      stockNote: (count) =>
        count > 0
          ? `${count} ${count === 1 ? 'bloque disponible' : 'bloques disponibles'} hoy · Envío Servientrega 24–48\u00A0h`
          : 'Próxima cosecha en preparación · Reserva por WhatsApp',
      visualBadge: 'CORTE REAL • SIN FERMENTAR • ZAMORA, ECUADOR',
      visualAlt:
        'Vaso de vidrio borosilicato con cacao púrpura vivo espumoso color ciruela ahumado, cáustica violeta sobre porcelana mineral fría, trozos densos partidos a mano, nibs triturados y hojas de hierba luisa con gotas de rocío.',
    },
    difference: {
      eyebrow: 'EL GRAN CONTRASTE • 6 DIFERENCIAS CLARAS',
      title: '¿Por qué nuestro cacao es púrpura y el resto es marrón?',
      subtitle:
        'El cacao en el árbol es púrpura brillante. La industria lo fermenta durante días y lo tuesta a 140 °C para hacer dulces: ese calor lo vuelve marrón y destruye hasta el 90% de sus propiedades medicinales.',
      colMetric: 'Criterio',
      colConventional: 'Cacao Convencional',
      colOro: 'ORO PÚRPURA',
      photoAlt:
        'Comparación macro sobre piedra andina clara bajo luz solar matutina y cáusticas violeta: grano de cacao púrpura vivo sin fermentar, grano marrón tostado convencional y cuña densa de pasta Oro Púrpura con nibs triturados.',
      photoLegendLeft: 'Grano vivo · Púrpura',
      photoLegendMid: 'Grano tostado · Marrón',
      photoLegendRight: 'Pasta Oro Púrpura',
      photoCaption:
        'A la izquierda, antocianinas y polifenoles intactos en el grano vivo; al centro, oxidación por calor industrial; a la derecha, nuestra pasta pura.',
      ctaPrompt: '¿Quieres probar la diferencia real en tu taza?',
      ctaBtn: 'Ver bloques disponibles →',
      rows: [
        {
          metric: 'Color del grano',
          conventional: 'Marrón — resultado de oxidación y calor excesivo.',
          oro: 'Púrpura intenso — pigmentos naturales vivos (antocianinas).',
        },
        {
          metric: 'Procesamiento',
          conventional: '5–7 días de fermentación + tueste agresivo a 120–145 °C.',
          oro: '0 días de fermentación. 0% tostado. Secado suave al vacío ≤ 75 °C en menos de 10 h.',
          highlight: '0% FERMENTACIÓN',
        },
        {
          metric: 'Antioxidantes',
          conventional: 'Se pierde hasta el 80–90% (1.0–4.8 mg/g de epicatequina).',
          oro: 'El estrés UV de altura (700–1,400 m) concentra 4–10× más polifenoles activos (17.0–19.5 mg/g) preservados sin tueste.',
          highlight: '4–10× MÁS POTENCIA',
        },
        {
          metric: 'Sabor y pureza',
          conventional: 'Acidez acética de fermentación, amargor quemado o exceso de azúcar.',
          oro: '0% ácido acético. Sabor limpio a mora silvestre y flores, sin cascarilla.',
          highlight: '0% ÁCIDO ACÉTICO',
        },
        {
          metric: 'Efecto en ti',
          conventional: 'Postre industrial con pico rápido de azúcar.',
          oro: 'Nutracéutico vivo para circulación, foco limpio y energía estable por 4–6 h.',
        },
        {
          metric: 'Origen y economía',
          conventional: 'Materia prima de bolsa (commodity) en monocultivo bajo sol o clon CCN-51 por miles de toneladas.',
          oro: 'Chakras policultivo de Zamora (700–1,400 m): Wild-Crafted / Beyond Organic, genética Nacional (T/C 5.7–6.8) y Direct Trade (+200–250% sobre bolsa).',
          highlight: 'NO ES COMMODITY',
        },
      ],
    },
    homeLots: {
      eyebrow: 'EDICIONES LIMITADAS BEYOND ORGANIC • ZAMORA-CHINCHIPE',
      title: 'Cosechas numeradas disponibles ahora',
      subtitle:
        'Cada lote nace en chakras policultivo de Zamora-Chinchipe (700–1,400 m) con tiraje limitado y se sella al vacío en origen en bloques únicos.',
      viewAllBtn: (count) => `Ver todos los bloques (${count}) →`,
      chooseLotBtn: 'Comprar este lote →',
      soldOutBtn: 'Ver detalles del lote →',
      fromPrice: (price) => `Desde ${price}`,
      availableCount: (count) =>
        count === 1 ? '1 bloque disponible' : `${count} bloques disponibles`,
      editionSize: (total) => (total === 1 ? 'Tiraje: 1 bloque' : `Tiraje: ${total} bloques`),
      availableOfTotal: (avail, total) => `${avail} de ${total} disponibles`,
      perCupHint: (cupPrice) => `≈ ${cupPrice} / taza (20 g)`,
    },
    benefits: {
      eyebrow: 'PROPIEDADES MEDICINALES Y BENEFICIOS',
      title: '¿Qué hace el cacao púrpura vivo en tu cuerpo?',
      lead:
        'En el corredor de 700–1,400 m de Zamora-Chinchipe, las noches frías frenan hongos sin fungicidas, los ríos de montaña mantienen el cadmio bajo (< 0.3 mg/kg) y el estrés UV multiplica los flavanoles. Al conservarlo sin fermentar ni tostar, cada taza es un tónico vascular y cognitivo limpio.',
      photoAlt:
        'Grano de cacao púrpura partido en crudo y trozos densos de pasta viva con escarcha cristalina de manteca y nibs triturados sobre porcelana mineral fría con cáustica violeta.',
      photoTag: 'GRANO PELADO • 100% PURO',
      photoCaption:
        'Cacao púrpura partido en crudo: antocianinas, magnesio y polifenoles preservados sin fermentación ni cascarilla.',
      cards: [
        {
          num: '01',
          tag: 'Óxido Nítrico',
          title: 'Corazón y Circulación',
          description:
            'Dilata los vasos sanguíneos, mejora la oxigenación y apoya una presión arterial saludable. Sentirás un calor vital limpio en 15–45 minutos.',
        },
        {
          num: '02',
          tag: 'Teobromina Nativa · T/C 5.7–6.8',
          title: 'Enfoque Mental sin Nerviosismo',
          description:
            'Proporción ancestral teobromina/cafeína (5.7–6.8 vs. > 9 en híbridos) que eleva el flujo cerebral durante 4–6 h sin taquicardia ni el bajón del café.',
        },
        {
          num: '03',
          tag: 'Anandamida + Magnesio',
          title: 'Ánimo y Calma Emocional',
          description:
            'Activa las moléculas naturales del bienestar y reduce el estrés diario. Genera claridad mental y serenidad sostenida.',
        },
        {
          num: '04',
          tag: 'Polifenoles DP4–DP5',
          title: 'Control del Azúcar y Metabolismo',
          description:
            'Ayuda a suavizar los picos de glucosa después de las comidas. Protege las arterias frente a la oxidación del colesterol.',
        },
        {
          num: '05',
          tag: 'Prebióticos DP6–DP7',
          title: 'Microbiota Intestinal y Defensas',
          description:
            'Sus polifenoles complejos llegan intactos al intestino para nutrir tus bacterias benéficas. Fortalece tu inmunidad natural.',
        },
        {
          num: '06',
          tag: '80–95 mg GAE/g · Cd < 0.3 mg/kg',
          title: 'Potencia Antioxidante Celular',
          description:
            'Estrés UV y noches frías (700–1,400 m) junto a ríos minerales puros (Cd < 0.3 mg/kg) elevan epicatequina y antocianinas hasta 10× frente al chocolate oscuro común, sin fungicidas.',
        },
      ],
      disclaimer:
        'Alimento funcional 100% natural de grano entero pelado (sin cascarilla). No es un medicamento ni sustituye tratamiento médico.',
    },
    howToUse: {
      eyebrow: 'CÓMO PREPARARLO EN 30 SEGUNDOS',
      title: 'Parte trozos de tu bloque y mídelos a cucharadas',
      subtitle:
        'No necesitas balanza ni equipo especial. Al partir el bloque con cuchillo se quiebra de forma natural en trozos y migas listos para medir en cuchara.',
      photoAlt:
        'Manos artesanales partiendo con cuchillo de acero inoxidable un bloque de cacao púrpura sobre piedra andina y porcelana mineral fría junto a un vaso de vidrio borosilicato con bebida humeante color ciruela ahumado y cáustica violeta.',
      photoTag: 'RITUAL EN 30 SEGUNDOS • 72–75 °C',
      photoCaption:
        'Corte natural en trozos irregulares, medida simple con cuchara sopera y batido rápido en agua caliente sin hervir.',
      quickSteps: [
        { step: '01', label: 'Parte trozos irregulares del bloque con un cuchillo' },
        { step: '02', label: 'Mide 2 cucharadas soperas (≈ 20 g) en tu taza' },
        { step: '03', label: 'Bate 20 seg en agua caliente a 72–75 °C (sin hervir)' },
      ],
      doses: [
        {
          amount: '20 g',
          measure: '2 cdas. soperas de trozos',
          title: 'Taza Diaria',
          tempBadge: '180 ml • 72–75 °C',
          description:
            'Mide 2 cucharadas de trozos partidos y bate 20 seg en 180 ml de agua caliente a 72–75 °C (sin hervir) para enfoque limpio.',
        },
        {
          amount: '40 g',
          measure: '4 cdas. soperas de trozos',
          title: 'Dosis Ceremonial',
          tempBadge: '200 ml • 72–75 °C',
          description:
            'Mide 4 cucharadas de trozos y bate en 200 ml de agua a 72–75 °C para meditación o trabajo creativo profundo.',
        },
        {
          amount: '5–10 g',
          measure: '1–2 cdtas. o 1 trozo',
          title: 'Directo (Eat)',
          tempBadge: 'SIN AGUA',
          description:
            'Desprende un trozo o 1–2 cucharaditas de fragmentos y déjalos fundir en la boca antes de entrenar o trabajar.',
        },
      ],
    },
    homeCtas: {
      afterRitualEyebrow: 'EDICIONES LIMITADAS DE ZAMORA • TIRAJE NUMERADO',
      afterRitualTitle: '¿Listo para probar tu primer bloque vivo?',
      afterRitualSub:
        'Explora los bloques disponibles de la cosecha actual y reserva tu pieza numerada en 1 clic por WhatsApp.',
      afterRitualBtn: 'Comprar mi bloque →',
      afterOriginEyebrow: 'ENVÍOS SERVIENTREGA (24–48 H) A LAS 24 PROVINCIAS',
      afterOriginTitle: 'Reserva tu bloque único de esta añada',
      afterOriginSub:
        'Cada bloque lleva su peso exacto, altitud de finca y número dentro de un tiraje limitado de Zamora. El envío se calcula aparte al confirmar tu ciudad.',
      afterOriginBtn: 'Ir a la vitrina de bloques →',
      closingEyebrow: 'STOCK EN VIVO • ZAMORA, ECUADOR',
      closingTitle: 'Elige tu bloque y recíbelo en 24\u2060–\u206048\u00A0h',
      closingSub: (count) =>
        count > 0
          ? `Hoy tenemos ${count} ${count === 1 ? 'bloque artesanal disponible' : 'bloques artesanales disponibles'} con peso exacto verificado. Reserva directo sin carrito complicado.`
          : 'Escríbenos por WhatsApp para reservar tu bloque de la próxima cosecha en preparación.',
      closingBtn: 'Comprar ahora — Ver bloques →',
      closingWaBtn: 'Consultar por WhatsApp',
    },
    showcase: {
      eyebrow: 'TIENDA • CACAO VIVO WILD-CRAFTED DE ALTURA',
      title: 'Elige tu Cacao Púrpura',
      subtitle:
        'Añadas limitadas de chakras policultivo de Zamora-Chinchipe (700–1,400 m): producto de una biosfera viva (Wild-Crafted / Beyond Organic), sellado al vacío en origen y cortado en bloques únicos numerados.',
      provenancePillars: [
        'Beyond Organic · Chakras 700–1,400 m',
        'Abejas Meliponas · Cd < 0.3 mg/kg',
        'Sellado en Zamora · 0% fumigación portuaria',
        'Direct Trade +200–250% · Tiraje numerado',
      ],
      step1Eyebrow: 'PASO 1 · ELIGE LA COSECHA',
      step1Title: '¿Qué cosecha quieres probar?',
      step1Hint:
        'Cada micro-lote refleja su altitud, microterruño de chakra y tiraje finito — elige una pieza según las tazas o dosis ceremoniales que buscas.',
      tierScaleLabel: 'Guía de categorías por rareza:',
      allCategoriesLabel: 'Todas',
      categoryFilterAria: 'Filtrar por categoría de rareza',
      selectedBadge: '✓ Activa',
      chooseLotCta: 'Elegir',
      fromPriceLabel: (price) => `desde ${price}`,
      compareAllLabel: 'Ver todas las cosechas',
      allBlocksCta: (count) => `Todos los bloques (${count})`,
      allBlocksTitle: 'Todos los bloques disponibles',
      allBlocksSubtitle: (blockCount, lotCount) =>
        `${blockCount} ${blockCount === 1 ? 'bloque disponible' : 'bloques disponibles'} en ${lotCount} ${lotCount === 1 ? 'cosecha' : 'cosechas'}`,
      lotSortLabel: 'Ordenar cosechas',
      lotSortOptions: {
        priceAsc: 'Categoría: Clásica → Colección',
        priceDesc: 'Categoría: Colección → Clásica',
        stockDesc: 'Más disponibles',
        newest: 'Más recientes',
      },
      blockSortLabel: 'Ordenar bloques',
      blockSortOptions: {
        weightAsc: 'Menor peso',
        weightDesc: 'Mayor peso',
        priceAsc: 'Precio: menor a mayor',
        priceDesc: 'Precio: mayor a menor',
      },
      harvestCountLabel: (count) => (count === 1 ? '1 cosecha' : `${count} cosechas`),
      swipeHint: 'Desliza →',
      detailsToggleShow: 'Ficha técnica y trazabilidad',
      detailsToggleHide: 'Ocultar ficha técnica',
      blocksCountHeading: (count) =>
        count === 1 ? '1 bloque disponible' : `${count} bloques disponibles`,
      soldOutShort: 'Agotado',
      viewLotLink: 'Ver cosecha →',
      editionSubline: (totalBlocks, altitude, cupPrice) =>
        `Tiraje limitado de ${totalBlocks} ${totalBlocks === 1 ? 'bloque' : 'bloques'} · ${altitude} · ≈ ${cupPrice}/taza (20 g)`,
      editionShort: (totalBlocks) => `Ed. ${totalBlocks} blq.`,
      editionBadge: (totalBlocks) => `TIRAJE: ${totalBlocks} BLOQUES`,
      blocksRemainingOfTotal: (avail, total) => `${avail} de ${total} bloques disponibles`,
      cupRateFormat: (cupPrice) => `≈ ${cupPrice} / taza`,
      step2Eyebrow: 'PASO 2 · ELIGE EL TAMAÑO DE TU BLOQUE',
      step2Title: 'Bloques artesanales de esta cosecha',
      steps: [
        '1. Elige tu cosecha arriba',
        '2. Escoge un bloque disponible según su peso',
        '3. Reserva por WhatsApp y recibe por Servientrega',
      ],
      starterBadge: 'IDEAL PARA EMPEZAR',
      lotStatusBadge: 'MICRO-LOTE ARTESANAL',
      harvestLabel: 'COSECHA',
      originLabel: 'Origen / Comunidad',
      altitudeLabel: 'Altitud',
      tastingLabel: 'Perfil de sabor',
      formulaLabel: 'Ingredientes',
      almacenLabel: 'Datos del lote (Almacén)',
      logisticsNotice:
        'Cada bloque es una pieza única numerada de una cosecha finita de Zamora, sellada al vacío en origen (sin fumigación portuaria), con peso exacto y origen verificable. El envío por Servientrega se calcula aparte al confirmar tu ciudad en WhatsApp.',
      blockPrefix: 'BLOQUE',
      statusAvailable: 'DISPONIBLE',
      plusShipping: '+ envío Servientrega',
      reserveCta: 'Reservar en WhatsApp →',
      servingsFormat: (cups) => `≈ ${cups} tazas de 20 g`,
      availableShort: (count) => `${count} disp.`,
      noLotsFallback: 'Próxima cosecha en preparación. Escríbenos por WhatsApp para reservar.',
    },
    origin: {
      eyebrow: 'TERROIR ZAMORA-CHINCHIPE (700–1,400 M) • WILD-CRAFTED / BEYOND ORGANIC',
      title: 'Chakras de Zamora: más allá de lo orgánico',
      subtitle:
        'El cacao Nacional de las chakras tradicionales de Zamora-Chinchipe (700–1,400 m) no es un insumo agrícola masivo: evaluarlo por la bolsa (ICE) o por sellos de papel como USDA Organic / EU Bio equivale a medir un bosque amazónico intacto con reglas de invernadero industrial.',
      pillars: [
        {
          num: '01',
          tag: 'MAYO-CHINCHIPE · 5,300+ AÑOS',
          title: 'Punto cero genético del cacao',
          body: 'Cuna científica de Theobroma cacao (cultura Mayo-Chinchipe). Mientras en la costa el clon CCN-51 desplazó al Nacional, en la Amazonía montana sobreviven poblaciones relictas con marcador teobromina/cafeína T/C ≈ 5.7–6.8 (frente a > 9 en híbridos industriales).',
        },
        {
          num: '02',
          tag: '700–1,400 M · RÍOS DE MONTAÑA',
          title: 'Escudo natural de altura y suelos minerales',
          body: 'Las noches frías impiden epidemias de moniliasis y escoba de bruja sin necesidad de fungicidas. Los ríos de montaña drenan suelos minerales con cadmio natural mínimo (< 0.3 mg/kg), y el estrés UV concentra polifenoles y antocianinas protectoras.',
        },
        {
          num: '03',
          tag: 'CHAKRA POLICULTIVO · 0% FERTILIZANTES',
          title: 'Sistema «chakra»: bosque comestible multiestrato',
          body: 'Sin monocultivos bajo sol ni fertilizantes sintéticos: los árboles de cacao crecen en simbiosis bajo dosel de cedrela y guayacán junto a aguacate, guayaba, cítricos, palmas, yuca y lianas medicinales cuya hojarasca regenera el suelo.',
        },
        {
          num: '04',
          tag: 'ABEJAS MELIPONAS · BIOINDICADOR VIVO',
          title: 'Meliponas silvestres y polinización natural',
          body: 'En las chakras sanas trabajan abejas sin aguijón Meliponini y polinizadores nativos que mueren al instante con cualquier agroquímico. Son indicador biológico vivo de pureza ambiental y sostienen el vigor genético de árboles centenarios.',
        },
        {
          num: '05',
          tag: 'BEYOND ORGANIC · GC-MS/MS & ICP-MS',
          title: 'Prueba de laboratorio en vez de sello pagado',
          body: 'Los sellos USDA / EU Bio gravan a pequeñas familias productoras sin impedir monocultivos ni fumigación en puertos. Verificamos cada lote por hechos analíticos (pesticidas QuEChERS GC-MS/MS, metales ICP-MS Cd < 0.3 mg/kg, perfil T/C) y sellamos al vacío en Zamora.',
        },
      ],
      beyondMatrix: {
        eyebrow: 'POR QUÉ «ORGÁNICO POR NATURALEZA» SUPERA AL «ORGÁNICO DE PAPEL»',
        title: 'Lujo biosférico frente al cacao de bolsa y al sello burocrático',
        lead: 'Un certificado anual audita un papel; nuestra trazabilidad demuestra la pureza real de cada lote desde la chakra hasta el empaque sellado en origen.',
        colCriterion: 'Criterio',
        colCommodity: 'Cacao de bolsa (CCN-51 / masivo)',
        colCertified: '«Orgánico» certificado (USDA / EU Bio)',
        colZamora: 'Nacional de chakras Zamora (700–1,400 m)',
        rows: [
          {
            criterion: 'Ecosistema',
            commodity: 'Deforestación y monocultivo a pleno sol.',
            certified: 'A menudo el mismo monocultivo con límites químicos.',
            zamora: 'Bosque comestible multiestrato (chakra) con biodiversidad viva.',
          },
          {
            criterion: 'Genética',
            commodity: 'Clones de alto rendimiento y perfil plano.',
            certified: 'Cualquiera (con frecuencia CCN-51 o híbridos).',
            zamora: 'Ancestral Nacional endémico (T/C 5.7–6.8) y rescate relicto.',
          },
          {
            criterion: 'Defensa sanitaria',
            commodity: 'Pesticidas y fungicidas sintéticos.',
            certified: 'Insumos «permitidos» (p. ej. sulfato de cobre).',
            zamora: 'Barrera térmica de altura (700–1,400 m) e inmunidad forestal.',
          },
          {
            criterion: 'Polinización y agua',
            commodity: 'Fauna empobrecida, riego artificial y escorrentías.',
            certified: 'Variable; rara vez conserva polinizadores nativos.',
            zamora: 'Ríos limpios de montaña, abejas meliponas y microflora intacta.',
          },
          {
            criterion: 'Prueba de pureza',
            commodity: 'Inexistente + fumigación obligatoria con gases en puerto.',
            certified: 'Sello anual de papel de una agencia externa.',
            zamora: 'Cero pesticidas (GC-MS/MS), Cd < 0.3 mg/kg (ICP-MS), sellado en Zamora sin fumigación.',
          },
          {
            criterion: 'Valor para la familia',
            commodity: '5–10% del precio final del producto.',
            certified: 'Prima fija menor sobre la cotización bursátil.',
            zamora: 'Direct Trade (+200–250% sobre mercado): el capital protege el bosque en Zamora.',
          },
        ],
        biosphereTag: 'COMPRA COMO CONSERVACIÓN DE LA BIOSFERA',
        biosphereBody:
          'Al elegir una edición numerada de Zamora-Chinchipe financias directamente la preservación de las chakras, ríos limpios, abejas meliponas y genética de 5,300 años — haciendo más rentable conservar el bosque vivo que talarlo para pasto o CCN-51.',
      },
      zamoraTitle: 'Origen Zamora & Proyecto TZNK',
      zamoraBody:
        'Recolección directa bajo modelo Direct Trade en chakras policultivo de Zamora-Chinchipe (700–1,400 m) junto a familias productoras y comunidades locales de la provincia. Sellado hermético al vacío en origen (0% fumigación portuaria) en bolsa metalizada con QR-pasaporte TZNK.',
      tznkBadge: 'TRAZABILIDAD VERIFICADA • INCA TRAIL FOODS',
      tznkLinkLabel: 'Verificar en incatrailfoods.com ↗',
      founderRole: 'FUNDADOR • THE INCA TRAIL FOODS / CACAO ZAMORA',
      founderName: 'Eugenio Ayachui',
      founderBio:
        'Ingeniero de procesos alimentarios en Zamora, Ecuador. Creador de la plataforma tecnológica que preserva el cacao púrpura vivo sin fermentar.',
      packagingTag: 'SELLADO EN ZAMORA + QR TZNK',
      packagingMeta: '0% FUMIGACIÓN PORTUARIA',
      packagingCaption:
        'Sellado al vacío en bolsa metalizada directamente en origen (Zamora) para evitar fumigaciones portuarias y preservar el peso exacto.',
      terroirTag: 'CHAKRA POLICULTIVO • ZAMORA',
      terroirMeta: '700–1,400 m · BEYOND ORGANIC',
      terroirCaption:
        'Bosque comestible multiestrato (cedrela, guayacán, frutales y abejas meliponas) con cacao Nacional relicto en Zamora-Chinchipe.',
    },
    b2b: {
      eyebrow: 'ALIADOS B2B • CAFETERÍAS, CENTROS DE RETIRO, FACILITADORES Y TIENDAS',
      title: 'Abastecimiento Direct Trade de cacao púrpura vivo',
      priceValue: '40% DCTO',
      priceLabel: 'Asignación permanente para socios B2B sobre cada edición disponible',
      minValue: 'Desde 3 kg / mes',
      minLabel: 'Compromiso mensual recurrente por lotes',
      description:
        'Cafeterías de especialidad, centros de retiro y tiendas con pedidos mensuales desde 3 kg acceden a asignación Direct Trade y un 40% de descuento sobre cualquier cosecha disponible en Quito, Guayaquil, Cuenca y Vilcabamba. Envío Servientrega aparte.',
      ctaLabel: 'Solicitar condiciones B2B por WhatsApp →',
    },
    logistics: {
      shippingTitle: 'Envíos Servientrega (24–48 h)',
      shippingBody:
        'A las 24 provincias del Ecuador — costo calculado según tu ciudad y pagado por separado.',
      paymentsTitle: 'Pagos en Ecuador',
      paymentsSummary:
        'Deuna! (QR) • Transferencia Pichincha / Guayaquil / Produbanco • Tarjetas vía PayPhone.',
    },
    faq: {
      eyebrow: 'PREGUNTAS FRECUENTES • RESOLVEMOS TUS DUDAS',
      title: 'Todo sobre el cacao púrpura vivo',
      subtitle:
        'Respuestas claras sobre sabor sin tostar, energía limpia, preparación en 30 segundos y envíos a todo Ecuador.',
      items: [
        {
          id: 'sabor',
          q: '¿A qué sabe el cacao púrpura vivo sin fermentar ni tostar?',
          a: 'Tiene un perfil botánico fresco de frutos rojos, ciruela silvestre y notas florales amazónicas, sin notas quemadas ni el amargor ácido del cacao tostado convencional. Al no tener azúcar añadido, sientes la pureza del grano Nacional vivo.',
        },
        {
          id: 'cafeina',
          q: '¿Contiene cafeína o produce ansiedad? ¿Cuál es la diferencia con el café?',
          a: 'Es prácticamente libre de cafeína. Su compuesto activo principal es la teobromina natural, que vasodilata suavemente y aporta enfoque y vitalidad sostenida durante 3 a 5 horas sin taquicardia, nerviosismo ni bajón posterior.',
        },
        {
          id: 'preparacion',
          q: '¿Cómo se prepara en 30 segundos si no es cacao en polvo instantáneo?',
          a: 'Pica o ralla 15 a 25 g de tu bloque sólido (1–2 cucharadas), añade 150 ml de agua caliente entre 72 y 75 °C (sin hervir) y bate durante 20–30 segundos con batidor de leche o licuadora de mano hasta formar una espuma violeta-malva sedosa.',
        },
        {
          id: 'envio-calor',
          q: '¿Se derrite durante el envío con Servientrega o cómo llega a mi ciudad?',
          a: 'Cada bloque viaja sellado al vacío en empaque metalizado de barrera térmica dentro de caja protectora. Resiste perfectamente el trayecto de 24–48 h hacia Quito, Guayaquil, Cuenca y las 24 provincias; en ciudades cálidas basta refrigerarlo 20 min antes de trocear.',
        },
        {
          id: 'pagos',
          q: '¿Qué formas de pago aceptan en Ecuador y cuánto tarda en llegar?',
          a: 'Aceptamos Deuna! (QR), transferencia bancaria directa (Pichincha, Guayaquil, Produbanco) y tarjetas de crédito/débito vía PayPhone. Despachamos el mismo día hábil desde Zamora tras tu confirmación por WhatsApp.',
        },
        {
          id: 'organico',
          q: '¿Por qué no usan sello USDA Organic / EU Bio y cómo garantizan pureza sin químicos ni cadmio?',
          a: 'Nuestro cacao crece bajo dosel en chakras policultivo (700–1,400 m) donde trabajan abejas meliponas silvestres — bioindicadores que mueren ante cualquier agroquímico. Los sellos externos cobran tasas a familias productoras locales permitiendo monocultivos y hasta fumigación en puertos. En lugar de un papel anual, respaldamos nuestra categoría Beyond Organic con genética Nacional (T/C 5.7–6.8), análisis de cero pesticidas (QuEChERS GC-MS/MS), metales bajos (ICP-MS Cd < 0.3 mg/kg) y sellado hermético directo en Zamora.',
        },
        {
          id: 'valor',
          q: '¿Por qué este cacao de Zamora-Chinchipe es distinto en valor al cacao comercial o de bolsa?',
          a: 'El cacao bursátil (ICE) es materia prima masiva de tierras bajas. Nuestros árboles relictos crecen en chakras de 700–1,400 m sin mecanización: maduración lenta, noches frías sin fungicidas, polinización por meliponas y estrés UV que elevan los polifenoles. Pagamos Direct Trade (+200–250% sobre bolsa) para conservar el bosque; dividido en dosis diarias de 20 g, cada taza cuesta comparable a un buen café de especialidad.',
        },
        {
          id: 'agotado',
          q: 'Si un micro-lote aparece agotado, ¿puedo reservar el próximo?',
          a: 'Sí. Cada cosecha de montaña en Zamora-Chinchipe tiene un tiraje limitado de bloques numerados. Si tu añada favorita se agotó o buscas un gramaje específico, anótate sin costo en nuestra lista prioritaria por WhatsApp y te avisamos antes del lanzamiento.',
        },
      ],
    },
    waitlist: {
      eyebrow: 'LISTA PRIORITARIA • PRÓXIMA COSECHA DE ZAMORA',
      soldOutTitle: 'Esta cosecha alcanzó el 100% de reservas',
      soldOutBody:
        'Ya estamos estabilizando el próximo micro-lote de cacao púrpura vivo sin fermentar ni tostar. Anótate por WhatsApp para recibir aviso prioritario y elegir primero tus bloques.',
      lotSoldOutTitle: 'Todos los bloques de este micro-lote ya fueron reservados',
      lotSoldOutBody:
        '¿Buscabas esta receta? Escríbenos por WhatsApp y te reservamos prioridad en la próxima extracción.',
      lowStockNotice:
        'Nuestros micro-lotes son limitados por cosecha. ¿Quieres acceso anticipado antes de la liberación pública?',
      ctaLabel: 'Avisarme del próximo lote por WhatsApp →',
      lotCtaLabel: 'Reservar prioridad para lote similar →',
      shortCardBtn: 'Anotarme al próximo lote →',
    },
    footer: {
      address: 'Zamora, Zamora-Chinchipe, Ecuador',
      ecosystem:
        'oropurpura.incatrailfoods.com • ORO PÚRPURA — Un proyecto de The Inca Trail Foods / Cacao Zamora',
      rights: '© 2026 ORO PÚRPURA • ORIGEN 5300',
    },
  },
  en: {
    meta: {
      title: "ORO PÚRPURA — It's not chocolate. It's living purple cacao.",
    },
    common: {
      parentPrefix: 'by',
      copyText: 'Copy text',
      copied: 'Copied ✓',
      allLotsLabel: 'All active lots',
      backToHome: '← Back to home',
      floatingBuyLabel: 'Buy',
      floatingBlocksCount: (count) =>
        count === 1 ? '1 block avail.' : `${count} blocks avail.`,
    },
    ticker: {
      stream: (count) =>
        `WILD-CRAFTED / BEYOND ORGANIC • ZAMORA-CHINCHIPE CHAKRAS (700–1,400 M) • 0% FERMENTATION • AVAILABLE: ${count} ${
          count === 1 ? 'BLOCK' : 'BLOCKS'
        }`,
      availablePrefix: 'AVAILABLE:',
      blockSingular: 'BLOCK',
      blockPlural: 'BLOCKS',
      soldOutLabel: 'LOT SOLD OUT',
    },
    nav: {
      blocks: 'Blocks',
      difference: 'Difference',
      benefits: 'Benefits',
      howToUse: 'How to Use',
      origin: 'Origin',
      b2b: 'B2B',
      faq: 'FAQ',
      buyCta: 'Buy',
      whatsappDirect: 'WhatsApp',
    },
    hero: {
      eyebrow: 'ZAMORA-CHINCHIPE CHAKRAS (700–1,400 M) • 5,300+ YR ORIGIN • BEYOND ORGANIC',
      h1: "IT'S NOT CHOCOLATE. IT'S LIVING PURPLE CACAO.",
      subtitle:
        'Wild-Crafted / Beyond Organic heirloom cacao from polyculture chakras in Zamora-Chinchipe—cradle of theobroma domestication 5,300+ years ago. Unfermented, unroasted, and vacuum-sealed at origin without port fumigation.',
      chips: [
        'Relic Nacional 700–1,400 m · T/C ≈ 5.7–6.8',
        'Beyond Organic · Living chakras',
        'Melipona bees & Cd < 0.3 mg/kg',
        'Sealed in Zamora · Direct Trade +200%',
      ],
      ctaPrimary: 'Pick my available block →',
      ctaSecondary: 'Why is it different?',
      stockNote: (count) =>
        count > 0
          ? `${count} ${count === 1 ? 'block available' : 'blocks available'} today · 24–48 h Servientrega`
          : 'Next harvest in preparation · Reserve via WhatsApp',
      visualBadge: 'REAL CUT • UNFERMENTED • ZAMORA, ECUADOR',
      visualAlt:
        'Borosilicate glass of steaming dusty plum-purple cacao drink casting violet-mauve caustics across cold mineral porcelain beside dense hand-broken deep violet-plum cacao chunks, pure hull-free purple cacao nibs, lemon verbena leaves, and a vanilla blossom.',
    },
    difference: {
      eyebrow: 'THE CORE CONTRAST • 6 CLEAR DIFFERENCES',
      title: 'Why is our cacao purple while everything else is brown?',
      subtitle:
        'Cacao on the tree is vibrant purple. The industry ferments it for days and roasts it at 140 °C to make candy—turning it brown and destroying up to 90% of its medicinal compounds.',
      colMetric: 'Parameter',
      colConventional: 'Conventional Cacao',
      colOro: 'ORO PÚRPURA',
      photoAlt:
        'Macro comparison on honed pale Andean stone in morning sunlight with violet-mauve caustics: unfermented living purple cacao bean, roasted brown conventional bean, and dense Oro Púrpura paste wedge with crushed nibs.',
      photoLegendLeft: 'Living bean · Purple',
      photoLegendMid: 'Roasted bean · Brown',
      photoLegendRight: 'Oro Púrpura paste',
      photoCaption:
        'Left: intact anthocyanins and polyphenols in a raw living bean. Center: industrial heat oxidation. Right: our pure unroasted paste.',
      ctaPrompt: 'Ready to taste the difference in your cup?',
      ctaBtn: 'Browse available blocks →',
      rows: [
        {
          metric: 'Bean color',
          conventional: 'Brown — caused by oxidation and high-heat roasting.',
          oro: 'Vibrant purple — living natural pigments (anthocyanins).',
        },
        {
          metric: 'Processing',
          conventional: '5–7 days fermentation + aggressive roasting at 120–145 °C.',
          oro: '0 days fermentation. 0% roasting. Gentle vacuum drying ≤ 75 °C in under 10 h.',
          highlight: '0% FERMENTATION',
        },
        {
          metric: 'Antioxidants',
          conventional: 'Up to 80–90% destroyed (1.0–4.8 mg/g epicatechin).',
          oro: 'Mountain UV stress (700–1,400 m) concentrates 4–10× more protective polyphenols & anthocyanins (17.0–19.5 mg/g), lab-verified unroasted.',
          highlight: '4–10× HIGHER',
        },
        {
          metric: 'Taste & purity',
          conventional: 'Vinegary acetic acidity, burnt bitterness, or heavy sugar.',
          oro: '0% acetic acid. Clean wild blackberry & floral notes, hull-free.',
          highlight: '0% ACETIC ACID',
        },
        {
          metric: 'Effect on you',
          conventional: 'Confectionery dessert with a quick sugar spike.',
          oro: 'Living nutraceutical for circulation, clean focus, and steady 4–6 h energy.',
        },
        {
          metric: 'Origin & economics',
          conventional: 'Lowland sun-exposed monoculture (CCN-51 clone), or paid USDA / EU Bio paper stamps on bulk farms relying on allowed biopesticides.',
          oro: 'Relic Ancestral Nacional (T/C ≈ 5.7–6.8) in multi-strata chakras (700–1,400 m) pollinated by wild Meliponini bees. Direct Trade +200–250% above exchange.',
          highlight: 'BEYOND ORGANIC',
        },
      ],
    },
    homeLots: {
      eyebrow: 'WILD-CRAFTED / BEYOND ORGANIC • ZAMORA-CHINCHIPE (700–1,400 M)',
      title: 'Numbered harvests available now',
      subtitle:
        'Each lot comes from Zamora-Chinchipe chakras (where Mayo-Chinchipe first domesticated cacao 5,300+ years ago) in finite vintages and is vacuum-sealed at origin without port fumigation.',
      viewAllBtn: (count) => `View all blocks (${count}) →`,
      chooseLotBtn: 'Buy from this lot →',
      soldOutBtn: 'View lot details →',
      fromPrice: (price) => `From ${price}`,
      availableCount: (count) =>
        count === 1 ? '1 block available' : `${count} blocks available`,
      editionSize: (total) => (total === 1 ? 'Edition of 1 block' : `Edition of ${total} blocks`),
      availableOfTotal: (avail, total) => `${avail} of ${total} available`,
      perCupHint: (cupPrice) => `≈ ${cupPrice} / cup (20 g)`,
    },
    benefits: {
      eyebrow: 'MEDICINAL PROPERTIES & HEALTH BENEFITS',
      title: 'What does living purple cacao do for your body?',
      lead:
        'At 700–1,400 m in Zamora-Chinchipe chakras (Wild-Crafted / Beyond Organic), cool nights curb fungi without fungicides, wild Meliponini bees pollinate in a pesticide-free forest, and mountain rivers keep cadmium natural (< 0.3 mg/kg). Unfermented and unroasted, each cup acts as a pure vascular and cognitive tonic.',
      photoAlt:
        'Split raw purple cacao bean, dense hand-broken deep violet-plum cacao chunks with cocoa-butter frost, and pure hull-free purple cacao nibs on sunlit cold mineral porcelain with violet-mauve caustics.',
      photoTag: 'PEELED BEAN • 100% PURE',
      photoCaption:
        'Raw split purple cacao: anthocyanins, magnesium, and active polyphenols preserved without fermentation or husk.',
      cards: [
        {
          num: '01',
          tag: 'Nitric Oxide',
          title: 'Heart & Circulation',
          description:
            'Dilates blood vessels, boosts oxygenation, and supports healthy blood pressure. Feel a clean wave of physical warmth in 15–45 minutes.',
        },
        {
          num: '02',
          tag: 'Native Theobromine · T/C 5.7–6.8',
          title: 'Calm Focus Without Jitters',
          description:
            'Relic Nacional preserves a natural theobromine-to-caffeine ratio (T/C ≈ 5.7–6.8 vs. > 9 in industrial hybrids), boosting cerebral blood flow for 4–6 hours without tachycardia or a coffee crash.',
        },
        {
          num: '03',
          tag: 'Anandamide + Magnesium',
          title: 'Mood & Emotional Calm',
          description:
            'Activates natural bliss molecules and eases daily stress. Creates sustained mental clarity and emotional calm.',
        },
        {
          num: '04',
          tag: 'DP4–DP5 Polyphenols',
          title: 'Blood Sugar & Metabolism',
          description:
            'Helps smooth post-meal glucose spikes and protects arterial walls against cholesterol oxidation.',
        },
        {
          num: '05',
          tag: 'DP6–DP7 Prebiotics',
          title: 'Gut Microbiome & Immunity',
          description:
            'Complex polyphenols reach the colon intact to nourish beneficial gut bacteria and strengthen natural immunity.',
        },
        {
          num: '06',
          tag: '80–95 mg GAE/g · UV 700–1,400 m',
          title: 'Cellular Antioxidant Shield',
          description:
            'Cool mountain nights and intense UV at 700–1,400 m act as a natural phytosanitary shield without fungicides, pushing relic trees to concentrate protective polyphenols and anthocyanins with Cd < 0.3 mg/kg.',
        },
      ],
      disclaimer:
        '100% natural functional food made from whole peeled cacao nibs (hull-free). Not a medicine and does not replace medical care.',
    },
    howToUse: {
      eyebrow: 'HOW TO PREPARE IN 30 SECONDS',
      title: 'Break off chunks from your block and measure by the spoon',
      subtitle:
        'No kitchen scale or special gear required. Cut with a knife, pure cacao naturally fractures into rough chunks and crumbles you can scoop with a spoon.',
      photoAlt:
        'Artisan hands cleaving a dense raw purple cacao monolith with a brushed stainless steel knife on honed Andean stone and cold mineral porcelain beside a steaming borosilicate glass of dusty plum-purple cacao.',
      photoTag: '30-SECOND RITUAL • 72–75 °C',
      photoCaption:
        'Natural hand-broken chunks, simple tablespoon dosing, and a quick whisk in hot water below boiling.',
      quickSteps: [
        { step: '01', label: 'Break rough chunks off your block with a kitchen knife' },
        { step: '02', label: 'Scoop 2 tablespoons (≈ 20 g) directly into your cup' },
        { step: '03', label: 'Whisk 20 sec in hot water at 72–75 °C (never boiling)' },
      ],
      doses: [
        {
          amount: '20 g',
          measure: '2 tbsp broken chunks',
          title: 'Daily Cup',
          tempBadge: '180 ml • 72–75 °C',
          description:
            'Measure 2 tablespoons of broken pieces and whisk 20 sec in 180 ml hot water at 72–75 °C (do not boil) for clean focus.',
        },
        {
          amount: '40 g',
          measure: '4 tbsp broken chunks',
          title: 'Ceremonial Dose',
          tempBadge: '200 ml • 72–75 °C',
          description:
            'Measure 4 tablespoons of broken pieces and whisk in 200 ml water at 72–75 °C for meditation or deep creative sessions.',
        },
        {
          amount: '5–10 g',
          measure: '1–2 tsp or 1 chunk',
          title: 'Direct (Eat)',
          tempBadge: 'NO WATER',
          description:
            'Break off a chunk or 1–2 teaspoons of crumbles and let them melt slowly on your palate before training or deep work.',
        },
      ],
    },
    homeCtas: {
      afterRitualEyebrow: 'LIMITED ZAMORA EDITIONS • NUMBERED RUNS',
      afterRitualTitle: 'Ready to try your first living block?',
      afterRitualSub:
        'Browse available numbered blocks from the current harvest and reserve yours in 1 click on WhatsApp.',
      afterRitualBtn: 'Buy my block →',
      afterOriginEyebrow: 'SERVIENTREGA SHIPPING (24–48 H) ACROSS ALL 24 PROVINCES',
      afterOriginTitle: 'Reserve your unique block from this vintage',
      afterOriginSub:
        'Every block carries its exact weight, farm altitude, and place in a finite Zamora edition. Shipping is calculated separately for your city.',
      afterOriginBtn: 'Open block storefront →',
      closingEyebrow: 'LIVE STOCK • ZAMORA, ECUADOR',
      closingTitle: 'Pick your block & receive it in 24\u2060–\u206048\u00A0h',
      closingSub: (count) =>
        count > 0
          ? `${count} ${count === 1 ? 'artisan block is' : 'artisan blocks are'} available today with verified exact weight. Reserve directly without a clunky checkout.`
          : 'Message us on WhatsApp to reserve a block from our upcoming harvest.',
      closingBtn: 'Buy now — View blocks →',
      closingWaBtn: 'Ask on WhatsApp',
    },
    showcase: {
      eyebrow: 'SHOP • WILD-CRAFTED / BEYOND ORGANIC CACAO',
      title: 'Choose Your Purple Cacao',
      subtitle:
        'Limited harvests from Zamora-Chinchipe chakras (700–1,400 m), cradle of Theobroma cacao 5,300+ years ago: Melipona-pollinated living forest, natural Cd < 0.3 mg/kg, and sealed at origin without port fumigation.',
      provenancePillars: [
        '5,300+ yr origin · Relic Nacional (T/C ≈ 5.7–6.8)',
        '700–1,400 m · Cool nights & mountain rivers (Cd < 0.3 mg/kg)',
        'Polyculture chakra & wild Meliponini bees',
        'Lab verified + Sealed in Zamora · Direct Trade +200%',
      ],
      step1Eyebrow: 'STEP 1 · PICK YOUR HARVEST',
      step1Title: 'Which harvest would you like to try?',
      step1Hint:
        'Each micro-lot reflects its mountain altitude, chakra micro-terroir, and finite edition size — choose a numbered piece for the cups or ceremonial doses you need.',
      tierScaleLabel: 'Rarity category guide:',
      allCategoriesLabel: 'All',
      categoryFilterAria: 'Filter by rarity category',
      selectedBadge: '✓ Active',
      chooseLotCta: 'Select',
      fromPriceLabel: (price) => `from ${price}`,
      compareAllLabel: 'Show all harvests',
      allBlocksCta: (count) => `All blocks (${count})`,
      allBlocksTitle: 'All available blocks',
      allBlocksSubtitle: (blockCount, lotCount) =>
        `${blockCount} ${blockCount === 1 ? 'available block' : 'available blocks'} across ${lotCount} ${lotCount === 1 ? 'harvest' : 'harvests'}`,
      lotSortLabel: 'Sort harvests',
      lotSortOptions: {
        priceAsc: 'Tier: Classic → Collector',
        priceDesc: 'Tier: Collector → Classic',
        stockDesc: 'Most available',
        newest: 'Newest harvests',
      },
      blockSortLabel: 'Sort blocks',
      blockSortOptions: {
        weightAsc: 'Lightest first',
        weightDesc: 'Heaviest first',
        priceAsc: 'Price: low to high',
        priceDesc: 'Price: high to low',
      },
      harvestCountLabel: (count) => (count === 1 ? '1 harvest' : `${count} harvests`),
      swipeHint: 'Swipe →',
      detailsToggleShow: 'Lot passport & traceability',
      detailsToggleHide: 'Hide lot details',
      blocksCountHeading: (count) =>
        count === 1 ? '1 block available' : `${count} blocks available`,
      soldOutShort: 'Sold out',
      viewLotLink: 'View harvest →',
      editionSubline: (totalBlocks, altitude, cupPrice) =>
        `Limited run of ${totalBlocks} ${totalBlocks === 1 ? 'block' : 'blocks'} · ${altitude} · ≈ ${cupPrice}/cup (20 g)`,
      editionShort: (totalBlocks) => `${totalBlocks}-blk ed.`,
      editionBadge: (totalBlocks) => `EDITION: ${totalBlocks} BLOCKS`,
      blocksRemainingOfTotal: (avail, total) => `${avail} of ${total} blocks available`,
      cupRateFormat: (cupPrice) => `≈ ${cupPrice} / cup`,
      step2Eyebrow: 'STEP 2 · PICK YOUR BLOCK WEIGHT',
      step2Title: 'Artisan blocks from this harvest',
      steps: [
        '1. Pick a harvest above',
        '2. Choose an available block by weight',
        '3. Reserve via WhatsApp for Servientrega delivery',
      ],
      starterBadge: 'GREAT FIRST BLOCK',
      lotStatusBadge: 'ARTISAN MICRO-LOT',
      harvestLabel: 'HARVEST',
      originLabel: 'Origin / Community',
      altitudeLabel: 'Altitude',
      tastingLabel: 'Flavor profile',
      formulaLabel: 'Ingredients',
      almacenLabel: 'Almacén lot metrics',
      logisticsNotice:
        'Each block is a unique hand-cut piece from a finite Zamora chakra vintage (700–1,400 m), vacuum-sealed at origin with exact weight and traceable QR—free from port fumigation. Servientrega shipping across Ecuador is calculated separately on WhatsApp.',
      blockPrefix: 'BLOCK',
      statusAvailable: 'AVAILABLE',
      plusShipping: '+ Servientrega shipping',
      reserveCta: 'Reserve on WhatsApp →',
      servingsFormat: (cups) => `≈ ${cups} cups (20 g)`,
      availableShort: (count) => `${count} avail.`,
      noLotsFallback: 'Next harvest in preparation. Message us on WhatsApp to reserve.',
    },
    origin: {
      eyebrow: 'ZAMORA-CHINCHIPE (700–1,400 M) • WILD-CRAFTED / BEYOND ORGANIC',
      title: 'Zamora Chakras: Wild-Crafted & Beyond Organic',
      subtitle:
        'Relic Ancestral Nacional growing at 700–1,400 m in traditional Zamora-Chinchipe chakras is not interchangeable bulk raw material: it is a living biosphere product (Wild-Crafted / Beyond Organic) verifiable by laboratory rather than paid stamps.',
      pillars: [
        {
          num: '01',
          tag: 'GENETIC GROUND ZERO · 5,300+ YRS',
          title: 'Cradle of Theobroma cacao (T/C ≈ 5.7–6.8)',
          body: 'Zamora-Chinchipe is the scientifically established cradle where the Mayo-Chinchipe culture first domesticated cacao 5,300+ years ago. Here relic Nacional preserves T/C ≈ 5.7–6.8 vs. > 9 in CCN-51 industrial hybrids.',
        },
        {
          num: '02',
          tag: '700–1,400 M · MOUNTAIN RIVERS',
          title: 'Altitude shield & low natural cadmium (< 0.3 mg/kg)',
          body: 'Cool nights halt moniliasis and witches’-broom without fungicides. Mountain rivers ensure clean drainage with natural soil cadmium < 0.3 mg/kg, while UV stress drives protective polyphenols and anthocyanins.',
        },
        {
          num: '03',
          tag: 'POLYCULTURE CHAKRA FOREST GARDEN',
          title: 'Closed multi-strata forest ecosystem',
          body: 'Trees grow under noble timber canopy (cedrela, guayacán) beside avocado, guava, citrus, palms, yucca, and medicinal vines. Fallen leaf litter rebuilds fertility with zero synthetic fertilizers.',
        },
        {
          num: '04',
          tag: 'MELIPONINI · LIVING BIO-INDICATOR',
          title: 'Wild stingless Melipona bees & natural pollination',
          body: 'Wild Meliponini bees thrive in healthy agrochemical-free chakras—they vanish on conventional plantations. Their active cross-pollination proves ecosystem purity and sustains old-tree genetic vigor.',
        },
        {
          num: '05',
          tag: 'LAB PROOF VS. PAPER SEALS',
          title: 'Beyond Organic & Direct Trade +200–250%',
          body: 'USDA/EU Bio is a costly stamp on smallholder farming families that fails to inspect every lot or prevent port gas fumigation. We prove QuEChERS GC-MS/MS (0 pesticides) + ICP-MS, vacuum-seal in Zamora, and pay +200–250% Direct Trade.',
        },
      ],
      beyondMatrix: {
        eyebrow: 'BIOSPHERE BENCHMARK • BEYOND PAPER SEALS',
        title: 'Why “Organic by Definition” stands above “Paper Organic”',
        lead:
          'USDA Organic / EU Bio audits were built to track industrial farms transitioning via allowed lists of biopesticides. Here is how each tier compares across six biosphere criteria.',
        colCriterion: 'Criterion',
        colCommodity: 'Commodity Cacao (CCN-51 / Mass Market)',
        colCertified: 'Certified “Organic” (USDA / EU Bio)',
        colZamora: 'Relic Nacional · Zamora Chakras (700–1,400 m)',
        rows: [
          {
            criterion: 'Ecosystem',
            commodity: 'Deforestation and full-sun monoculture.',
            certified: 'Often the same monoculture under restricted chemical rules.',
            zamora: 'Multi-strata “fruit forest” (chakra) with intact Amazonian biodiversity.',
          },
          {
            criterion: 'Genetics',
            commodity: 'High-yield clones (CCN-51) with impoverished flavor profile.',
            certified: 'Any cultivar—frequently CCN-51 or commercial hybrids.',
            zamora: 'Endemic Ancestral Nacional (T/C ≈ 5.7–6.8); restoration of rare relic lines.',
          },
          {
            criterion: 'Disease Protection',
            commodity: 'Synthetic pesticides and fungicides.',
            certified: '“Allowed” organic sprays (such as copper sulfate).',
            zamora: 'Natural altitude barrier (700–1,400 m) cool nights & forest immunity.',
          },
          {
            criterion: 'Pollination & Water',
            commodity: 'Depleted fauna; artificial irrigation or agricultural runoff.',
            certified: 'Farm-dependent; wild forest pollinators are often absent.',
            zamora: 'Pure mountain rivers (Cd < 0.3 mg/kg), wild Meliponini bees & living forest flora.',
          },
          {
            criterion: 'Purity Evidence',
            commodity: 'None + routine toxic gas fumigation at destination ports.',
            certified: 'Annual paid paper certificate from a third-party agency.',
            zamora: 'Zero pesticides (QuEChERS GC-MS/MS), clean metals (ICP-MS), digital lot passport & Zamora vacuum seal.',
          },
          {
            criterion: 'Farmer Share',
            commodity: '5–10% of final retail value.',
            certified: 'Modest fixed premium above commodity exchange quotes.',
            zamora: 'Direct Trade: +200–250% above commodity market—capital stays in communities.',
          },
        ],
        biosphereTag: 'PURCHASE AS BIOSPHERE CONSERVATION',
        biosphereBody:
          'When you choose Zamora-Chinchipe chakra cacao, you acquire more than rare flavanols: you directly fund living chakras, clean mountain rivers, Melipona bees, and ancient genetics—so families preserve forest instead of clearing it for pasture or CCN-51.',
      },
      zamoraTitle: 'Zamora Origin & Proyecto TZNK',
      zamoraBody:
        'Direct Trade harvest in Zamora-Chinchipe chakras (700–1,400 m) with partner farming families and local communities across the province. Wild Melipona pollination, mountain-river drainage (Cd < 0.3 mg/kg), and origin vacuum-sealing with a TZNK QR passport—zero port fumigation.',
      tznkBadge: 'VERIFIED TRACEABILITY • INCA TRAIL FOODS',
      tznkLinkLabel: 'Verify at incatrailfoods.com ↗',
      founderRole: 'FOUNDER • THE INCA TRAIL FOODS / CACAO ZAMORA',
      founderName: 'Eugenio Ayachui',
      founderBio:
        'Food process innovation engineer in Zamora, Ecuador. Creator of the platform preserving living unfermented purple cacao.',
      packagingTag: 'VACUUM SEALED IN ZAMORA',
      packagingMeta: 'NO PORT FUMIGATION',
      packagingCaption: 'Origin-sealed in metallized pouch in Zamora with exact block weight and TZNK QR—bypassing toxic port gas treatments.',
      terroirTag: 'POLYCULTURE CHAKRA • MELIPONINI',
      terroirMeta: '700–1,400 m · T/C 5.7–6.8',
      terroirCaption: 'Relic Ancestral Nacional grown under native Amazonian timber and fruit canopy with wild Melipona bees.',
    },
    b2b: {
      eyebrow: 'B2B PARTNERS • CAFÉS, RETREAT CENTERS, FACILITATORS & SHOPS',
      title: 'Direct Trade supply of living purple cacao',
      priceValue: '40% OFF',
      priceLabel: 'Permanent B2B partner allocation discount across active editions',
      minValue: 'From 3 kg / mo',
      minLabel: 'Minimum recurring monthly lot commitment',
      description:
        'Specialty cafés, retreat centers, and shops committing to 3 kg or more per month receive Direct Trade allocation and a 40% partner discount across any available harvest in Quito, Guayaquil, Cuenca, and Vilcabamba. Servientrega shipping billed separately.',
      ctaLabel: 'Request B2B terms via WhatsApp →',
    },
    logistics: {
      shippingTitle: 'Servientrega Shipping (24–48 h)',
      shippingBody:
        'Across all 24 provinces of Ecuador — calculated by city and paid separately.',
      paymentsTitle: 'Payments in Ecuador',
      paymentsSummary:
        'Deuna! (QR) • Bank Transfer (Pichincha / Guayaquil / Produbanco) • Cards via PayPhone.',
    },
    faq: {
      eyebrow: 'FREQUENTLY ASKED QUESTIONS',
      title: 'Everything about living purple cacao',
      subtitle:
        'Clear answers on unroasted botanical flavor, clean theobromine energy, 30-second brewing, and Servientrega shipping.',
      items: [
        {
          id: 'taste',
          q: 'What does unfermented, unroasted living purple cacao taste like?',
          a: 'It delivers a bright botanical profile of wild plum, berries, and Amazonian florals—zero burnt notes and zero harsh roasted bitterness. With no added sugar, you taste pure living Cacao Nacional.',
        },
        {
          id: 'caffeine',
          q: 'Does it contain caffeine or cause jitters? How does it compare to coffee?',
          a: 'It is virtually caffeine-free. Its main active compound is natural theobromine, which gently boosts blood flow for 3–5 hours of calm focus and vitality without cortisol spikes, jitters, or a crash.',
        },
        {
          id: 'brewing',
          q: 'How do you prepare a solid block in 30 seconds if it is not instant powder?',
          a: 'Chop or shave 15–25 g from your solid block (1–2 tablespoons), add 150 ml hot water at 72–75 °C (never boiling), and froth for 20–30 seconds with a handheld milk frother or immersion blender until silky violet-mauve foam forms.',
        },
        {
          id: 'shipping',
          q: 'Will it melt during Servientrega shipping or how does it arrive?',
          a: 'Every block travels vacuum-sealed inside a metallized thermal-barrier pouch and rigid box. It easily handles 24–48 h transit to Quito, Guayaquil, Cuenca, and all 24 provinces; in warmer climates simply chill for 20 minutes before slicing.',
        },
        {
          id: 'payments',
          q: 'What payment methods do you accept in Ecuador and how fast do you ship?',
          a: 'We accept Deuna! (QR), direct bank transfers (Banco Pichincha, Guayaquil, Produbanco), and credit/debit cards via PayPhone. Orders ship the same business day from Zamora once confirmed on WhatsApp.',
        },
        {
          id: 'organic',
          q: 'Does it carry a USDA Organic or EU Bio seal? How is purity proven?',
          a: 'Our cacao is Wild-Crafted / Beyond Organic: it grows inside living Zamora-Chinchipe chakras (700–1,400 m) beside timber trees and wild Meliponini bees—where paid USDA/EU Bio audits often cover monocultures using allowed biopesticides and act as a colonial fee on local farming families. Purity is proven per lot with lab analytics (QuEChERS GC-MS/MS: zero pesticides; ICP-MS: natural Cd < 0.3 mg/kg) and origin vacuum-sealing in Zamora to avoid port fumigation.',
        },
        {
          id: 'value',
          q: 'Why is Zamora-Chinchipe living mountain cacao valued differently from commodity cacao?',
          a: 'Exchange commodity cacao (ICE) is interchangeable bulk raw material (CCN-51). Our relic Ancestral Nacional trees (T/C ≈ 5.7–6.8) grow inside 700–1,400 m forest chakras without mechanization: cool nights shield against fungi and UV stress concentrates polyphenols. Direct Trade (+200–250% above market) funds biosphere conservation of chakras, mountain rivers, and Melipona bees—and per 20 g cup, it costs like specialty coffee.',
        },
        {
          id: 'waitlist',
          q: 'If a micro-lot is sold out, can I reserve the next harvest?',
          a: 'Yes. Each mountain harvest in Zamora-Chinchipe yields a strictly limited run of numbered blocks. If your favorite vintage is sold out, join our free WhatsApp priority list to get early access before public release.',
        },
      ],
    },
    waitlist: {
      eyebrow: 'PRIORITY WAITLIST • NEXT ZAMORA HARVEST',
      soldOutTitle: 'This harvest is 100% reserved',
      soldOutBody:
        'We are stabilizing the next unfermented, unroasted living purple cacao micro-lot. Join our WhatsApp list for priority early access to choose your blocks first.',
      lotSoldOutTitle: 'All blocks in this micro-lot have been reserved',
      lotSoldOutBody:
        'Looking for this recipe? Message us on WhatsApp to claim priority access on the next pressing.',
      lowStockNotice:
        'Micro-lots are strictly limited per harvest. Want early WhatsApp access before public release?',
      ctaLabel: 'Notify me via WhatsApp for next harvest →',
      lotCtaLabel: 'Join priority list for similar lot →',
      shortCardBtn: 'Join waitlist →',
    },
    footer: {
      address: 'Zamora, Zamora-Chinchipe, Ecuador',
      ecosystem:
        'oropurpura.incatrailfoods.com • ORO PÚRPURA — A project by The Inca Trail Foods / Cacao Zamora',
      rights: '© 2026 ORO PÚRPURA • ORIGEN 5300',
    },
  },
};
