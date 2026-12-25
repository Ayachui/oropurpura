import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  appendReferralToMessage,
  buildAdminFollowUpWhatsAppUrl,
  buildReferralInviteWhatsAppUrl,
  buildReferralShareUrl,
  buildReorderCalendarIcs,
  buildReorderWhatsAppMessage,
  extractReferralCodeFromSearch,
  pickAlternativeInStockBlocks,
  type ActiveReferral,
  type PassportAdminClaim,
} from './passportClient';
import type { InventoryLot } from '../types/inventory';

const FORBIDDEN_EM_DASH = /\u2014/;
const FORBIDDEN_KG = /(?<!\bmg)\/kg|\$\s*\/kg|por kilo|per-kilo/i;
const FORBIDDEN_SHUAR = /\bshuar\b/i;
const FORBIDDEN_SHAVINGS = /virutas|shavings/i;

describe('passportClient - referral, calendar ICS, reorder & copy guardrails', () => {
  it('extracts and validates referral codes from URL query params', () => {
    assert.equal(extractReferralCodeFromSearch('?ref=oro-ab12'), 'ORO-AB12');
    assert.equal(extractReferralCodeFromSearch('?codigo=ITF-9K8M&utm_source=wa'), 'ITF-9K8M');
    assert.equal(extractReferralCodeFromSearch('?ref=invalid'), null);
    assert.equal(extractReferralCodeFromSearch(''), null);
  });

  it('appends referral gift line idempotently in ES and EN', () => {
    const ref: ActiveReferral = {
      code: 'ORO-7X4K',
      referrerFirstName: 'Valeria',
      brand: 'oropurpura',
      rewardType: 'five_bean_30g',
      capturedAt: new Date().toISOString(),
    };
    const onceEs = appendReferralToMessage('Hola quiero pedir el bloque #01-02', ref, 'es');
    assert.match(onceEs, /Valeria/);
    assert.match(onceEs, /ORO-7X4K/);
    assert.match(onceEs, /\+30 g 5 Bean Challenge/);
    assert.equal(appendReferralToMessage(onceEs, ref, 'es'), onceEs);

    const onceEn = appendReferralToMessage('Hello I want block #01-02', ref, 'en');
    assert.match(onceEn, /Invited by Valeria/);
    assert.match(onceEn, /ORO-7X4K/);
    assert.equal(appendReferralToMessage(onceEn, ref, 'en'), onceEn);
  });

  it('generates clean share links, invite URLs, reorder messages, and ICS files without banned wording', () => {
    assert.equal(
      buildReferralShareUrl('oro-ab12'),
      'https://oropurpura.incatrailfoods.com/bloques?ref=ORO-AB12',
    );

    const inviteUrl = buildReferralInviteWhatsAppUrl({
      code: 'ORO-AB12',
      buyerName: 'Valeria',
      lang: 'es',
    });
    const decodedInvite = decodeURIComponent(inviteUrl);
    assert.match(decodedInvite, /\+30 g/);
    assert.match(decodedInvite, /ORO-AB12/);

    const reorderNoReward = buildReorderWhatsAppMessage({
      lang: 'es',
      lotId: 'LOTE #01',
      lotTitle: 'Cosecha Napurak',
    });
    const reorderWithReward = buildReorderWhatsAppMessage({
      lang: 'en',
      lotId: 'LOTE #01',
      lotTitle: 'Napurak Harvest',
      referralCode: 'ORO-AB12',
      availableRewards: 2,
      recommendedBlock: {
        lotId: 'LOTE #02',
        blockId: '#02-01',
        weight_g: 250,
        priceFormatted: '$32.50',
      },
    });
    assert.match(reorderWithReward, /\+60 g/);
    assert.match(reorderWithReward, /#02-01/);

    const ics = buildReorderCalendarIcs({
      lotId: 'LOTE #01',
      blockId: '#01-02',
      lotTitle: 'Cosecha Napurak',
      reorderDueAt: Date.UTC(2026, 11, 30, 15, 0, 0),
      lang: 'es',
    });
    assert.match(ics, /BEGIN:VCALENDAR/);
    assert.match(ics, /DTSTART:20261230T150000Z/);
    assert.match(ics, /BEGIN:VALARM/);
    assert.match(ics, /END:VCALENDAR/);

    const adminClaim: PassportAdminClaim = {
      id: 'c1',
      brand: 'oropurpura',
      lotId: 'LOTE #01',
      lotKey: 'LOTE #01',
      estimatedCups: 12,
      cupsLogged: 9,
      pace: 'daily',
      locale: 'es',
      buyerName: 'Andrés',
      whatsapp: '593989857135',
      openedAt: 1000,
      reorderDueAt: 2000,
      reorderStatus: 'active',
      emailReminderOptIn: false,
      referralCode: 'ORO-AB12',
      referralVisits: 4,
      referralOrdersConfirmed: 1,
      referralRewardsClaimed: 0,
      harvestAlertOptIn: false,
      createdAt: 1000,
      updatedAt: 1000,
      isDueForReorder: true,
      availableReferralRewards: 1,
    };
    const followUp = buildAdminFollowUpWhatsAppUrl({
      claim: adminClaim,
      availableLotsSummary: 'LOTE #02',
    });
    assert.ok(followUp && followUp.startsWith('https://wa.me/593989857135?text='));
    const decodedFollowUp = decodeURIComponent(followUp);
    assert.match(decodedFollowUp, /\+30 g/);

    for (const text of [decodedInvite, reorderNoReward, reorderWithReward, ics, decodedFollowUp]) {
      assert.equal(FORBIDDEN_EM_DASH.test(text), false, `Em dash leaked in: ${text}`);
      assert.equal(FORBIDDEN_KG.test(text), false, `/kg leaked in: ${text}`);
      assert.equal(FORBIDDEN_SHUAR.test(text), false, `Shuar leaked in: ${text}`);
      assert.equal(FORBIDDEN_SHAVINGS.test(text), false, `Shavings leaked in: ${text}`);
    }
  });

  it('picks alternative in-stock blocks prioritizing the same lot and lightest weight', () => {
    const lots: InventoryLot[] = [
      {
        lotId: 'LOTE #01',
        active: true,
        pricePerKgUsd: 100,
        title: { es: 'Lote 1', en: 'Lot 1' },
        origin: { es: 'Zamora', en: 'Zamora' },
        altitude: '1,100 m',
        harvestDate: { es: 'Nov 2026', en: 'Nov 2026' },
        tastingNotes: { es: 'Mora', en: 'Berry' },
        formula: { es: '70%', en: '70%' },
        tznk: { badge: 'OK', url: 'https://incatrailfoods.com' },
        blocks: [
          { blockId: '#01-01', weight_g: 200, status: 'vendido' },
          { blockId: '#01-02', weight_g: 300, status: 'disponible' },
        ],
      },
      {
        lotId: 'LOTE #02',
        active: true,
        pricePerKgUsd: 120,
        title: { es: 'Lote 2', en: 'Lot 2' },
        origin: { es: 'Zamora', en: 'Zamora' },
        altitude: '1,200 m',
        harvestDate: { es: 'Dic 2026', en: 'Dec 2026' },
        tastingNotes: { es: 'Floral', en: 'Floral' },
        formula: { es: '70%', en: '70%' },
        tznk: { badge: 'OK', url: 'https://incatrailfoods.com' },
        blocks: [
          { blockId: '#02-01', weight_g: 180, status: 'disponible' },
          { blockId: '#02-02', weight_g: 400, status: 'disponible' },
        ],
      },
    ];
    const picks = pickAlternativeInStockBlocks({
      lots,
      currentLotId: 'LOTE #01',
      currentBlockId: '#01-01',
      pricePerGramUsd: 0.1,
      limit: 3,
    });
    assert.equal(picks.length, 3);
    assert.equal(picks[0].blockId, '#01-02');
    assert.equal(picks[1].blockId, '#02-01');
  });
});
