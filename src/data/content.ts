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
    synergy: string;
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
    craftBoundary: {
      tag: string;
      title: string;
      body: string;
    };
    rows: Array<{
      metric: string;
      conventional: string;
      oro: string;
      highlight?: string;
    }>;
  };
  synergy: {
    eyebrow: string;
    title: string;
    subtitle: string;
    pillars: Array<{
      num: string;
      tag: string;
      title: string;
      description: string;
    }>;
    worldsEyebrow: string;
    worldsTitle: string;
    worlds: Array<{
      tag: string;
      title: string;
      description: string;
    }>;
    ctaPrompt: string;
    ctaBtn: string;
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
  club: {
    eyebrow: string;
    title: string;
    body: string;
    ctaLabel: string;
    chipLabel: string;
    footerLabel: string;
    mobileLinkLabel: string;
    waitlistBtn: string;
    traceBtn: string;
    codexBtn: string;
  };
  codexPortal: {
    navLabel: string;
    benefitsTag: string;
    benefitsText: string;
    benefitsCta: string;
    originEyebrow: string;
    originTitle: string;
    originBody: string;
    originPills: string[];
    originCta: string;
    drawerText: string;
    drawerCta: string;
    footerLink: string;
  };
  cart: {
    headerLabel: string;
    headerAriaLabel: (count: number, total: string) => string;
    railEyebrow: string;
    drawerTitle: string;
    itemCountBadge: (count: number) => string;
    emptyTitle: string;
    emptyBody: string;
    emptyExploreBtn: string;
    emptyConsultationLabel: string;
    clearBtn: string;
    removeBlockAria: (blockId: string, lotId: string) => string;
    lotsIncludedLabel: string;
    totalWeightLabel: string;
    totalCupsLabel: (cups: number) => string;
    cityLabel: string;
    cityPlaceholder: string;
    totalLabel: string;
    shippingExtraNote: string;
    checkoutWhatsappBtn: (total: string) => string;
    whatsappWithCartLabel: (total: string) => string;
    headerWhatsappOrderLabel: (total: string) => string;
    addToCartCta: string;
    inCartCta: string;
    inCartPill: string;
    lotInCartBadge: (count: number) => string;
    quickBuySingleCta: string;
    orderFullCartCta: (total: string) => string;
    addAndOrderAllCta: (total: string) => string;
    dockLotsSummary: (lotIds: string[]) => string;
    dockMetaSummary: (count: number, totalGrams: number) => string;
    dockReviewBtn: string;
    dockWhatsappBtn: string;
    homeQuickPickTitle: string;
    homeQuickPickHint: string;
    homeMoreBlocksLink: (extraCount: number) => string;
    homeSelectedFromLot: (count: number) => string;
    toastAdded: (blockId: string, total: string) => string;
    toastRemoved: (blockId: string) => string;
    reconciledRemovedBanner: (count: number) => string;
    dismissNoticeAria: string;
    traceAddBlockBtn: string;
    traceInCartBtn: string;
    traceBuyCartBtn: (total: string) => string;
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
      title: 'ORO PÚRPURA - No es chocolate. Es cacao púrpura vivo.',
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
        `MICRO-LOTES DE ALTURA ZAMORA-CHINCHIPE (700–1,400 M) • PASTA VIVA + ESPECIAS AMAZÓNICAS • 0% FERMENTACIÓN • DISPONIBLES: ${count} ${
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
      synergy: 'Sinergia',
      benefits: 'Beneficios',
      howToUse: 'Cómo Usar',
      origin: 'Origen',
      b2b: 'B2B',
      faq: 'FAQ',
      buyCta: 'Comprar',
      whatsappDirect: 'WhatsApp',
    },
    hero: {
      eyebrow: 'ZAMORA-CHINCHIPE (700–1,400 M) • ORIGEN 5300+ AÑOS • BOSQUE INTACTO',
      h1: 'NO ES CHOCOLATE. ES CACAO PÚRPURA VIVO.',
      subtitle:
        'Pasta viva de cacao Nacional relicto (0% fermentación ni tueste), formulada en sinergia con especias raras de la Amazonía para lograr máxima absorción de sus bioactivos, sabor sedoso y energía limpia.',
      chips: [
        'Cacao Nacional relicto · 700–1,400 m',
        '0% fermentación · 0% tueste · al vacío',
        'Sinergia de especias amazónicas · Trato Directo',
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
      eyebrow: 'DOS TECNOLOGÍAS • 6 DIFERENCIAS CLARAS',
      title: '¿Por qué nuestro cacao es púrpura y el chocolate tradicional es marrón?',
      subtitle:
        'En el árbol, el cacao es púrpura brillante. La fermentación y el tueste - que en la industria alcanza hasta 180 °C - son el oficio necesario para crear el sabor clásico del chocolate. Respetamos ese arte, pero elegimos otra tecnología porque nuestro objetivo es distinto: conservar viva la bioquímica original del grano.',
      colMetric: 'Criterio',
      colConventional: 'Ruta Chocolatera',
      colOro: 'ORO PÚRPURA',
      photoAlt:
        'Comparación macro sobre piedra andina clara bajo luz solar matutina y cáusticas violeta: grano de cacao púrpura vivo sin fermentar, grano marrón transformado por fermentación y tueste chocolatero y cuña densa de pasta Oro Púrpura con nibs triturados.',
      photoLegendLeft: 'Grano vivo · Púrpura',
      photoLegendMid: 'Grano tostado · Marrón',
      photoLegendRight: 'Pasta Oro Púrpura',
      photoCaption:
        'A la izquierda, antocianinas y polifenoles intactos en el grano vivo; al centro, el grano marrón transformado por fermentación y tueste chocolatero; a la derecha, nuestra pasta viva.',
      ctaPrompt: '¿Quieres probar la diferencia real en tu taza?',
      ctaBtn: 'Ver bloques disponibles →',
      craftBoundary: {
        tag: 'DOS TECNOLOGÍAS • CERO RIVALIDAD',
        title: 'Respetamos profundamente el trabajo de los maestros chocolateros',
        body: 'El chocolate fino de aroma es un oficio extraordinario: fermentar y tostar con precisión es indispensable para lograr su aroma, brillo y textura clásica. No competimos ni vamos contra el buen chocolate - abordamos la misma materia prima con otra tecnología porque nuestra tarea es distinta: preservar polifenoles vivos y unirlos a especias amazónicas para máxima absorción.',
      },
      rows: [
        {
          metric: 'Color del grano',
          conventional: 'Marrón - transformación natural de la fermentación y el tueste.',
          oro: 'Púrpura vivo - antocianinas y pigmentos originales intactos.',
        },
        {
          metric: 'Tecnología de proceso',
          conventional: '5–7 días de fermentación + tueste (en procesos industriales hasta 180 °C) para aroma chocolatero.',
          oro: '0% fermentación y 0% tueste. Estabilización suave al vacío con tecnología propia.',
          highlight: '0% FERMENTACIÓN',
        },
        {
          metric: 'Antioxidantes vivos',
          conventional: 'La fermentación y el calor reducen buena parte de flavanoles (hasta 80–90% en tuestes intensos).',
          oro: 'De 4× a 10× más flavonoles y antocianinas vivas preservadas desde cosechas de altura.',
          highlight: '4–10× MÁS POTENCIA',
        },
        {
          metric: 'Perfil sensorial',
          conventional: 'Notas clásicas de chocolate, frutos secos, cacao tostado y acidez de fermentación.',
          oro: 'Sin notas de tueste ni acidez acética. Fruta silvestre + especias amazónicas para máxima absorción.',
          highlight: 'SINERGIA AMAZÓNICA',
        },
        {
          metric: 'Objetivo y uso',
          conventional: 'Arte chocolatero clásico: tabletas, bombonería, cobertura y repostería fina.',
          oro: 'Nutrición funcional, gastronomía de autor y ceremonia con energía limpia de 4–6 h.',
          highlight: 'OTRA MISIÓN',
        },
        {
          metric: 'Origen y modelo',
          conventional: 'Desde fino de aroma artesanal hasta cacao masivo de bolsa, según cada fabricante.',
          oro: 'Exclusivo de chakras en Zamora (700–1,400 m) bajo Trato Directo (+200–250% sobre el mercado).',
          highlight: 'BOSQUE VIVO',
        },
      ],
    },
    synergy: {
      eyebrow: 'ARQUITECTURA DE FÓRMULA • 4 FUERZAS UNIDAS',
      title: 'Más que grano crudo: sinergia amazónica de máxima absorción',
      subtitle:
        'Un grano excepcional no basta si tu cuerpo absorbe solo una fracción. Cada bloque une materia prima relicta, terruño de montaña, tecnología propia sin tueste y especias amazónicas que multiplican su aprovechamiento.',
      pillars: [
        {
          num: '01',
          tag: 'MATERIA PRIMA',
          title: 'Cacao Nacional relicto de origen',
          description:
            'Árboles heredados en la cuna genética del cacao de hace 5,300 años, sin mezclas con clones industriales ni relleno.',
        },
        {
          num: '02',
          tag: 'TERRUÑO',
          title: 'Chakras vivas a 700–1,400 m',
          description:
            'Noches frías de montaña que protegen el fruto sin fungicidas y ríos limpios que elevan la pureza mineral y fenólica.',
        },
        {
          num: '03',
          tag: 'TECNOLOGÍA PROPIA',
          title: '0% fermentación y vacío suave',
          description:
            'Estabilización delicada con tecnología propia en ambiente controlado para preservar flavanoles, aroma fresco y color púrpura.',
        },
        {
          num: '04',
          tag: 'SINERGIA DE ESPECIAS',
          title: 'Botánicos amazónicos activadores',
          description:
            'Molido junto a especias raras de la selva - ishpingo, vainilla nativa, flor de Jamaica, pimienta negra, ají, guayusa, maca y copaiba - que optimizan la absorción real y redondean cada nota.',
        },
      ],
      worldsEyebrow: 'TRES MUNDOS EN UN SOLO BLOQUE',
      worldsTitle: 'Diseñado para tu rendimiento, tu mesa y tus ceremonias',
      worlds: [
        {
          tag: '01 · NUTRICIÓN FUNCIONAL',
          title: 'Energía limpia y biodisponibilidad',
          description:
            'Flavanoles protegidos y teobromina suave de 4–6 h junto a cofactores botánicos para aprovechar cada miligramo activo.',
        },
        {
          tag: '02 · GOURMET Y ALTA COCINA',
          title: 'Aromática compleja de selva alta',
          description:
            'Frutos rojos silvestres, flor de canela amazónica y textura sedosa para degustación directa, maridajes y cocina de autor.',
        },
        {
          tag: '03 · USO CEREMONIAL',
          title: 'Presencia cálida y lúcida',
          description:
            'Pasta entera de cacao vivo con especias sagradas de la Amazonía en porciones de 40 g para introspección y círculos.',
        },
      ],
      ctaPrompt: 'Conoce los lotes formulados bajo esta arquitectura:',
      ctaBtn: 'Ver cosechas y fórmulas disponibles →',
    },
    homeLots: {
      eyebrow: 'EDICIONES DE BOSQUE VIVO • ZAMORA-CHINCHIPE (700–1,400 M)',
      title: 'Cosechas numeradas disponibles ahora',
      subtitle:
        'Cada lote nace en chakras de montaña en Zamora-Chinchipe, se formula en pasta viva con especias amazónicas para máxima absorción y se sella al vacío directamente en origen.',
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
        'En las montañas de 700–1,400 m de Zamora-Chinchipe, la altitud nutre un cacao rico en polifenoles. Al unir el grano vivo con especias amazónicas activadoras, tu cuerpo aprovecha con mayor eficacia cada compuesto activo.',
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
          tag: 'Teobromina Nativa',
          title: 'Enfoque Mental sin Nerviosismo',
          description:
            'Su genética ancestral prioriza teobromina natural suave en lugar de cafeína agresiva: enfoque claro durante 4–6 h sin taquicardia ni bajón.',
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
          tag: 'Sinergia + Flavanoles',
          title: 'Biodisponibilidad y Metabolismo',
          description:
            'Las especias amazónicas protegen los flavanoles durante la digestión para multiplicar su absorción real y apoyar el metabolismo y las arterias.',
        },
        {
          num: '05',
          tag: 'Prebióticos Naturales',
          title: 'Microbiota Intestinal y Defensas',
          description:
            'Sus polifenoles complejos llegan intactos al intestino para nutrir tus bacterias benéficas. Fortalece tu inmunidad natural.',
        },
        {
          num: '06',
          tag: '8–10× Más Antioxidantes',
          title: 'Potencia Antioxidante Celular',
          description:
            'Antocianinas y flavonoles vivos conservados sin tostar, con una densidad fitoquímica muy superior a la que permite el procesado térmico tradicional.',
        },
      ],
      disclaimer:
        'Alimento funcional 100% natural de grano entero pelado (sin cascarilla) con especias amazónicas. No es un medicamento ni sustituye tratamiento médico.',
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
        'Explora los bloques disponibles de la cosecha actual, agrega uno o varios a tu pedido y confirma por WhatsApp.',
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
          ? `Hoy tenemos ${count} ${count === 1 ? 'bloque artesanal disponible' : 'bloques artesanales disponibles'} con peso exacto verificado. Arma tu pedido en 1 toque y envíalo directo por WhatsApp sin cuentas ni formularios.`
          : 'Escríbenos por WhatsApp para reservar tu bloque de la próxima cosecha en preparación.',
      closingBtn: 'Comprar ahora - Ver bloques →',
      closingWaBtn: 'Consultar por WhatsApp',
    },
    showcase: {
      eyebrow: 'TIENDA • CACAO DE BIOSFERA VIVA DE ALTURA',
      title: 'Elige tu Cacao Púrpura',
      subtitle:
        'Añadas limitadas de chakras en Zamora-Chinchipe (700–1,400 m): pasta viva formulada con especias amazónicas para máxima absorción, sellada al vacío en origen en bloques únicos numerados.',
      provenancePillars: [
        'Bosque intacto · Chakras 700–1,400 m',
        'Sinergia amazónica · Alta absorción',
        'Sellado al vacío en Zamora · Aroma intacto',
        'Trato Directo · Tiraje numerado',
      ],
      step1Eyebrow: 'PASO 1 · ELIGE LA COSECHA',
      step1Title: '¿Qué cosecha quieres probar?',
      step1Hint:
        'Cada micro-lote refleja su altitud, sinergia botánica amazónica y tiraje finito - elige una pieza para nutrición funcional, gastronomía o uso ceremonial.',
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
        '1. Elige tus cosechas y agrega uno o varios bloques al pedido',
        '2. Revisa los números de lote, gramaje y suma total en vivo',
        '3. Compra por WhatsApp con el resumen completo listo para Servientrega',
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
        'Cada bloque es una pieza única numerada de una cosecha finita de Zamora, formulada con especias amazónicas y sellada herméticamente al vacío en origen para preservar sus aceites esenciales y potencia viva. El envío por Servientrega se calcula aparte al confirmar tu ciudad en WhatsApp.',
      blockPrefix: 'BLOQUE',
      statusAvailable: 'DISPONIBLE',
      plusShipping: '+ envío Servientrega',
      reserveCta: 'Reservar en WhatsApp →',
      servingsFormat: (cups) => `≈ ${cups} tazas de 20 g`,
      availableShort: (count) => `${count} disp.`,
      noLotsFallback: 'Próxima cosecha en preparación. Escríbenos por WhatsApp para reservar.',
    },
    origin: {
      eyebrow: 'TERROIR ZAMORA-CHINCHIPE (700–1,400 M) • BOSQUE INTACTO',
      title: 'Chakras de Zamora: cacao de bosque vivo',
      subtitle:
        'Cultivado bajo sombra de bosque amazónico en fincas tradicionales, lejos de monocultivos y químicos: la pureza viene de un ecosistema vivo y se confirma por lote en laboratorio, no con sellos comprados.',
      pillars: [
        {
          num: '01',
          tag: '5,300+ AÑOS · CUNA DEL CACAO',
          title: 'Genética ancestral heredada en Zamora',
          body: 'En Zamora-Chinchipe se domesticó por primera vez el cacao hace más de 5,300 años. Aquí sobreviven árboles Nacional originales con aroma floral, sabor frutal y energía suave sin bajón.',
        },
        {
          num: '02',
          tag: '700–1,400 M · CHAKRAS DE BOSQUE',
          title: 'Altura, noches frescas y abejas meliponas',
          body: 'Las noches frías de montaña protegen al cacao de hongos sin fungicidas y los ríos limpios nutren el suelo. Bajo los frutales habitan abejas meliponas (pequeñas abejas nativas sin aguijón que solo sobreviven donde no hay químicos).',
        },
        {
          num: '03',
          tag: 'TRATO DIRECTO · SELLADO EN ORIGEN',
          title: 'Conservar el bosque vivo y sellar el aroma en Zamora',
          body: 'Pagamos a las familias +200–250% sobre el mercado para que cuidar el bosque sea más rentable que talarlo, y sellamos al vacío en Zamora preservando íntegros sus aceites esenciales y compuestos activos.',
        },
      ],
      zamoraTitle: 'Origen Zamora & Proyecto TZNK',
      zamoraBody:
        'Recolección directa bajo modelo Direct Trade en chakras policultivo de Zamora-Chinchipe (700–1,400 m) junto a familias productoras y comunidades locales de la provincia. Pasta formulada con botánicos amazónicos y sellada herméticamente al vacío en origen en bolsa metalizada con QR-pasaporte TZNK.',
      tznkBadge: 'TRAZABILIDAD VERIFICADA • INCA TRAIL FOODS',
      tznkLinkLabel: 'Verificar en incatrailfoods.com ↗',
      founderRole: 'FUNDADOR • THE INCA TRAIL FOODS / CACAO ZAMORA',
      founderName: 'Eugenio Ayachui',
      founderBio:
        'Ingeniero de procesos alimentarios en Zamora, Ecuador. Creador de la plataforma tecnológica que preserva el cacao púrpura vivo sin fermentar.',
      packagingTag: 'SELLADO EN ZAMORA + QR TZNK',
      packagingMeta: 'AROMA Y POTENCIA INTACTOS',
      packagingCaption:
        'Sellado hermético al vacío directamente en origen (Zamora) para preservar aceites esenciales, frescura viva y peso exacto.',
      terroirTag: 'CHAKRA POLICULTIVO • ZAMORA',
      terroirMeta: '700–1,400 m · BOSQUE INTACTO',
      terroirCaption:
        'Bosque comestible multiestrato con frutales, maderables nativos y cacao Nacional relicto en Zamora-Chinchipe.',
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
        'A las 24 provincias del Ecuador - costo calculado según tu ciudad y pagado por separado.',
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
          a: 'Tiene un perfil botánico fresco de frutos rojos, ciruela silvestre y notas florales amazónicas, equilibrado por especias raras de la selva y panela orgánica de montaña - sin notas de tueste ni acidez fermentativa. Es un perfil distinto al del chocolate clásico, pensado para tu taza diaria funcional, gastronomía y ceremonias.',
        },
        {
          id: 'chocolate-fino',
          q: '¿Esto significa que el chocolate fino artesanal es inferior o que compiten contra los chocolateros?',
          a: 'En absoluto. Admiramos profundamente el trabajo de los maestros chocolateros de calidad: fermentar y tostar con precisión es un arte necesario para crear el aroma, el brillo y la textura del gran chocolate. Nosotros aplicamos otra tecnología a la materia prima porque nuestra tarea es distinta: preservar intacta la bioquímica viva del grano y unirla a especias amazónicas para máxima absorción.',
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
          q: '¿Por qué priorizan pureza de bosque intacto y análisis de laboratorio en vez de un sello comercial?',
          a: 'Los sellos comerciales imponen costos anuales altos a pequeñas familias sin impedir monocultivos ni listados químicos permitidos. Nuestros árboles crecen en chakras de bosque intacto (700–1,400 m) sin agroquímicos, verificamos cada lote en laboratorio (cero pesticidas y metales mínimos) y sellamos al vacío en Zamora. Si te interesa ver los números exactos, puedes abrir nuestro Códice Biohacker opcional.',
        },
        {
          id: 'valor',
          q: '¿Por qué este cacao de Zamora-Chinchipe es distinto en valor al cacao comercial o de bolsa?',
          a: 'El cacao de bolsa viene de volumen masivo en tierras bajas. El nuestro crece en chakras de 700–1,400 m con maduración lenta y noches frescas sin fungicidas. Pagamos Trato Directo (+200–250%) para conservar el bosque; dividido en dosis diarias de 20 g, cada taza cuesta comparable a un buen café de especialidad.',
        },
        {
          id: 'agotado',
          q: 'Si un micro-lote aparece agotado, ¿puedo reservar el próximo?',
          a: 'Sí. Cada cosecha de montaña en Zamora-Chinchipe tiene un tiraje limitado de bloques numerados. Si tu añada favorita se agotó o buscas un gramaje específico, únete sin costo a nuestro Club ORO PÚRPURA en WhatsApp o anótate en la lista prioritaria y te avisamos antes del lanzamiento.',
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
    club: {
      eyebrow: 'CLUB WHATSAPP • COSECHAS Y COMUNIDAD',
      title: 'Únete al Club ORO PÚRPURA en WhatsApp',
      body: 'Recibe aviso anticipado de nuevos micro-lotes de Zamora antes de su publicación, recetas de sinergia amazónica, notas de cata y cupos de cosecha directa.',
      ctaLabel: 'Unirme al Club WhatsApp →',
      chipLabel: 'Club WhatsApp ↗',
      footerLabel: 'Club WhatsApp',
      mobileLinkLabel: 'Club ORO PÚRPURA (WhatsApp) ↗',
      waitlistBtn: 'Unirme al Club WhatsApp →',
      traceBtn: 'Unirme al Club WhatsApp →',
      codexBtn: 'Unirme al Club WhatsApp',
    },
    codexPortal: {
      navLabel: 'Biohacker',
      benefitsTag: 'MODO BIOHACKER · LECTURA TÉCNICA OPCIONAL',
      benefitsText:
        '¿Quieres revisar cifras exactas de epicatequina, relación teobromina/cafeína y análisis de laboratorio?',
      benefitsCta: 'Abrir Códice Científico →',
      originEyebrow: 'SECCIÓN OPCIONAL · CÓDICE BIOHACKER Y CIENCIA DEL TERROIR',
      originTitle: 'Curiosidades para biohackers: moléculas, abejas meliponas y analítica',
      originBody:
        'Si disfrutas entender la bioquímica detrás de lo que tomas, entra a nuestro dossier técnico: qué moléculas sobreviven al evitar fermentación y tueste, por qué las abejas meliponas prueban que no existen químicos y cómo se compara este cacao frente a sellos comerciales.',
      originPills: [
        'Epicatequina y relación T/C',
        'Por qué importan las meliponas',
        'Bosque Intacto vs. USDA/EU Bio',
        'Glosario de laboratorio A–Z',
      ],
      originCta: 'Explorar Códice Biohacker →',
      drawerText: '¿Quieres ver el desglose molecular y el glosario de términos?',
      drawerCta: 'Abrir Códice Biohacker (/ciencia) →',
      footerLink: 'Códice Biohacker (/ciencia)',
    },
    cart: {
      headerLabel: 'Pedido',
      headerAriaLabel: (count, total) =>
        count > 0
          ? `Abrir pedido actual: ${count} ${count === 1 ? 'bloque' : 'bloques'}, total ${total} USD`
          : 'Abrir resumen de pedido (vacío)',
      railEyebrow: 'TU SELECCIÓN EN VIVO',
      drawerTitle: 'Tu Pedido ORO PÚRPURA',
      itemCountBadge: (count) =>
        count === 1 ? '1 bloque' : `${count} bloques`,
      emptyTitle: 'Aún no has sumado bloques',
      emptyBody:
        'Agrega uno o varios bloques numerados (incluso de diferentes cosechas) y enviaremos el resumen exacto con lotes y total a WhatsApp.',
      emptyExploreBtn: 'Explorar bloques disponibles →',
      emptyConsultationLabel: '¿Dudas antes de elegir? Consultar por WhatsApp',
      clearBtn: 'Vaciar',
      removeBlockAria: (blockId, lotId) => `Quitar bloque ${blockId} de ${lotId}`,
      lotsIncludedLabel: 'Lotes incluidos',
      totalWeightLabel: 'Peso neto total',
      totalCupsLabel: (cups) => `≈ ${cups} tazas de 20 g`,
      cityLabel: 'Ciudad de envío (opcional)',
      cityPlaceholder: 'Ej. Quito, Guayaquil, Cuenca…',
      totalLabel: 'Total estimado',
      shippingExtraNote: '+ envío Servientrega calculado en WhatsApp',
      checkoutWhatsappBtn: (total) => `Comprar en WhatsApp · ${total} →`,
      whatsappWithCartLabel: (total) => `Comprar pedido en WhatsApp (${total}) →`,
      headerWhatsappOrderLabel: (total) => `WhatsApp · ${total}`,
      addToCartCta: '+ Agregar al pedido',
      inCartCta: '✓ En tu pedido · Quitar',
      inCartPill: 'EN TU PEDIDO',
      lotInCartBadge: (count) =>
        count === 1 ? '✓ 1 en pedido' : `✓ ${count} en pedido`,
      quickBuySingleCta: 'Solo este bloque →',
      orderFullCartCta: (total) => `WhatsApp pedido (${total}) →`,
      addAndOrderAllCta: (total) => `Sumar y pedir (${total}) →`,
      dockLotsSummary: (lotIds) =>
        lotIds.length === 1
          ? lotIds[0]
          : lotIds.length <= 2
            ? lotIds.join(' + ')
            : `${lotIds.slice(0, 2).join(', ')} +${lotIds.length - 2}`,
      dockMetaSummary: (count, totalGrams) =>
        `${count} ${count === 1 ? 'bloque' : 'bloques'} · ${totalGrams} g`,
      dockReviewBtn: 'Ver pedido',
      dockWhatsappBtn: 'WhatsApp →',
      homeQuickPickTitle: 'Agrega un bloque directo a tu pedido:',
      homeQuickPickHint: 'Toca un bloque para sumarlo o quitarlo',
      homeMoreBlocksLink: (extraCount) =>
        extraCount > 0 ? `+${extraCount} más en vitrina →` : 'Ver detalle del lote →',
      homeSelectedFromLot: (count) =>
        count === 1 ? '1 bloque de este lote en tu pedido' : `${count} bloques de este lote en tu pedido`,
      toastAdded: (blockId, total) => `Bloque ${blockId} agregado · Total ${total}`,
      toastRemoved: (blockId) => `Bloque ${blockId} quitado del pedido`,
      reconciledRemovedBanner: (count) =>
        count === 1
          ? '1 bloque de tu selección previa se vendió recientemente y fue retirado automáticamente.'
          : `${count} bloques de tu selección previa se vendieron recientemente y fueron retirados automáticamente.`,
      dismissNoticeAria: 'Cerrar aviso',
      traceAddBlockBtn: '+ Agregar este bloque al pedido',
      traceInCartBtn: '✓ Bloque en tu pedido · Quitar',
      traceBuyCartBtn: (total) => `Comprar pedido en WhatsApp (${total}) →`,
    },
    footer: {
      address: 'Zamora, Zamora-Chinchipe, Ecuador',
      ecosystem:
        'oropurpura.incatrailfoods.com • ORO PÚRPURA - Un proyecto de The Inca Trail Foods / Cacao Zamora',
      rights: '© 2026 ORO PÚRPURA • ORIGEN 5300',
    },
  },
  en: {
    meta: {
      title: "ORO PÚRPURA - It's not chocolate. It's living purple cacao.",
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
        `HIGHLAND ZAMORA-CHINCHIPE MICRO-LOTS (700–1,400 M) • LIVING PASTE + AMAZONIAN SPICES • 0% FERMENTATION • AVAILABLE: ${count} ${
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
      synergy: 'Synergy',
      benefits: 'Benefits',
      howToUse: 'How to Use',
      origin: 'Origin',
      b2b: 'B2B',
      faq: 'FAQ',
      buyCta: 'Buy',
      whatsappDirect: 'WhatsApp',
    },
    hero: {
      eyebrow: 'ZAMORA-CHINCHIPE CHAKRAS (700–1,400 M) • 5,300+ YR ORIGIN • INTACT FOREST',
      h1: "IT'S NOT CHOCOLATE. IT'S LIVING PURPLE CACAO.",
      subtitle:
        'Unfermented, unroasted heirloom purple cacao paste from Zamora-Chinchipe chakras, crafted in synergy with rare Amazonian spices for maximum bioactive absorption, silky flavor, and clean 4–6 hour energy.',
      chips: [
        'Relic Nacional · 700–1,400 m',
        '0% fermentation · 0% roasted · vacuum-sealed',
        'Amazonian spice synergy · Direct Trade',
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
      eyebrow: 'TWO TECHNOLOGIES • 6 CLEAR DIFFERENCES',
      title: 'Why is our cacao purple while traditional chocolate is brown?',
      subtitle:
        'On the tree, cacao is vibrant purple. Fermentation and roasting - reaching up to 180 °C in industrial runs - are the craft required to build classic chocolate flavor. We respect fine chocolate makers; we simply take a different technological path because our goal is different: keeping the bean’s living biochemistry intact.',
      colMetric: 'Parameter',
      colConventional: 'Chocolate Route',
      colOro: 'ORO PÚRPURA',
      photoAlt:
        'Macro comparison on honed pale Andean stone in morning sunlight with violet-mauve caustics: unfermented living purple cacao bean, roasted brown chocolate-route bean, and dense Oro Púrpura paste wedge with crushed nibs.',
      photoLegendLeft: 'Living bean · Purple',
      photoLegendMid: 'Roasted bean · Brown',
      photoLegendRight: 'Oro Púrpura paste',
      photoCaption:
        'Left: intact anthocyanins and polyphenols in a raw living bean. Center: the brown bean transformed by fermentation and chocolate roasting. Right: our living unroasted paste.',
      ctaPrompt: 'Ready to taste the difference in your cup?',
      ctaBtn: 'Browse available blocks →',
      craftBoundary: {
        tag: 'TWO TECHNOLOGIES • ZERO RIVALRY',
        title: 'We deeply respect fine bean-to-bar chocolate makers',
        body: 'Fine-aroma craft chocolate is an extraordinary art: skillful fermentation and roasting are essential to create classic chocolate aroma, snap, and sheen. We are not competing against great chocolate - we simply approach the same noble raw material with another technology because our mission is different: preserving living polyphenols and pairing them with Amazonian spices for maximum absorption.',
      },
      rows: [
        {
          metric: 'Bean color',
          conventional: 'Brown - a natural transformation built by fermentation and roasting.',
          oro: 'Vibrant purple - native living anthocyanins preserved intact.',
        },
        {
          metric: 'Process tech',
          conventional: '5–7 days fermentation + roasting (up to 180 °C in industrial runs) to build chocolate aroma.',
          oro: '0% fermentation. 0% roasting. Proprietary gentle vacuum stabilization.',
          highlight: '0% FERMENTATION',
        },
        {
          metric: 'Living antioxidants',
          conventional: 'Fermentation and heat reduce native flavanols (up to 80–90% in intense industrial roasts).',
          oro: '4× to 10× higher living flavanols and anthocyanins preserved from highland trees.',
          highlight: '4–10× HIGHER',
        },
        {
          metric: 'Sensory profile',
          conventional: 'Classic chocolate notes, roasted cocoa depth, toasted nuttiness, and fermented brightness.',
          oro: 'No roasted notes or acetic tang. Wild berries + Amazonian spices for maximum uptake.',
          highlight: 'AMAZONIAN SYNERGY',
        },
        {
          metric: 'Purpose & use',
          conventional: 'Classic chocolate craft: tasting bars, bonbons, couverture, and fine pastry.',
          oro: 'Functional nutrition, signature gastronomy & ritual with clean 4–6 h energy.',
          highlight: 'DIFFERENT MISSION',
        },
        {
          metric: 'Origin & model',
          conventional: 'Ranges from artisan fine-flavor beans to mass bulk supply depending on maker.',
          oro: 'Exclusively Zamora chakras (700–1,400 m) under Direct Trade (+200–250% above exchange).',
          highlight: 'LIVING FOREST',
        },
      ],
    },
    synergy: {
      eyebrow: 'FORMULA ARCHITECTURE • 4 COMPOUNDING PILLARS',
      title: 'Beyond raw beans: Amazonian spice synergy for maximum absorption',
      subtitle:
        'Great raw cacao is only half the story if your body absorbs a fraction. Each block unites relic genetics, montane terroir, proprietary unroasted stabilization, and activating rainforest spices.',
      pillars: [
        {
          num: '01',
          tag: 'RAW MATERIAL',
          title: 'Relic Nacional Genetics',
          description:
            'Heirloom trees preserved inside cacao’s 5,300-year genetic birthplace - never diluted with modern bulk commodity clones.',
        },
        {
          num: '02',
          tag: 'TERROIR',
          title: 'Mountain Chakras (700–1,400 m)',
          description:
            'Cool mountain nights curb fungi naturally without sprays while clean mountain rivers build mineral and polyphenol richness.',
        },
        {
          num: '03',
          tag: 'PROPRIETARY TECH',
          title: '0% Fermentation & Gentle Vacuum',
          description:
            'Proprietary low-oxygen vacuum stabilization protects active flavanols, virgin cacao butter lipids, and vivid purple color.',
        },
        {
          num: '04',
          tag: 'SPICE SYNERGY',
          title: 'Activating Amazonian Botanicals',
          description:
            'Milled with rare jungle spices - ishpingo, native vanilla, hibiscus, black pepper, ají, guayusa, maca, and copaiba - to shield actives in digestion, maximize uptake, and round out tasting depth.',
        },
      ],
      worldsEyebrow: 'ONE LIVING BLOCK, THREE REALMS',
      worldsTitle: 'Built for daily focus, gastronomy, and ceremonial rituals',
      worlds: [
        {
          tag: '01 · FUNCTIONAL NUTRITION',
          title: 'Bioavailable vitality without jitters',
          description:
            'Protected flavanols and 4–6 h theobromine clarity paired with forest cofactors so every milligram works harder.',
        },
        {
          tag: '02 · GOURMET GASTRONOMY',
          title: 'Complex highland rainforest aromatics',
          description:
            'Wild berries, Amazonian cinnamon blossom, and velvet texture suited for direct tasting, pairings, and pastry craft.',
        },
        {
          tag: '03 · CEREMONIAL USE',
          title: 'Clear presence & grounded warmth',
          description:
            'Whole unroasted cacao paired with traditional Amazonian botanicals in 40 g ritual servings for meditation and circles.',
        },
      ],
      ctaPrompt: 'Explore the limited harvests crafted with this synergy architecture:',
      ctaBtn: 'View harvests & botanical formulas →',
    },
    homeLots: {
      eyebrow: 'LIVING-BIOSPHERE HARVESTS • ZAMORA-CHINCHIPE (700–1,400 M)',
      title: 'Numbered harvests available now',
      subtitle:
        'Each lot grows in traditional mountain forest chakras in Zamora-Chinchipe, is milled into living paste with Amazonian spices for peak absorption, and is vacuum-sealed at origin.',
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
        'At 700–1,400 m in Zamora-Chinchipe, mountain altitude nourishes cacao rich in polyphenols. Pairing unroasted whole seed with activating Amazonian spices lets your body absorb far more of every active compound.',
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
          tag: 'Native Theobromine',
          title: 'Calm Focus Without Jitters',
          description:
            'Heirloom mountain genetics favor gentle theobromine over harsh caffeine, elevating cerebral flow for 4–6 hours without racing pulse or a crash.',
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
          tag: 'Spices + Flavanols',
          title: 'Bioavailability & Metabolism',
          description:
            'Amazonian spices shield living flavanols during digestion to multiply real uptake while supporting arterial and metabolic balance.',
        },
        {
          num: '05',
          tag: 'Natural Prebiotics',
          title: 'Gut Microbiome & Immunity',
          description:
            'Complex plant polyphenols reach the colon intact to nourish beneficial gut bacteria and strengthen natural immunity.',
        },
        {
          num: '06',
          tag: '8–10× More Antioxidants',
          title: 'Cellular Antioxidant Shield',
          description:
            'Unroasted purple anthocyanins and polyphenols at 700–1,400 m preserve a phytochemical density far beyond what thermal chocolate processing retains.',
        },
      ],
      disclaimer:
        '100% natural functional food made from whole peeled cacao nibs (hull-free) with Amazonian spices. Not a medicine and does not replace medical care.',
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
        'Browse available numbered blocks from the current harvest, add one or more to your order, and confirm via WhatsApp.',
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
          ? `${count} ${count === 1 ? 'artisan block is' : 'artisan blocks are'} available today with verified exact weight. Build your order in 1 tap and send directly to WhatsApp with zero accounts or forms.`
          : 'Message us on WhatsApp to reserve a block from our upcoming harvest.',
      closingBtn: 'Buy now - View blocks →',
      closingWaBtn: 'Ask on WhatsApp',
    },
    showcase: {
      eyebrow: 'SHOP • LIVING-BIOSPHERE HIGHLAND CACAO',
      title: 'Choose Your Purple Cacao',
      subtitle:
        'Limited harvests from Zamora-Chinchipe forest chakras (700–1,400 m): unfermented, unroasted living cacao paste milled with Amazonian spices for maximum absorption and vacuum-sealed into numbered blocks.',
      provenancePillars: [
        'Intact-forest chakras · 700–1,400 m',
        'Amazonian spice synergy · Peak uptake',
        'Vacuum-sealed in Zamora · Aromatics locked',
        'Direct Trade · Numbered runs',
      ],
      step1Eyebrow: 'STEP 1 · PICK YOUR HARVEST',
      step1Title: 'Which harvest would you like to try?',
      step1Hint:
        'Each micro-lot reflects its mountain altitude, Amazonian botanical blend, and finite edition size - choose a piece for functional nutrition, gourmet tasting, or ceremony.',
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
        '1. Pick harvests & add one or more numbered blocks to your order',
        '2. Review lot numbers, net weight & live total sum',
        '3. Send to WhatsApp with full order summary ready for Servientrega',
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
        'Each block is a unique hand-cut piece from a finite Zamora chakra vintage (700–1,400 m), milled with Amazonian spices and hermetically vacuum-sealed in Zamora to preserve essential oils and living freshness. Servientrega shipping across Ecuador is calculated separately on WhatsApp.',
      blockPrefix: 'BLOCK',
      statusAvailable: 'AVAILABLE',
      plusShipping: '+ Servientrega shipping',
      reserveCta: 'Reserve on WhatsApp →',
      servingsFormat: (cups) => `≈ ${cups} cups (20 g)`,
      availableShort: (count) => `${count} avail.`,
      noLotsFallback: 'Next harvest in preparation. Message us on WhatsApp to reserve.',
    },
    origin: {
      eyebrow: 'ZAMORA-CHINCHIPE (700–1,400 M) • INTACT FOREST',
      title: 'Zamora Chakras: Living-Biosphere Cacao',
      subtitle:
        'Grown beneath native Amazonian canopy in mountain forest gardens, never in chemical monocultures - so purity comes from a living ecosystem and lab testing rather than bought paper seals.',
      pillars: [
        {
          num: '01',
          tag: '5,300+ YEARS · CRADLE OF CACAO',
          title: 'Ancestral heirloom genetics still standing',
          body: 'Zamora-Chinchipe is where cacao was first domesticated over 5,300 years ago. Ancient Nacional trees here preserve bright floral aromas and gentle, long-lasting energy unlike industrial clones.',
        },
        {
          num: '02',
          tag: '700–1,400 M · LIVING FOREST CHAKRA',
          title: 'Mountain canopy, cool nights & stingless melipona bees',
          body: 'Cool mountain nights naturally curb tree fungi without fungicides, clear rivers keep soils clean, and cacao grows beside fruit trees and timber where wild melipona bees thrive (tiny stingless native bees that only survive where zero agrochemicals exist).',
        },
        {
          num: '03',
          tag: 'DIRECT TRADE · VACUUM SEALED AT ORIGIN',
          title: 'Protecting standing forest & sealing aroma in Zamora',
          body: 'We pay farming families +200–250% above market benchmarks so conserving living chakras beats clearing forest - and hermetically vacuum-seal each block in Zamora to lock in fresh essential oils and bioactives.',
        },
      ],
      zamoraTitle: 'Zamora Origin & Proyecto TZNK',
      zamoraBody:
        'Direct Trade harvest in Zamora-Chinchipe chakras (700–1,400 m) with partner farming families and local communities across the province. Milled with rare Amazonian botanicals and hermetically vacuum-sealed at origin in a metallized pouch with a TZNK QR passport.',
      tznkBadge: 'VERIFIED TRACEABILITY • INCA TRAIL FOODS',
      tznkLinkLabel: 'Verify at incatrailfoods.com ↗',
      founderRole: 'FOUNDER • THE INCA TRAIL FOODS / CACAO ZAMORA',
      founderName: 'Eugenio Ayachui',
      founderBio:
        'Food process innovation engineer in Zamora, Ecuador. Creator of the platform preserving living unfermented purple cacao.',
      packagingTag: 'VACUUM SEALED IN ZAMORA',
      packagingMeta: 'AROMA & POTENCY SEALED',
      packagingCaption:
        'Origin-sealed in a metallized barrier pouch in Zamora with exact block weight and TZNK QR to preserve volatile essential oils and living freshness.',
      terroirTag: 'POLYCULTURE CHAKRA • ZAMORA',
      terroirMeta: '700–1,400 m · INTACT FOREST',
      terroirCaption:
        'Relic Ancestral Nacional grown under native Amazonian timber and fruit canopy in Zamora-Chinchipe.',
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
        'Across all 24 provinces of Ecuador - calculated by city and paid separately.',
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
          a: 'It delivers a bright botanical profile of wild plum, berries, and Amazonian florals balanced by rare rainforest spices and organic mountain panela - without roasted cacao notes or fermentative tang. It offers a distinct sensory path from classic chocolate, crafted for functional daily cups, fine cuisine, and ceremonies.',
        },
        {
          id: 'fine-chocolate',
          q: 'Does this mean fine craft chocolate is inferior, or are you competing with chocolate makers?',
          a: 'Not at all. We deeply respect quality bean-to-bar chocolate makers - precise fermentation and roasting are indispensable arts for creating classic chocolate aroma, snap, and sheen. We simply apply a different technology to the same raw bean because our mission is different: keeping its living biochemistry intact and uniting it with Amazonian spices for peak absorption.',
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
          q: 'Why do you rely on intact-forest purity and lab testing instead of commercial organic stamps?',
          a: 'Paid certifications add heavy annual fees onto small mountain families without stopping monocultures or allowed chemical sprays. Instead, our trees grow inside agrochemical-free polyculture chakras (700–1,400 m), every harvest undergoes lab screening for zero pesticides and ultra-low heavy metals, and blocks are vacuum-sealed in Zamora. Curious readers can inspect all metrics in our optional Biohacker Codex.',
        },
        {
          id: 'value',
          q: 'Why is Zamora-Chinchipe living mountain cacao valued differently from commodity cacao?',
          a: 'Exchange cacao comes from mass lowland tonnage. Our relic trees grow on 700–1,400 m forest slopes without mechanization: slow ripening, cool fungicide-free nights, and rich active flavanols. Direct Trade (+200–250% above market) keeps standing rainforest intact - and divided into 20 g cups, each serving compares to specialty coffee.',
        },
        {
          id: 'waitlist',
          q: 'If a micro-lot is sold out, can I reserve the next harvest?',
          a: 'Yes. Each mountain harvest in Zamora-Chinchipe yields a strictly limited run of numbered blocks. If your favorite vintage is sold out, join our free ORO PÚRPURA WhatsApp Club or priority list to get early access before public release.',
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
    club: {
      eyebrow: 'WHATSAPP CLUB • HARVEST DROPS & COMMUNITY',
      title: 'Join the ORO PÚRPURA WhatsApp Club',
      body: 'Get early alerts when new Zamora micro-lots are released, Amazonian synergy recipes, tasting notes, and priority harvest access.',
      ctaLabel: 'Join WhatsApp Club →',
      chipLabel: 'WhatsApp Club ↗',
      footerLabel: 'WhatsApp Club',
      mobileLinkLabel: 'ORO PÚRPURA WhatsApp Club ↗',
      waitlistBtn: 'Join WhatsApp Club →',
      traceBtn: 'Join WhatsApp Club →',
      codexBtn: 'Join WhatsApp Club',
    },
    codexPortal: {
      navLabel: 'Biohacker',
      benefitsTag: 'BIOHACKER MODE · OPTIONAL TECHNICAL READING',
      benefitsText:
        'Want to see exact polyphenol, epicatechin, theobromine ratio, and lab screening numbers?',
      benefitsCta: 'Open Science Codex →',
      originEyebrow: 'OPTIONAL DEEP DIVE · BIOHACKER & TERROIR CODEX',
      originTitle: 'Curiosities for biohackers: molecules, Melipona ecology & lab purity',
      originBody:
        'If you enjoy examining the hard data behind what you drink, explore our dedicated dossier covering active (-)-epicatechin, T/C ratios, why stingless Melipona bees prove zero-chemical purity, and how living Zamora forest compares against certified stamps.',
      originPills: [
        'Bioactive molecules & T/C',
        'Why Melipona bees matter',
        'Intact Forest vs. USDA/EU Bio',
        'A–Z Lab Glossary',
      ],
      originCta: 'Explore the Biohacker Codex →',
      drawerText: 'Want the molecular breakdown & glossary of lab acronyms?',
      drawerCta: 'Open Biohacker Codex (/ciencia) →',
      footerLink: 'Biohacker Codex (/ciencia)',
    },
    cart: {
      headerLabel: 'Order',
      headerAriaLabel: (count, total) =>
        count > 0
          ? `Open current order: ${count} ${count === 1 ? 'block' : 'blocks'}, total ${total} USD`
          : 'Open order summary (empty)',
      railEyebrow: 'LIVE SELECTION',
      drawerTitle: 'Your ORO PÚRPURA Order',
      itemCountBadge: (count) =>
        count === 1 ? '1 block' : `${count} blocks`,
      emptyTitle: 'Your order is still empty',
      emptyBody:
        'Add one or more numbered blocks (even across different harvests) and we will send the exact lot list and total sum straight to WhatsApp.',
      emptyExploreBtn: 'Browse available blocks →',
      emptyConsultationLabel: 'Questions first? Ask via WhatsApp',
      clearBtn: 'Clear',
      removeBlockAria: (blockId, lotId) => `Remove block ${blockId} from ${lotId}`,
      lotsIncludedLabel: 'Included lots',
      totalWeightLabel: 'Total net weight',
      totalCupsLabel: (cups) => `≈ ${cups} cups (20 g)`,
      cityLabel: 'Delivery city (optional)',
      cityPlaceholder: 'e.g. Quito, Guayaquil, Cuenca…',
      totalLabel: 'Estimated total',
      shippingExtraNote: '+ Servientrega shipping calculated on WhatsApp',
      checkoutWhatsappBtn: (total) => `Buy on WhatsApp · ${total} →`,
      whatsappWithCartLabel: (total) => `Send order to WhatsApp (${total}) →`,
      headerWhatsappOrderLabel: (total) => `WhatsApp · ${total}`,
      addToCartCta: '+ Add to order',
      inCartCta: '✓ In order · Remove',
      inCartPill: 'IN YOUR ORDER',
      lotInCartBadge: (count) =>
        count === 1 ? '✓ 1 in order' : `✓ ${count} in order`,
      quickBuySingleCta: 'This block only →',
      orderFullCartCta: (total) => `WhatsApp order (${total}) →`,
      addAndOrderAllCta: (total) => `Add & order (${total}) →`,
      dockLotsSummary: (lotIds) =>
        lotIds.length === 1
          ? lotIds[0]
          : lotIds.length <= 2
            ? lotIds.join(' + ')
            : `${lotIds.slice(0, 2).join(', ')} +${lotIds.length - 2}`,
      dockMetaSummary: (count, totalGrams) =>
        `${count} ${count === 1 ? 'block' : 'blocks'} · ${totalGrams} g`,
      dockReviewBtn: 'Review',
      dockWhatsappBtn: 'WhatsApp →',
      homeQuickPickTitle: 'Quick-add a block directly to your order:',
      homeQuickPickHint: 'Tap any block to add or remove',
      homeMoreBlocksLink: (extraCount) =>
        extraCount > 0 ? `+${extraCount} more in storefront →` : 'View lot details →',
      homeSelectedFromLot: (count) =>
        count === 1 ? '1 block from this lot in your order' : `${count} blocks from this lot in your order`,
      toastAdded: (blockId, total) => `Block ${blockId} added · Total ${total}`,
      toastRemoved: (blockId) => `Block ${blockId} removed from order`,
      reconciledRemovedBanner: (count) =>
        count === 1
          ? '1 block from your previous selection was recently sold and automatically removed.'
          : `${count} blocks from your previous selection were recently sold and automatically removed.`,
      dismissNoticeAria: 'Dismiss notice',
      traceAddBlockBtn: '+ Add this block to order',
      traceInCartBtn: '✓ In your order · Remove',
      traceBuyCartBtn: (total) => `Buy order on WhatsApp (${total}) →`,
    },
    footer: {
      address: 'Zamora, Zamora-Chinchipe, Ecuador',
      ecosystem:
        'oropurpura.incatrailfoods.com • ORO PÚRPURA - A project by The Inca Trail Foods / Cacao Zamora',
      rights: '© 2026 ORO PÚRPURA • ORIGEN 5300',
    },
  },
};
