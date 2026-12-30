import fs from 'node:fs';
import path from 'node:path';

const SITE_URL = 'https://oropurpura.incatrailfoods.com';
const DIST_DIR = path.resolve(process.cwd(), 'dist');
const INDEX_HTML_PATH = path.join(DIST_DIR, 'index.html');

function escapeHtmlAttr(val) {
  return val
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function replaceTag(html, regex, replacement) {
  if (!regex.test(html)) {
    throw new Error(`Pattern not found in dist/index.html: ${regex}`);
  }
  return html.replace(regex, () => replacement);
}

function buildRouteHtml(baseHtml, route) {
  let out = baseHtml;
  const canonicalUrl = `${SITE_URL}${route.path}`;

  out = replaceTag(out, /<title>[\s\S]*?<\/title>/, `<title>${route.title}</title>`);
  out = replaceTag(
    out,
    /<meta\s+name="robots"\s+content="[^"]*"\s*\/?>/,
    `<meta name="robots" content="${route.robots}" />`,
  );
  out = replaceTag(
    out,
    /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/,
    `<link rel="canonical" href="${canonicalUrl}" />`,
  );
  out = out.replace(
    /<link\s+rel="alternate"\s+hreflang="[^"]*"\s+href="[^"]*"\s*\/?>/g,
    (tag) =>
      route.noHreflang
        ? ''
        : tag.replace(/href="[^"]*"/, () => `href="${canonicalUrl}"`),
  );
  out = replaceTag(
    out,
    /<meta\s+name="description"[\s\S]*?\/>/,
    `<meta name="description" content="${escapeHtmlAttr(route.description)}" />`,
  );
  out = replaceTag(
    out,
    /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/,
    `<meta property="og:title" content="${escapeHtmlAttr(route.title)}" />`,
  );
  out = replaceTag(
    out,
    /<meta\s+property="og:description"[\s\S]*?\/>/,
    `<meta property="og:description" content="${escapeHtmlAttr(route.description)}" />`,
  );
  out = replaceTag(
    out,
    /<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/,
    `<meta property="og:url" content="${canonicalUrl}" />`,
  );
  out = replaceTag(
    out,
    /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/,
    `<meta name="twitter:title" content="${escapeHtmlAttr(route.title)}" />`,
  );
  out = replaceTag(
    out,
    /<meta\s+name="twitter:description"[\s\S]*?\/>/,
    `<meta name="twitter:description" content="${escapeHtmlAttr(route.description)}" />`,
  );
  out = replaceTag(
    out,
    /<script\s+type="application\/ld\+json">[\s\S]*?<\/script>/,
    `<script type="application/ld+json">${JSON.stringify(route.jsonLd)}</script>`,
  );
  if (route.noscriptHtml) {
    out = replaceTag(
      out,
      /<noscript>[\s\S]*?<\/noscript>/,
      `<noscript>${route.noscriptHtml}</noscript>`,
    );
  }

  return out;
}

function main() {
  if (!fs.existsSync(INDEX_HTML_PATH)) {
    throw new Error(`dist/index.html missing at ${INDEX_HTML_PATH}`);
  }
  const baseHtml = fs.readFileSync(INDEX_HTML_PATH, 'utf8');

  const routes = [
    {
      filename: 'bloques.html',
      path: '/bloques',
      title: 'Ediciones Numeradas por Peso Real - ORO PÚRPURA',
      description:
        'Explora y reserva bloques únicos numerados de pasta viva de cacao púrpura de chakras de bosque intacto en Zamora-Chinchipe (700–1,400 m) con sinergia de especias amazónicas para máxima absorción, 0% fermentación y Trato Directo. Envíos en 24–48 h por Servientrega a todo el Ecuador.',
      robots: 'index, follow',
      noHreflang: false,
      noscriptHtml: `<main style="max-width:780px;margin:40px auto;padding:24px;font-family:sans-serif;line-height:1.6;"><h1>Ediciones Numeradas por Peso Real — ORO PÚRPURA</h1><p>Catálogo en vivo de micro-lotes de pasta viva de cacao púrpura de chakras de bosque intacto en Zamora-Chinchipe (700–1,400 m), 0% fermentación y 0% tueste, unidos a especias amazónicas bajo Trato Directo. Rango referencial: USD 15–45 por bloque. Envíos en 24–48 h por Servientrega a todo el Ecuador.</p><p><a href="/">Inicio</a> · <a href="/ciencia">Códice Biohacker</a> · <a href="/trace">Trazabilidad</a> · <a href="https://wa.me/593989857135">Reservar por WhatsApp</a></p></main>`,
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'CollectionPage',
            name: 'Ediciones Numeradas por Peso Real - ORO PÚRPURA',
            url: `${SITE_URL}/bloques`,
            description:
              'Catálogo en vivo de micro-lotes de biosfera viva de cacao púrpura ancestral en chakras de Zamora-Chinchipe unido a especias amazónicas, sin fermentar ni tostar.',
          },
          {
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Inicio', item: `${SITE_URL}/` },
              {
                '@type': 'ListItem',
                position: 2,
                name: 'Bloques Disponibles',
                item: `${SITE_URL}/bloques`,
              },
            ],
          },
        ],
      },
    },
    {
      filename: 'trace.html',
      path: '/trace',
      title: 'Trazabilidad de Lotes en Zamora y Base L2 - ORO PÚRPURA',
      description:
        'Pasaporte público de origen en chakras de bosque intacto de Zamora-Chinchipe (700–1,400 m), familias productoras en Trato Directo, estabilización suave al vacío con tecnología propia, especias amazónicas y trazabilidad verificable en Base L2.',
      robots: 'index, follow',
      noHreflang: false,
      noscriptHtml: `<main style="max-width:780px;margin:40px auto;padding:24px;font-family:sans-serif;line-height:1.6;"><h1>Trazabilidad de Lotes — ORO PÚRPURA</h1><p>Pasaporte público de origen en chakras de bosque intacto de Zamora-Chinchipe (700–1,400 m), familias productoras bajo Trato Directo (+200–250%), estabilización suave al vacío y registro verificable en Base L2.</p><p><a href="/">Inicio</a> · <a href="/bloques">Bloques disponibles</a> · <a href="/ciencia">Códice Biohacker</a> · <a href="https://incatrailfoods.com/">The Inca Trail Foods</a></p></main>`,
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'WebPage',
            name: 'Trazabilidad de Lotes - ORO PÚRPURA',
            url: `${SITE_URL}/trace`,
            description:
              'Verificación de origen amazónico de bosque intacto en chakras de Zamora-Chinchipe, Trato Directo, especias amazónicas y registro on-chain de ediciones limitadas.',
          },
          {
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Inicio', item: `${SITE_URL}/` },
              {
                '@type': 'ListItem',
                position: 2,
                name: 'Trazabilidad',
                item: `${SITE_URL}/trace`,
              },
            ],
          },
        ],
      },
    },
    {
      filename: 'ciencia.html',
      path: '/ciencia',
      title: 'Códice Biohacker & Ciencia del Terroir - ORO PÚRPURA',
      description:
        'Bioquímica del cacao púrpura sin fermentar (epicatequina, relación T/C 5.7–6.8, procianidinas DP1–DP7), sinergia de especias amazónicas para máxima absorción, ecología de abejas meliponas, análisis de laboratorio y matriz de pureza de bosque intacto en Zamora-Chinchipe.',
      robots: 'index, follow',
      noHreflang: false,
      noscriptHtml: `<main style="max-width:780px;margin:40px auto;padding:24px;font-family:sans-serif;line-height:1.6;"><h1>Códice Biohacker y Ciencia del Terroir — ORO PÚRPURA</h1><p>Bioquímica del grano de cacao púrpura sin fermentar ni tostar: epicatequina, relación teobromina/cafeína (T/C) 5.7–6.8, procianidinas DP1–DP7, sinergia botánica amazónica, ecología de abejas meliponas en Zamora-Chinchipe y protocolos de pureza QuEChERS GC-MS/MS e ICP-MS.</p><p><a href="/">Inicio</a> · <a href="/bloques">Bloques disponibles</a> · <a href="/trace">Trazabilidad</a> · <a href="/llms.txt">Resumen para IA (llms.txt)</a></p></main>`,
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'Article',
            headline: 'La ciencia detrás del cacao púrpura vivo - Códice Biohacker',
            url: `${SITE_URL}/ciencia`,
            description:
              'Bioquímica del grano sin fermentar ni tostar, sinergia botánica amazónica para máxima absorción, ecología de chakras y abejas meliponas en Zamora-Chinchipe, protocolos QuEChERS GC-MS/MS e ICP-MS.',
          },
          {
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Inicio', item: `${SITE_URL}/` },
              {
                '@type': 'ListItem',
                position: 2,
                name: 'Códice Biohacker',
                item: `${SITE_URL}/ciencia`,
              },
            ],
          },
        ],
      },
    },
    {
      filename: 'admin.html',
      path: '/admin',
      title: 'Admin Producción - ORO PÚRPURA',
      description: 'Oficina privada de gestión de inventario, lotes y etiquetas ORO PÚRPURA.',
      robots: 'noindex, nofollow',
      noHreflang: true,
      noscriptHtml: `<main style="max-width:600px;margin:40px auto;padding:24px;font-family:sans-serif;"><p>Área privada.</p></main>`,
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'WebPage',
        name: 'Admin Producción - ORO PÚRPURA',
        url: `${SITE_URL}/admin`,
      },
    },
    {
      filename: 'lab.html',
      path: '/lab',
      title: 'Flavor Lab OS 3.0 — ORO PÚRPURA',
      description: 'Estudio privado de I+D, formulación de cacao púrpura FMAD, biblioteca científica y evaluación sensorial.',
      robots: 'noindex, nofollow',
      noHreflang: true,
      noscriptHtml: `<main style="max-width:600px;margin:40px auto;padding:24px;font-family:sans-serif;"><p>Área privada.</p></main>`,
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'WebPage',
        name: 'Flavor Lab OS 3.0 — ORO PÚRPURA',
        url: `${SITE_URL}/lab`,
      },
    },
  ];

  for (const route of routes) {
    const html = buildRouteHtml(baseHtml, route);
    const outPath = path.join(DIST_DIR, route.filename);
    fs.writeFileSync(outPath, html, 'utf8');
    console.log(`Generated static SEO route HTML: ${route.filename}`);
  }
}

main();
