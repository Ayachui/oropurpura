import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  appendAttributionToMessage,
  extractAttributionFromSearch,
  formatAttributionTag,
  sanitizeGa4Id,
  sanitizeMetaPixelId,
  sanitizeTikTokPixelId,
} from './marketingTracking.ts';
import {
  DEFAULT_WHATSAPP_PHONE,
  WHATSAPP_CLUB_URL,
  buildWaitlistWhatsAppMessage,
  buildWhatsAppUrl,
  resolveActiveWhatsAppPhone,
} from './whatsapp.ts';
import { extractIngredientHighlights } from './lotCategories.ts';

describe('marketingTracking & attribution helpers', () => {
  it('validates and sanitizes GA4, Meta Pixel, and TikTok Pixel IDs strictly', () => {
    assert.equal(sanitizeGa4Id(' g-abc123xyz '), 'G-ABC123XYZ');
    assert.equal(sanitizeGa4Id('<script>alert(1)</script>'), '');
    assert.equal(sanitizeGa4Id('UA-12345-1'), '');

    assert.equal(sanitizeMetaPixelId(' 123456789012345 '), '123456789012345');
    assert.equal(sanitizeMetaPixelId('1234'), '');
    assert.equal(sanitizeMetaPixelId('12345abc67890'), '');

    assert.equal(sanitizeTikTokPixelId(' c9abc123xyz9876 '), 'C9ABC123XYZ9876');
    assert.equal(sanitizeTikTokPixelId('short'), '');
    assert.equal(sanitizeTikTokPixelId('bad id!'), '');
  });

  it('captures UTM parameters and ad click IDs into clean WhatsApp attribution tags', () => {
    const utmAttr = extractAttributionFromSearch(
      '?utm_source=tiktok&utm_medium=paid_social&utm_campaign=lote05_quito&fbclid=IwAR123',
      '/bloques',
      'https://www.tiktok.com/@ayachui.ec',
    );
    assert.ok(utmAttr);
    assert.equal(utmAttr.utmSource, 'tiktok');
    assert.equal(utmAttr.utmCampaign, 'lote05_quito');
    assert.equal(formatAttributionTag(utmAttr), '[Ref: tiktok · lote05_quito]');

    const fbOnly = extractAttributionFromSearch('?fbclid=IwAR999888');
    assert.equal(formatAttributionTag(fbOnly), '[Ref: meta-ads]');

    const ttOnly = extractAttributionFromSearch('?ttclid=E.C.P.123');
    assert.equal(formatAttributionTag(ttOnly), '[Ref: tiktok-ads]');

    const gclidOnly = extractAttributionFromSearch('?gclid=CjwKCAjw');
    assert.equal(formatAttributionTag(gclidOnly), '[Ref: google-ads]');

    const direct = extractAttributionFromSearch('');
    assert.equal(direct, null);
    assert.equal(formatAttributionTag(direct), '');
  });

  it('appends attribution tags idempotently and respects appendUtm toggle', () => {
    const attr = extractAttributionFromSearch('?utm_source=meta&utm_campaign=cacao_enfoque');
    const baseMsg = '¡Hola ORO PÚRPURA! Quiero reservar el Bloque #05-04.';

    const tagged = appendAttributionToMessage(baseMsg, attr, true);
    assert.equal(tagged, `${baseMsg}\n[Ref: meta · cacao_enfoque]`);
    assert.equal(appendAttributionToMessage(tagged, attr, true), tagged);
    assert.equal(appendAttributionToMessage(baseMsg, attr, false), baseMsg);
    assert.equal(appendAttributionToMessage(baseMsg, null, true), baseMsg);
  });
});

describe('waitlist messages and ingredient chips polish', () => {
  it('builds localized waitlist messages for general harvest and sold-out lots', () => {
    const generalEs = buildWaitlistWhatsAppMessage({ lang: 'es' });
    assert.match(generalEs, /aviso prioritario/i);

    const lotEn = buildWaitlistWhatsAppMessage({
      lang: 'en',
      lotId: 'LOTE #04',
      lotTitle: 'Finca Picaflor',
    });
    assert.match(lotEn, /LOTE #04 \(Finca Picaflor\)/);
    assert.match(lotEn, /priority waitlist/i);
  });

  it('strips trailing punctuation and avoids mid-word truncation in ingredient highlights', () => {
    const highlights = extractIngredientHighlights(
      '70% cacao púrpura vivo, Sal marina., Vainilla natural ecuatoriana aromática, Hojas de hierba luisa',
      'es',
      4,
    );
    assert.ok(highlights.includes('Sal marina'));
    assert.ok(!highlights.some((h) => h.endsWith('.')));
    const vanilla = highlights.find((h) => h.toLowerCase().includes('vainilla'));
    assert.ok(vanilla);
    assert.ok(!vanilla.includes('ecuator…'));
  });

  it('migrates legacy WhatsApp phone numbers to +593989857135 while preserving custom numbers and exposes club URL', () => {
    assert.equal(DEFAULT_WHATSAPP_PHONE, '593989857135');
    assert.equal(
      WHATSAPP_CLUB_URL,
      'https://chat.whatsapp.com/DotHCYOsdUX4hDSUWJ0SEh?s=cl&p=a&iam=2',
    );
    assert.equal(resolveActiveWhatsAppPhone('593982873007'), '593989857135');
    assert.equal(resolveActiveWhatsAppPhone('+593 98 287 3007'), '593989857135');
    assert.equal(resolveActiveWhatsAppPhone(''), '593989857135');
    assert.equal(resolveActiveWhatsAppPhone('+593 98 985 7135'), '593989857135');
    assert.equal(resolveActiveWhatsAppPhone('593991112222'), '593991112222');
    assert.equal(
      buildWhatsAppUrl('593982873007', 'Hola'),
      'https://wa.me/593989857135?text=Hola',
    );
  });
});
