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
    exactWeightRateHint: (pricePerKg: number) => string;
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
        `MICRO-LOTES VIVOS DE ZAMORA-CHINCHIPE • 0% FERMENTACIÓN • BLOQUES ÚNICOS ($100/KG) • DISPONIBLES: ${count} ${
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
      eyebrow: 'ZAMORA-CHINCHIPE • ORIGEN 5300 AÑOS',
      h1: 'NO ES CHOCOLATE. ES CACAO PÚRPURA VIVO.',
      subtitle:
        'Pasta pura de cacao ancestral sin fermentar ni tostar. Parte trozos de tu bloque, mídelos a cucharadas y prepárala en 30 segundos para enfoque mental, circulación y vitalidad.',
      chips: [
        '100% Púrpura Nativo',
        'Hasta 10× más antioxidantes',
        'Bloques únicos de peso real',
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
      eyebrow: 'EL GRAN CONTRASTE • 5 DIFERENCIAS CLARAS',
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
          oro: '4–10× más polifenoles activos (17.0–19.5 mg/g) para tu cuerpo.',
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
      ],
    },
    homeLots: {
      eyebrow: 'MICRO-LOTES ACTIVOS HOY • PRECIO POR PESO REAL',
      title: 'Cosechas vivas disponibles ahora',
      subtitle:
        'Cada lote proviene de una comunidad Shuar específica en Zamora-Chinchipe y se corta en bloques artesanales irrepetibles.',
      viewAllBtn: (count) => `Ver todos los bloques (${count}) →`,
      chooseLotBtn: 'Comprar este lote →',
      soldOutBtn: 'Ver detalles del lote →',
      fromPrice: (price) => `Desde ${price}`,
      availableCount: (count) =>
        count === 1 ? '1 bloque disponible' : `${count} bloques disponibles`,
    },
    benefits: {
      eyebrow: 'PROPIEDADES MEDICINALES Y BENEFICIOS',
      title: '¿Qué hace el cacao púrpura vivo en tu cuerpo?',
      lead:
        'Al conservar sus polifenoles y teobromina intactos, una taza diaria actúa como un tónico vascular y cognitivo limpio.',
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
            'Aumenta el flujo sanguíneo al cerebro y mejora la concentración durante 4–6 horas, sin taquicardia ni el bajón del café.',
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
          tag: '80–95 mg GAE/g',
          title: 'Potencia Antioxidante Celular',
          description:
            'Combate la inflamación silenciosa y el envejecimiento celular. Densidad antioxidante hasta 10× mayor que el chocolate oscuro común.',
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
      afterRitualEyebrow: 'MICRO-LOTES ACTIVOS • PRECIO POR PESO REAL',
      afterRitualTitle: '¿Listo para probar tu primer bloque vivo?',
      afterRitualSub:
        'Explora los bloques disponibles del lote actual y reserva el tuyo en 1 clic por WhatsApp.',
      afterRitualBtn: 'Comprar mi bloque →',
      afterOriginEyebrow: 'ENVÍOS SERVIENTREGA (24–48 H) A LAS 24 PROVINCIAS',
      afterOriginTitle: 'Reserva tu bloque único del lote actual',
      afterOriginSub:
        'Precio exacto calculado según el peso real y la rareza de cada cosecha. El envío se calcula aparte al confirmar tu ciudad.',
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
      eyebrow: 'TIENDA • CACAO PÚRPURA VIVO',
      title: 'Elige tu Cacao Púrpura',
      subtitle:
        'Micro-lotes únicos de Zamora-Chinchipe cortados a mano. Filtra, ordena y reserva tu bloque disponible directo por WhatsApp.',
      step1Eyebrow: 'PASO 1 · ELIGE LA COSECHA',
      step1Title: '¿Qué cosecha quieres probar?',
      step1Hint:
        'El precio por kilo refleja la rareza del origen y la receta — desde $100/kg en nuestra Cosecha Clásica hasta micro-lotes de colección.',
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
        priceAsc: 'Precio $/kg: menor a mayor',
        priceDesc: 'Precio $/kg: mayor a menor',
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
      exactWeightRateHint: (pricePerKg) => `$${pricePerKg}/kg · peso real exacto`,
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
        'Pagas el peso exacto de tu bloque según la tarifa de esta cosecha. El envío por Servientrega se calcula aparte al confirmar tu ciudad en WhatsApp.',
      blockPrefix: 'BLOQUE',
      statusAvailable: 'DISPONIBLE',
      plusShipping: '+ envío Servientrega',
      reserveCta: 'Reservar en WhatsApp →',
      servingsFormat: (cups) => `≈ ${cups} tazas de 20 g`,
      availableShort: (count) => `${count} disp.`,
      noLotsFallback: 'Próxima cosecha en preparación. Escríbenos por WhatsApp para reservar.',
    },
    origin: {
      eyebrow: 'ORIGEN ZAMORA-CHINCHIPE • PROYECTO TZNK & FUNDADOR',
      title: 'Trazabilidad directa desde la cuna del cacao',
      zamoraTitle: 'Origen Zamora & Proyecto TZNK',
      zamoraBody:
        'Recolección directa en bosques montanos de Zamora-Chinchipe (900–1,362 m) junto a familias Shuar (Napurak y Los Bayanes). Cada bloque viaja al vacío en bolsa metalizada con QR-pasaporte TZNK.',
      tznkBadge: 'TRAZABILIDAD VERIFICADA • INCA TRAIL FOODS',
      tznkLinkLabel: 'Verificar en incatrailfoods.com ↗',
      founderRole: 'FUNDADOR • THE INCA TRAIL FOODS / CACAO ZAMORA',
      founderName: 'Eugenio Ayachui',
      founderBio:
        'Ingeniero de procesos alimentarios en Zamora, Ecuador. Creador de la plataforma tecnológica que preserva el cacao púrpura vivo sin fermentar.',
      packagingTag: 'EMPAQUE AL VACÍO + QR TZNK',
      packagingMeta: 'PESO REAL',
      packagingCaption: 'Bolsa metalizada al vacío con etiqueta variable del peso exacto.',
      terroirTag: 'CHAKRA SHUAR • ZAMORA',
      terroirMeta: '900–1,362 m',
      terroirCaption: 'Cacao Nacional relicto bajo dosel amazónico en Zamora-Chinchipe.',
    },
    b2b: {
      eyebrow: 'ALIADOS B2B • CAFETERÍAS, CENTROS DE RETIRO, FACILITADORES Y TIENDAS',
      title: 'Abastecimiento profesional de cacao púrpura vivo',
      priceValue: '40% DCTO',
      priceLabel: 'Descuento permanente para socios B2B sobre la tarifa de cada lote',
      minValue: 'Desde 3 kg / mes',
      minLabel: 'Pedido mínimo mensual recurrente',
      description:
        'Los socios comerciales que realizan pedidos mensuales desde 3 kg reciben un 40% de descuento en cualquier lote disponible en Quito, Guayaquil, Cuenca y Vilcabamba. Envío Servientrega aparte según tarifa.',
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
          id: 'agotado',
          q: 'Si un micro-lote aparece agotado, ¿puedo reservar el próximo?',
          a: 'Sí. Cada cosecha de Zamora-Chinchipe produce pocos kilos reales. Si tu lote preferido está agotado o buscas un gramaje específico, anótate sin costo en nuestra lista prioritaria por WhatsApp y te avisamos antes del lanzamiento.',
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
        `LIVING MICRO-LOTS FROM ZAMORA-CHINCHIPE • 0% FERMENTATION • UNIQUE BLOCKS ($100/KG) • AVAILABLE: ${count} ${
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
      eyebrow: 'ZAMORA-CHINCHIPE • 5,300-YEAR ORIGIN',
      h1: "IT'S NOT CHOCOLATE. IT'S LIVING PURPLE CACAO.",
      subtitle:
        'Pure unfermented, unroasted ancestral cacao paste. Break off chunks from your block, measure by the spoonful, and brew in 30 seconds for mental focus, circulation, and vitality.',
      chips: [
        '100% Native Purple',
        'Up to 10× more antioxidants',
        'Unique actual-weight blocks',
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
      eyebrow: 'THE CORE CONTRAST • 5 CLEAR DIFFERENCES',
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
          oro: '4–10× more active polyphenols (17.0–19.5 mg/g) intact.',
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
      ],
    },
    homeLots: {
      eyebrow: 'LIVE MICRO-LOTS TODAY • ACTUAL-WEIGHT PRICING',
      title: 'Living harvests available now',
      subtitle:
        'Each lot comes from a partner Shuar community in Zamora-Chinchipe and is hand-cut into one-of-a-kind artisan blocks.',
      viewAllBtn: (count) => `View all blocks (${count}) →`,
      chooseLotBtn: 'Buy from this lot →',
      soldOutBtn: 'View lot details →',
      fromPrice: (price) => `From ${price}`,
      availableCount: (count) =>
        count === 1 ? '1 block available' : `${count} blocks available`,
    },
    benefits: {
      eyebrow: 'MEDICINAL PROPERTIES & HEALTH BENEFITS',
      title: 'What does living purple cacao do for your body?',
      lead:
        'With polyphenols and native theobromine preserved intact, a daily cup works as a clean vascular and cognitive tonic.',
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
            'Increases cerebral blood flow, sharpening memory and focus for 4–6 hours—without tachycardia or a coffee crash.',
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
          tag: '80–95 mg GAE/g',
          title: 'Cellular Antioxidant Shield',
          description:
            'Fights silent inflammation and cellular aging with up to 10× the antioxidant density of regular dark chocolate.',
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
      afterRitualEyebrow: 'ACTIVE MICRO-LOTS • ACTUAL-WEIGHT PRICING',
      afterRitualTitle: 'Ready to try your first living block?',
      afterRitualSub:
        'Browse available blocks from the current lot and reserve yours in 1 click on WhatsApp.',
      afterRitualBtn: 'Buy my block →',
      afterOriginEyebrow: 'SERVIENTREGA SHIPPING (24–48 H) ACROSS ALL 24 PROVINCES',
      afterOriginTitle: 'Reserve your unique block from the current lot',
      afterOriginSub:
        'Exact pricing calculated from actual weight and harvest rarity. Shipping is calculated separately for your city.',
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
      eyebrow: 'SHOP • LIVING PURPLE CACAO',
      title: 'Choose Your Purple Cacao',
      subtitle:
        'Hand-cut living purple cacao micro-lots from Zamora-Chinchipe. Filter, sort, and reserve your available block directly on WhatsApp.',
      step1Eyebrow: 'STEP 1 · PICK YOUR HARVEST',
      step1Title: 'Which harvest would you like to try?',
      step1Hint:
        'The per-kilo rate reflects origin rarity and recipe — starting at $100/kg for our Classic Harvest up to ultra-rare collector micro-lots.',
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
        priceAsc: 'Price $/kg: low to high',
        priceDesc: 'Price $/kg: high to low',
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
      exactWeightRateHint: (pricePerKg) => `$${pricePerKg}/kg · exact hand-weighed`,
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
        'You pay the exact weight of your block at this harvest rate. Servientrega shipping across Ecuador is calculated separately on WhatsApp.',
      blockPrefix: 'BLOCK',
      statusAvailable: 'AVAILABLE',
      plusShipping: '+ Servientrega shipping',
      reserveCta: 'Reserve on WhatsApp →',
      servingsFormat: (cups) => `≈ ${cups} cups (20 g)`,
      availableShort: (count) => `${count} avail.`,
      noLotsFallback: 'Next harvest in preparation. Message us on WhatsApp to reserve.',
    },
    origin: {
      eyebrow: 'ZAMORA-CHINCHIPE ORIGIN • PROYECTO TZNK & FOUNDER',
      title: 'Direct traceability from the cradle of cacao',
      zamoraTitle: 'Zamora Origin & Proyecto TZNK',
      zamoraBody:
        'Direct harvest in Zamora-Chinchipe montane forests (900–1,362 m) with Shuar partner families (Napurak & Los Bayanes). Vacuum-sealed in foil pouches with a TZNK QR passport.',
      tznkBadge: 'VERIFIED TRACEABILITY • INCA TRAIL FOODS',
      tznkLinkLabel: 'Verify at incatrailfoods.com ↗',
      founderRole: 'FOUNDER • THE INCA TRAIL FOODS / CACAO ZAMORA',
      founderName: 'Eugenio Ayachui',
      founderBio:
        'Food process innovation engineer in Zamora, Ecuador. Creator of the platform preserving living unfermented purple cacao.',
      packagingTag: 'VACUUM SEALED + TZNK QR',
      packagingMeta: 'EXACT WEIGHT',
      packagingCaption: 'Metallized vacuum pouch with variable label showing exact block weight.',
      terroirTag: 'SHUAR CHAKRA • ZAMORA',
      terroirMeta: '900–1,362 m',
      terroirCaption: 'Heirloom Cacao Nacional grown under Amazonian canopy in Zamora-Chinchipe.',
    },
    b2b: {
      eyebrow: 'B2B PARTNERS • CAFÉS, RETREAT CENTERS, FACILITATORS & SHOPS',
      title: 'Professional supply of living purple cacao',
      priceValue: '40% OFF',
      priceLabel: 'Permanent B2B partner discount off any lot rate',
      minValue: 'From 3 kg / mo',
      minLabel: 'Minimum monthly recurring order',
      description:
        'Business partners ordering 3 kg or more per month receive a 40% discount across any available lot in Quito, Guayaquil, Cuenca, and Vilcabamba. Servientrega shipping billed separately.',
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
          id: 'waitlist',
          q: 'If a micro-lot is sold out, can I reserve the next harvest?',
          a: 'Yes. Each Zamora-Chinchipe harvest yields only a small number of real kilos. If your favorite lot is sold out, join our free WhatsApp priority list to get early access before public release.',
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
