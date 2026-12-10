import type { Lang } from '../types/inventory';

export interface ScienceCodexContent {
  meta: {
    title: string;
    description: string;
  };
  hero: {
    modeBadge: string;
    eyebrow: string;
    title: string;
    subtitle: string;
    backHomeLabel: string;
    shopCta: (count: number) => string;
    jumpNav: Array<{
      id: string;
      label: string;
    }>;
    kpis: Array<{
      value: string;
      label: string;
      detail: string;
    }>;
  };
  biochemistry: {
    eyebrow: string;
    title: string;
    lead: string;
    plainLabel: string;
    cards: Array<{
      num: string;
      molecule: string;
      title: string;
      mechanism: string;
      plainMeaning: string;
    }>;
  };
  terroir: {
    eyebrow: string;
    title: string;
    lead: string;
    cards: Array<{
      num: string;
      tag: string;
      title: string;
      body: string;
    }>;
    meliponaSpotlight: {
      badge: string;
      title: string;
      whatTheyAreTitle: string;
      whatTheyAreBody: string;
      whyImportantTitle: string;
      whyImportantBody: string;
    };
  };
  matrix: {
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
  glossary: {
    eyebrow: string;
    title: string;
    lead: string;
    items: Array<{
      term: string;
      badge: string;
      definition: string;
    }>;
  };
  closing: {
    eyebrow: string;
    title: string;
    body: string;
    primaryCta: string;
    secondaryWaCta: string;
    waPrefillMessage: string;
  };
}

export const SCIENCE_CODEX_CONTENT: Record<Lang, ScienceCodexContent> = {
  es: {
    meta: {
      title: 'Códice Biohacker & Ciencia del Terroir - ORO PÚRPURA',
      description:
        'Bioquímica del cacao púrpura sin fermentar (epicatequina, relación teobromina/cafeína T/C 5.7–6.8, procianidinas), ecología de las abejas meliponas, análisis de laboratorio y matriz de pureza de bosque intacto en Zamora-Chinchipe.',
    },
    hero: {
      modeBadge: 'MODO BIOHACKER · LECTURA OPCIONAL',
      eyebrow: 'CÓDICE DE BIOQUÍMICA Y ECOLOGÍA • ZAMORA-CHINCHIPE (700–1,400 M)',
      title: 'La ciencia detrás del cacao púrpura vivo',
      subtitle:
        'Esta sección opcional reúne todos los datos moleculares, los análisis de laboratorio y la ecología de montaña que resumimos en la tienda principal, explicados con claridad para quienes buscan entender qué hay exactamente en cada taza.',
      backHomeLabel: '← Volver a la página principal',
      shopCta: (count) => `Ver bloques disponibles (${count}) →`,
      jumpNav: [
        { id: 'codex-bioquimica', label: '01 · Bioquímica viva' },
        { id: 'codex-terroir', label: '02 · Ecología y Meliponas' },
        { id: 'codex-matriz', label: '03 · Bosque Intacto vs. Sellos' },
        { id: 'codex-glosario', label: '04 · Glosario A–Z' },
      ],
      kpis: [
        {
          value: '17.0–19.5 mg/g',
          label: '(-)-Epicatequina activa',
          detail: 'De 4× a 10× más alta que en cacao fermentado y tostado (1.0–4.8 mg/g)',
        },
        {
          value: 'T/C ≈ 5.7–6.8',
          label: 'Relación Teobromina / Cafeína',
          detail: 'Firma genética de cacao Nacional relicto frente a > 9 en clones industriales',
        },
        {
          value: '80–95 mg GAE/g',
          label: 'Densidad de Polifenoles Totales',
          detail: 'Preservados con 0% fermentación y estabilización suave al vacío (tecnología propia)',
        },
        {
          value: 'Cd < 0.3 mg/kg',
          label: 'Cadmio Natural Mínimo',
          detail: 'Suelos jóvenes drenados por ríos de montaña, muy por debajo de la norma europea',
        },
      ],
    },
    biochemistry: {
      eyebrow: 'SECCIÓN 01 • MECANISMOS BIOACTIVOS',
      title: 'Qué moléculas conserva el grano sin fermentar ni tostar',
      lead: 'La fermentación durante 5–7 días y el tueste (que en procesos industriales alcanza hasta 180 °C) cumplen un propósito valioso en chocolatería: construir el perfil clásico del chocolate. Sin embargo, el calor oxida y epimeriza buena parte de los flavonoles originales. Porque nuestro objetivo es distinto - conservar la bioquímica viva del grano - aplicamos tecnología propia de estabilización suave al vacío.',
      plainLabel: 'En tu cuerpo:',
      cards: [
        {
          num: '01',
          molecule: '(-)-EPICATEQUINA & eNOS',
          title: 'Vasodilatación endotelial y perfusión cerebral',
          mechanism:
            'El calor intenso convierte la forma bioactiva (-)-epicatequina en isómeros menos activos y degrada polifenoles monoméricos. Al preservar 17.0–19.5 mg/g sin tueste, el flavanol estimula la sintasa endotelial de óxido nítrico (eNOS), relajando la musculatura lisa vascular.',
          plainMeaning:
            'Circulación periférica y oxigenación cerebral más fluidas entre 15 y 45 minutos después de tomar la taza.',
        },
        {
          num: '02',
          molecule: 'RELACIÓN T/C ≈ 5.7–6.8',
          title: 'Energía nootrópica sin vasoconstricción ni bajón',
          mechanism:
            'El cacao Nacional ancestral de Zamora mantiene una proporción natural teobromina/cafeína de 5.7–6.8 (mientras que los clones modernos superan 9). La teobromina actúa como vasodilatador suave con vida media larga de 6–7 horas y mínima estimulación adrenérgica.',
          plainMeaning:
            'Enfoque mental sostenido de 4 a 6 horas sin taquicardia, temblor ni caída brusca de energía.',
        },
        {
          num: '03',
          molecule: 'ANTOCIANINAS & PROCIANIDINAS (DP1–DP7)',
          title: 'Gradiente de absorción desde la sangre hasta la microbiota',
          mechanism:
            'Al omitir la fermentación ácida se preservan tanto monómeros y dímeros (DP1–DP3) absorbibles en intestino delgado como oligómeros intermedios (DP4–DP5) y complejos poliméricos (DP6–DP7) resistentes a la digestión gástrica.',
          plainMeaning:
            'Los fragmentos cortos protegen tus arterias en plasma; DP4–DP5 suavizan los picos de glucosa; DP6–DP7 nutren tu microbiota beneficiosa en el colon.',
        },
        {
          num: '04',
          molecule: 'ANANDAMIDA + MAGNESIO NATIVO',
          title: 'Calma neuroquímica con grasa intacta del grano',
          mechanism:
            'La pasta íntegra de grano pelado retiene sus N-aciletanolaminas naturales junto a las grasas monoinsaturadas de la manteca virgen de cacao y una alta densidad de magnesio biodisponible.',
          plainMeaning:
            'Estado de calma atenta y reducción del estrés cotidiano con nutrición lipídica íntegra y limpia.',
        },
        {
          num: '05',
          molecule: 'SINERGIA BOTÁNICA AMAZÓNICA',
          title: 'Especias raras de la selva para máxima absorción y disfrute',
          mechanism:
            'El cacao sin fermentar concentra potentes flavanoles y teobromina que el organismo aprovecha mucho mejor cuando se unen a cofactores amazónicos tradicionales: ishpingo (flor de canela amazónica), pimienta negra, ají, flor de Jamaica, maca, guayusa, moringa, copaiba, vainilla nativa y sal mineral. Esta sinergia protege los polifenoles frente a la degradación digestiva, favorece su absorción activa y equilibra los taninos vivos.',
          plainMeaning:
            'Mayor aprovechamiento biológico de cada gramo y un perfil aromático complejo que eleva la nutrición funcional, la alta gastronomía y las tomas ceremoniales.',
        },
      ],
    },
    terroir: {
      eyebrow: 'SECCIÓN 02 • TERROIR VIVO Y ECOLOGÍA DE ZAMORA-CHINCHIPE',
      title: 'Por qué el bosque de altura produce otro cacao',
      lead: 'En las vertientes amazónicas de Zamora-Chinchipe el árbol no vive en un monocultivo artificial: su bioquímica y su pureza responden directamente a la altitud, el suelo mineral y la biodiversidad del bosque.',
      cards: [
        {
          num: '01',
          tag: 'MAYO-CHINCHIPE · 5,300+ AÑOS',
          title: 'Punto cero genético del cacao',
          body: 'Evidencia arqueológica y genética sitúa en Zamora-Chinchipe (cultura Mayo-Chinchipe) la domesticación más temprana de Theobroma cacao hace más de 5,300 años. Mientras en la costa el clon CCN-51 desplazó al Nacional, en estos valles altos sobreviven linajes relictos originales.',
        },
        {
          num: '02',
          tag: '700–1,400 M · RÍOS DE MONTAÑA',
          title: 'Barrera térmica natural y cadmio mínimo',
          body: 'Las noches frescas de montaña frenan hongos como la moniliasis y la escoba de bruja sin fungicidas químicos. Los ríos cristalinos drenan suelos jóvenes con cadmio natural mínimo (Cd < 0.3 mg/kg), mientras la radiación UV de altura estimula síntesis de antocianinas y flavanoles.',
        },
        {
          num: '03',
          tag: 'SISTEMA CHAKRA POLICULTIVO',
          title: 'Bosque comestible multiestrato cerrado',
          body: 'El cacao crece bajo sombra de maderables nobles (cedrela, guayacán) junto a aguacate, guayaba, cítricos, palmas, yuca y lianas medicinales. La hojarasca continua repone nutrientes de forma natural con 0% fertilizantes sintéticos.',
        },
        {
          num: '04',
          tag: 'ANALÍTICA DE LOTE Y SELLADO EN ZAMORA',
          title: 'Protocolos QuEChERS GC-MS/MS, ICP-MS y sellado hermético',
          body: 'En lugar de confiar en auditorías anuales en papel, cada lote se respalda con barrido multiresiduo de pesticidas (QuEChERS GC-MS/MS: no detectado), metales pesados (ICP-MS) y sellado hermético al vacío en Zamora que conserva aceites esenciales, aromas frescos y compuestos activos hasta tu taza.',
        },
      ],
      meliponaSpotlight: {
        badge: 'BIOINDICADOR VIVO DEL BOSQUE • MELIPONINI',
        title: '¿Qué son las abejas meliponas y por qué revelan la pureza real de una chakra?',
        whatTheyAreTitle: 'Qué son exactamente',
        whatTheyAreBody:
          'Las meliponas (tribu Meliponini) son abejas nativas amazónicas sin aguijón que han coevolucionado durante millones de años con los bosques de niebla y piedemonte. Anidan en troncos huecos vivos dentro de chakras tradicionales junto a árboles frutales y medicinales.',
        whyImportantTitle: 'Por qué te importa como consumidor',
        whyImportantBody:
          'Cumplen dos funciones irremplazables: (1) polinizan la flora nativa que sostiene el dosel de sombra, la humedad y los suelos vivos donde prospera el cacao; y (2) funcionan como un sensor biológico imposible de falsificar. A diferencia de abejas comerciales tolerantes, las meliponas mueren al instante con insecticidas, herbicidas o aplicaciones químicas: su presencia activa demuestra que en la chakra no ha entrado agroquímica.',
      },
    },
    matrix: {
      eyebrow: 'SECCIÓN 03 • PUREZA DE BOSQUE INTACTO VS. SELLO DE PAPEL',
      title: 'Por qué «Cacao de Biosfera Viva» supera al sello certificado',
      lead: 'Los sellos USDA Organic / EU Bio nacieron para supervisar fincas industriales que migran usando listas de insumos «permitidos». Aquí comparamos las tres realidades del mercado.',
      colCriterion: 'Criterio',
      colCommodity: 'Cacao de bolsa (CCN-51 / masivo)',
      colCertified: '«Orgánico» certificado (USDA / EU Bio)',
      colZamora: 'Pureza de Bosque Intacto · Chakras Zamora (700–1,400 m)',
      rows: [
        {
          criterion: 'Ecosistema',
          commodity: 'Deforestación y monocultivo a pleno sol.',
          certified: 'A menudo el mismo monocultivo bajo reglas químicas.',
          zamora: 'Bosque comestible multiestrato (chakra) con biodiversidad viva.',
        },
        {
          criterion: 'Genética',
          commodity: 'Clones de alto rendimiento (CCN-51) y perfil plano.',
          certified: 'Cualquiera (con frecuencia CCN-51 o híbridos comerciales).',
          zamora: 'Ancestral Nacional endémico (T/C ≈ 5.7–6.8) y rescate relicto.',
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
          certified: 'Variable; rara vez conserva polinizadores silvestres.',
          zamora: 'Ríos limpios de montaña (Cd < 0.3 mg/kg) y abejas meliponas nativas.',
        },
        {
          criterion: 'Prueba de pureza',
          commodity: 'Sin analítica de lote ni trazabilidad química verificable.',
          certified: 'Sello anual de papel emitido por una agencia externa.',
          zamora: 'Cero pesticidas (QuEChERS GC-MS/MS), ICP-MS y sellado al vacío en Zamora.',
        },
        {
          criterion: 'Valor para la familia',
          commodity: '5–10% del precio final al consumidor.',
          certified: 'Prima fija menor sobre la cotización de bolsa.',
          zamora: 'Direct Trade (+200–250% sobre mercado): el capital protege el bosque en Zamora.',
        },
      ],
      biosphereTag: 'COMPRA COMO CONSERVACIÓN DE LA BIOSFERA',
      biosphereBody:
        'Al elegir una edición numerada de Zamora-Chinchipe financias directamente la preservación de las chakras, sus ríos limpios, la fauna nativa y una genética de 5,300 años - haciendo económicamente rentable cuidar el bosque vivo en lugar de talarlo para pasto o clones masivos.',
    },
    glossary: {
      eyebrow: 'SECCIÓN 04 • DECODIFICADOR DE ETIQUETA Y LABORATORIO',
      title: 'Glosario técnico en lenguaje claro',
      lead: 'Cada término técnico de trazabilidad o bioquímica explicado sin rodeos.',
      items: [
        {
          term: 'T/C ≈ 5.7–6.8',
          badge: 'GENÉTICA',
          definition:
            'Proporción natural de teobromina frente a cafeína. En el Nacional antiguo de Zamora se sitúa entre 5.7 y 6.8; en híbridos modernos como CCN-51 sube por encima de 9 y cambia el estímulo nervioso.',
        },
        {
          term: '80–95 mg GAE/g',
          badge: 'ANTIOXIDANTES',
          definition:
            'Medida estándar de polifenoles totales en equivalentes de ácido gálico por gramo de muestra. Indica alta densidad antioxidante real frente al cacao alcalinizado o muy tostado.',
        },
        {
          term: 'DP1–DP3 vs. DP4–DP7',
          badge: 'POLIFENOLES',
          definition:
            'Grado de polimerización de las procianidinas. Las moléculas cortas (DP1–DP3) entran directo en sangre; las medianas y largas (DP4–DP7) actúan en el intestino apoyando metabolismo y microbiota.',
        },
        {
          term: 'QuEChERS GC-MS/MS',
          badge: 'CERO PESTICIDAS',
          definition:
            'Método cromatográfico de espectrometría en tándem que detecta cientos de trazas químicas hasta partes por billón. Confirma resultado «no detectado» en pesticidas.',
        },
        {
          term: 'ICP-MS (Cd < 0.3 mg/kg)',
          badge: 'METALES LIMPIOS',
          definition:
            'Espectrometría de masas por plasma acoplado inductivamente. Mide cadmio y plomo con precisión extrema y valida niveles naturalmente bajos en los valles de montaña de Zamora.',
        },
        {
          term: 'CCN-51 vs. Nacional Relicto',
          badge: 'BOTÁNICA',
          definition:
            'CCN-51 es un clon agrícola moderno diseñado para volumen industrial; el Nacional relicto conserva aromática floral, fruta fresca y perfil fitoquímico ancestral.',
        },
        {
          term: 'Estabilización suave al vacío',
          badge: 'PROCESO VIVO',
          definition:
            'Tecnología propia de conservación en ambiente reducido de oxígeno sin daño térmico. Evita que se quemen o oxiden las antocianinas y mantiene vivo el color púrpura y el aroma del grano.',
        },
        {
          term: 'Meliponini (Abejas Meliponas)',
          badge: 'ECOLOGÍA',
          definition:
            'Abejas nativas sin aguijón de la Amazonía alta. Viven en troncos dentro de chakras diversas y sirven como sensor biológico natural de cero agroquímicos.',
        },
      ],
    },
    closing: {
      eyebrow: 'PASAR DE LA CIENCIA A TU TAZA',
      title: 'Elige tu bloque vivo según su cosecha y peso real',
      body: 'Cada bloque disponible conserva íntegras todas estas propiedades: grano 100% pelado, 0% fermentación, tecnología propia al vacío y sinergia de especias amazónicas para máxima absorción.',
      primaryCta: 'Ir a la vitrina de bloques →',
      secondaryWaCta: 'Consultar dudas técnicas por WhatsApp',
      waPrefillMessage:
        'Hola ORO PÚRPURA, acabo de leer el Códice Biohacker y quiero consultar sobre la ficha técnica de los lotes actuales.',
    },
  },
  en: {
    meta: {
      title: 'Biohacker Codex & Terroir Science - ORO PÚRPURA',
      description:
        'Biochemistry of unfermented living purple cacao (epicatechin, T/C 5.7–6.8 ratio, procyanidins), stingless Melipona bee ecology, batch lab analytics, and intact-forest purity benchmark in Zamora-Chinchipe.',
    },
    hero: {
      modeBadge: 'BIOHACKER MODE · OPTIONAL DEEP DIVE',
      eyebrow: 'BIOCHEMISTRY & ECOLOGY CODEX • ZAMORA-CHINCHIPE (700–1,400 M)',
      title: 'The science behind living purple cacao',
      subtitle:
        'This optional dossier collects every molecule, lab assay, and montane ecology detail kept brief on our main storefront - written clearly so curious readers and biohackers can verify exactly what is in each cup.',
      backHomeLabel: '← Back to main page',
      shopCta: (count) => `Browse available blocks (${count}) →`,
      jumpNav: [
        { id: 'codex-bioquimica', label: '01 · Living Biochemistry' },
        { id: 'codex-terroir', label: '02 · Ecology & Meliponas' },
        { id: 'codex-matriz', label: '03 · Forest Purity vs. Seals' },
        { id: 'codex-glosario', label: '04 · A–Z Glossary' },
      ],
      kpis: [
        {
          value: '17.0–19.5 mg/g',
          label: 'Active (-)-Epicatechin',
          detail: '4× to 10× higher than fermented, roasted cacao (1.0–4.8 mg/g)',
        },
        {
          value: 'T/C ≈ 5.7–6.8',
          label: 'Theobromine / Caffeine Ratio',
          detail: 'Genetic signature of relic Nacional vs. > 9 in industrial hybrid clones',
        },
        {
          value: '80–95 mg GAE/g',
          label: 'Total Polyphenol Density',
          detail: 'Preserved via 0% fermentation and proprietary gentle vacuum stabilization',
        },
        {
          value: 'Cd < 0.3 mg/kg',
          label: 'Ultra-Low Natural Cadmium',
          detail: 'Young mountain soils drained by clear rivers, far below strict EU thresholds',
        },
      ],
    },
    biochemistry: {
      eyebrow: 'SECTION 01 • BIOACTIVE MECHANISMS',
      title: 'What molecules remain intact without fermentation or roasting',
      lead: 'Conventional 5–7 day fermentation and roasting (reaching up to 180 °C in industrial runs) serve a respected culinary goal: building classic chocolate aromatics. Yet heat inevitably oxidizes and epimerizes native flavanols. Because our purpose is different - preserving the living botanical matrix - we use proprietary gentle vacuum stabilization instead.',
      plainLabel: 'In your body:',
      cards: [
        {
          num: '01',
          molecule: '(-)-EPICATECHIN & eNOS',
          title: 'Endothelial vasodilation and cerebral perfusion',
          mechanism:
            'High roasting heat epimerizes native (-)-epicatechin into less active isomers and degrades monomeric polyphenols. Preserving 17.0–19.5 mg/g unroasted activates endothelial nitric oxide synthase (eNOS), relaxing vascular smooth muscle.',
          plainMeaning:
            'Noticeably smoother blood flow and mental oxygenation 15–45 minutes after drinking.',
        },
        {
          num: '02',
          molecule: 'T/C RATIO ≈ 5.7–6.8',
          title: 'Nootropic focus without vasoconstriction or crash',
          mechanism:
            'Relic Zamora Nacional carries a natural theobromine-to-caffeine ratio of 5.7–6.8 (whereas modern clones climb past 9). Theobromine acts as a gentle vasodilator with a smooth 6–7 h half-life and minimal adrenergic spike.',
          plainMeaning:
            '4–6 hours of calm, clear cognitive focus without jitters, racing pulse, or coffee crash.',
        },
        {
          num: '03',
          molecule: 'ANTHOCYANINS & PROCYANIDINS (DP1–DP7)',
          title: 'Layered absorption from bloodstream to gut microbiome',
          mechanism:
            'Skipping acidic fermentation preserves short monomers and dimers (DP1–DP3) absorbed in the small intestine alongside medium oligomers (DP4–DP5) and longer polymers (DP6–DP7) that travel intact to the colon.',
          plainMeaning:
            'Short chains protect vessels in plasma; DP4–DP5 help smooth glucose curves; DP6–DP7 act as prebiotics feeding beneficial gut flora.',
        },
        {
          num: '04',
          molecule: 'ANANDAMIDE + NATIVE MAGNESIUM',
          title: 'Neurochemical calm inside intact cacao butter lipids',
          mechanism:
            'Whole peeled-nib paste keeps endogenous N-acylethanolamines inside virgin unrefined cacao butter alongside bioavailable cellular magnesium.',
          plainMeaning:
            'Grounded emotional balance and everyday clarity built on intact whole-bean lipids.',
        },
        {
          num: '05',
          molecule: 'AMAZONIAN BOTANICAL SYNERGY',
          title: 'Rare rainforest spices crafted for maximum absorption',
          mechanism:
            'Unfermented cacao concentrates delicate flavanols and theobromine whose uptake increases when paired with traditional Amazonian cofactors: ishpingo (Amazonian cinnamon flower), black pepper, ají chili, hibiscus flower, maca, guayusa, moringa, copaiba, native vanilla, and mineral salt. This multi-pathway synergy protects polyphenols through digestion, supports active intestinal transport, and harmonizes raw tannin brightness.',
          plainMeaning:
            'Higher bioavailable uptake per gram plus layered aromatic depth engineered for functional daily nutrition, fine gastronomy, and ceremonial rituals.',
        },
      ],
    },
    terroir: {
      eyebrow: 'SECTION 02 • LIVING TERROIR & ZAMORA-CHINCHIPE ECOLOGY',
      title: 'Why montane Amazonian forest cacao behaves differently',
      lead: 'On Zamora-Chinchipe slopes, cacao does not live inside a sterile monoculture: its chemistry and cleanliness come directly from elevation, mineral drainage, and living forest companions.',
      cards: [
        {
          num: '01',
          tag: 'MAYO-CHINCHIPE · 5,300+ YEARS',
          title: 'Genetic ground zero of Theobroma cacao',
          body: 'Archaeological and genomic evidence identifies Zamora-Chinchipe (Mayo-Chinchipe culture) as the earliest known domestication center of cacao 5,300+ years ago. While coastal lowlands shifted to CCN-51 clones, relic Nacional lines endure in these upper valleys.',
        },
        {
          num: '02',
          tag: '700–1,400 M · MOUNTAIN RIVERS',
          title: 'Natural altitude shield and ultra-low cadmium',
          body: 'Cool mountain nights suppress fungal blights (moniliasis and witches’-broom) without chemical fungicides. Fast-flowing mountain rivers keep soil cadmium naturally minimal (Cd < 0.3 mg/kg), while high UV stress boosts protective anthocyanins and flavanols.',
        },
        {
          num: '03',
          tag: 'POLYCULTURE CHAKRA FOREST GARDEN',
          title: 'Closed multi-strata edible forest ecosystem',
          body: 'Cacao grows under native timber canopy (cedrela, guayacán) beside avocado, guava, citrus, palms, yucca, and medicinal vines. Continuous leaf litter rebuilds soil fertility with zero synthetic fertilizers.',
        },
        {
          num: '04',
          tag: 'BATCH LAB ANALYTICS & ZAMORA VACUUM SEAL',
          title: 'QuEChERS GC-MS/MS, ICP-MS & origin aroma preservation',
          body: 'Rather than relying on once-a-year paper audits, each lot is backed by multi-residue pesticide screening (QuEChERS GC-MS/MS: not detected), clean heavy-metal profiling (ICP-MS), and immediate vacuum sealing in Zamora to lock in volatile essential oils, floral aromatics, and bioactive potency.',
        },
      ],
      meliponaSpotlight: {
        badge: 'LIVING FOREST BIO-INDICATOR • MELIPONINI',
        title: 'What are stingless Melipona bees - and why do they prove a chakra’s purity?',
        whatTheyAreTitle: 'What they actually are',
        whatTheyAreBody:
          'Meliponas (tribe Meliponini) are native stingless Amazonian bees that co-evolved over millions of years with montane rainforests, nesting inside hollow living timber and fruit trunks in traditional polyculture chakras.',
        whyImportantTitle: 'Why they matter to you',
        whyImportantBody:
          'They serve two vital roles: (1) pollinating the diverse canopy trees and companion plants that sustain forest shade, soil litter, and micro-humidity around cacao trees; and (2) acting as a living sensor that cannot be faked. Unlike rugged commercial bees, meliponas have virtually zero tolerance for insecticides or chemical sprays and vanish immediately if agrochemicals touch a farm - making their presence ongoing proof of an intact chemical-free forest.',
      },
    },
    matrix: {
      eyebrow: 'SECTION 03 • INTACT-FOREST PURITY VS. PAPER SEALS',
      title: 'Why Living-Biosphere Cacao outranks commercial paper seals',
      lead: 'USDA Organic / EU Bio standards were written to regulate industrial farms using lists of "allowed" biopesticides. Here is how the three realities compare side by side.',
      colCriterion: 'Criterion',
      colCommodity: 'Commodity Cacao (CCN-51 / Bulk)',
      colCertified: 'Certified "Organic" (USDA / EU Bio)',
      colZamora: 'Intact-Forest Purity · Zamora Chakras (700–1,400 m)',
      rows: [
        {
          criterion: 'Ecosystem',
          commodity: 'Deforestation and exposed full-sun monoculture.',
          certified: 'Often the same monoculture under allowed input rules.',
          zamora: 'Multi-strata edible forest garden (chakra) with living biodiversity.',
        },
        {
          criterion: 'Genetics',
          commodity: 'High-yield clones (CCN-51) with flat flavor and biochemistry.',
          certified: 'Any cultivar - frequently CCN-51 or commercial hybrids.',
          zamora: 'Endemic Ancestral Nacional (T/C ≈ 5.7–6.8) and relic tree preservation.',
        },
        {
          criterion: 'Disease Defense',
          commodity: 'Synthetic pesticides and systemic fungicides.',
          certified: '"Allowed" organic sprays (such as copper sulfate).',
          zamora: 'Natural altitude barrier (700–1,400 m) cool nights & forest immunity.',
        },
        {
          criterion: 'Pollination & Water',
          commodity: 'Depleted fauna, chemical runoff, or artificial irrigation.',
          certified: 'Farm-dependent; native forest pollinators are often absent.',
          zamora: 'Pure mountain rivers (Cd < 0.3 mg/kg) and native Melipona pollinators.',
        },
        {
          criterion: 'Purity Evidence',
          commodity: 'No lot-level chemical screening or molecular traceability.',
          certified: 'Annual paid paper certificate from a third-party auditor.',
          zamora: 'Zero pesticides (QuEChERS GC-MS/MS), ICP-MS & vacuum sealing in Zamora.',
        },
        {
          criterion: 'Farmer Share',
          commodity: '5–10% of final consumer retail value.',
          certified: 'Small fixed premium above commodity exchange benchmarks.',
          zamora: 'Direct Trade (+200–250% above market): capital protects living Zamora forest.',
        },
      ],
      biosphereTag: 'PURCHASE AS BIOSPHERE CONSERVATION',
      biosphereBody:
        'When you pick a numbered harvest from Zamora-Chinchipe, you acquire more than active flavanols: you directly fund living chakras, clean mountain rivers, native pollinators, and 5,300-year-old genetics - making standing rainforest worth more than pasture or bulk hybrids.',
    },
    glossary: {
      eyebrow: 'SECTION 04 • LAB & LABEL DECODER',
      title: 'Technical terms in plain English',
      lead: 'Every lab metric and botanical term translated cleanly without jargon.',
      items: [
        {
          term: 'T/C ≈ 5.7–6.8',
          badge: 'GENETICS',
          definition:
            'The natural ratio of theobromine to caffeine. Relic Zamora Nacional naturally sits between 5.7 and 6.8, whereas modern clones climb past 9 and shift the nervous-system curve.',
        },
        {
          term: '80–95 mg GAE/g',
          badge: 'ANTIOXIDANTS',
          definition:
            'Standard total polyphenol measure expressed in gallic acid equivalents per gram - reflecting true antioxidant density preserved from unroasted raw nibs.',
        },
        {
          term: 'DP1–DP3 vs. DP4–DP7',
          badge: 'POLYPHENOLS',
          definition:
            'Degree of polymerization of cocoa procyanidins. Short chains (DP1–DP3) enter circulation rapidly; longer chains (DP4–DP7) remain active along the gut lining and colon.',
        },
        {
          term: 'QuEChERS GC-MS/MS',
          badge: 'ZERO PESTICIDES',
          definition:
            'Tandem gas chromatography mass spectrometry multi-residue screen sensitive down to parts per billion - confirming "none detected" across agricultural chemicals.',
        },
        {
          term: 'ICP-MS (Cd < 0.3 mg/kg)',
          badge: 'CLEAN MINERALS',
          definition:
            'Inductively coupled plasma mass spectrometry measuring trace metals like cadmium with ultra-high precision to verify naturally clean mountain soils.',
        },
        {
          term: 'CCN-51 vs. Relic Nacional',
          badge: 'BOTANY',
          definition:
            'CCN-51 is a high-volume industrial clone bred for yield; heirloom Nacional preserves bright floral aromatics and ancestral phytochemical balance.',
        },
        {
          term: 'Gentle Vacuum Stabilization',
          badge: 'LIVING PROCESS',
          definition:
            'Proprietary low-oxygen stabilization process that protects the unroasted cacao matrix without scorching heat. Prevents anthocyanin oxidation so the bean stays naturally deep purple and aromatically alive.',
        },
        {
          term: 'Meliponini (Stingless Bees)',
          badge: 'ECOLOGY',
          definition:
            'Native Amazonian stingless bees nesting in forest tree hollows inside healthy agrochemical-free chakras, serving as living environmental bio-indicators.',
        },
      ],
    },
    closing: {
      eyebrow: 'FROM BIOCHEMISTRY TO YOUR CUP',
      title: 'Choose your living block by harvest and exact weight',
      body: 'Every available block preserves this full living profile: 100% hull-free nib paste, 0% fermentation, proprietary vacuum stabilization, and Amazonian spices crafted for maximum absorption.',
      primaryCta: 'Browse block storefront →',
      secondaryWaCta: 'Ask technical questions on WhatsApp',
      waPrefillMessage:
        'Hi ORO PÚRPURA, I just read the Biohacker Codex and would like to ask about the technical sheet of current harvests.',
    },
  },
};
