import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { formatUsageWhatsAppDisplay, getUsageLabelCopy } from './usageLabelPng';

describe('usageLabelPng - 10x10 customer usage instruction copy & formatting', () => {
  it('migrates legacy WhatsApp phone numbers and builds complete Spanish 10x10 copy', () => {
    const copy = getUsageLabelCopy('es', '593982873007');

    assert.equal(copy.whatsappDisplay, '+593 98 985 7135');
    assert.equal(copy.qrUrl, 'https://oropurpura.incatrailfoods.com/bloques');
    assert.equal(copy.subtitle, 'CÓMO PREPARAR TU CACAO VIVO');
    assert.equal(copy.steps.length, 3);
    assert.deepEqual(
      copy.steps.map((s) => s.num),
      ['01', '02', '03'],
    );
    assert.deepEqual(
      copy.steps.map((s) => s.accentKey),
      ['purple', 'emerald', 'ochre'],
    );
    assert.equal(copy.doses.length, 3);
    assert.deepEqual(
      copy.doses.map((d) => d.amount),
      ['20 g', '40 g', '5–10 g'],
    );
    assert.match(copy.warningTitle, /72–75 °C/);
    assert.match(copy.processTag, /SINERGIA AMAZÓNICA/);
    assert.equal(/virutas|\u2014|\/kg/i.test(JSON.stringify(copy)), false);
    assert.ok(copy.storageBody.length > 20);
  });

  it('builds complete English 10x10 copy with default active WhatsApp phone', () => {
    const copy = getUsageLabelCopy('en');

    assert.equal(copy.whatsappDisplay, '+593 98 985 7135');
    assert.equal(copy.subtitle, 'HOW TO BREW LIVING CACAO');
    assert.equal(copy.steps.length, 3);
    assert.deepEqual(
      copy.steps.map((s) => s.accentKey),
      ['purple', 'emerald', 'ochre'],
    );
    assert.equal(copy.doses.length, 3);
    assert.match(copy.warningTitle, /DO NOT BOIL.*72–75 °C/);
    assert.match(copy.processTag, /AMAZONIAN SYNERGY/);
    assert.equal(/shavings|\u2014|\/kg/i.test(JSON.stringify(copy)), false);
  });

  it('formats custom 12-digit Ecuador WhatsApp numbers cleanly', () => {
    assert.equal(formatUsageWhatsAppDisplay('593991112222'), '+593 99 111 2222');
    assert.equal(formatUsageWhatsAppDisplay('+593 98 985 7135'), '+593 98 985 7135');
  });
});
