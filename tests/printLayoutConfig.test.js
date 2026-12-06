const test = require('node:test');
const assert = require('node:assert/strict');
const { normalizePrintLayoutConfig } = require('../src/main/printLayoutConfig');

test('inclui o layout padrão de produtos configuráveis em configurações antigas', () => {
  const layout = normalizePrintLayoutConfig({
    customer: { paperWidthMm: 58 },
    kitchen: {},
  });

  assert.equal(layout.customer.configurableItems.variation_label, 'TAMANHO');
  assert.equal(layout.customer.configurableItems.observation_title, 'OBSERVAÇÃO');
  assert.equal(layout.kitchen.configurableItems.font_scale, 'normal');
  assert.equal(layout.customer.itemOptions.boxEachItem, false);
  assert.equal(layout.kitchen.itemOptions.boxEachItem, false);
});

test('normaliza os campos de produtos configuráveis salvos pelo agente', () => {
  const layout = normalizePrintLayoutConfig({
    customer: {
      configurableItems: {
        variation_label: '  MODELO  ',
        observation_title: '  RECADO  ',
        observation_style: 'plain',
        font_scale: 'large',
        show_fractions: false,
      },
    },
  });

  assert.equal(layout.customer.configurableItems.variation_label, 'MODELO');
  assert.equal(layout.customer.configurableItems.observation_title, 'RECADO');
  assert.equal(layout.customer.configurableItems.observation_style, 'plain');
  assert.equal(layout.customer.configurableItems.font_scale, 'large');
  assert.equal(layout.customer.configurableItems.show_fractions, false);
});

test('normaliza a opção de colocar cada produto em uma caixa por tipo de comanda', () => {
  const layout = normalizePrintLayoutConfig({
    customer: { itemOptions: { boxEachItem: true } },
    kitchen: { itemOptions: { boxEachItem: false } },
  });

  assert.equal(layout.customer.itemOptions.boxEachItem, true);
  assert.equal(layout.kitchen.itemOptions.boxEachItem, false);
});

test('incorpora QR em layouts antigos preservando a ordem e os ajustes salvos', () => {
  const saved = { customer: { footerText: 'Até logo', blocks: [
    { id: 'items', enabled: false, size: 'large', align: 'right', bold: true },
    { id: 'title', enabled: true },
  ] } };
  const layout = normalizePrintLayoutConfig(saved);
  assert.deepEqual(layout.customer.blocks.slice(0, 2).map(block => block.id), ['items', 'title']);
  assert.equal(layout.customer.blocks[0].enabled, false);
  assert.equal(layout.customer.footerText, 'Até logo');
  assert.equal(layout.customer.blocks.filter(block => block.id === 'comandaQr').length, 1);
  assert.equal(layout.customer.qr.descriptionPosition, 'right');
  assert.equal(layout.customer.qr.description, '');
  assert.equal(layout.kitchen.blocks.some(block => block.id === 'comandaQr'), false);
});

test('preserva posição e descrição de QR em layouts salvos e compartilhados', () => {
  const layout = normalizePrintLayoutConfig({ customer: {
    qr: { description: 'Avalie sua experiência!', descriptionPosition: 'above' },
    blocks: [{ id: 'comandaQr', enabled: false, align: 'center', size: 'large' }],
  } });
  const reloaded = normalizePrintLayoutConfig(JSON.parse(JSON.stringify(layout)));
  assert.deepEqual(reloaded, layout);
  assert.equal(reloaded.customer.blocks[0].id, 'comandaQr');
  assert.equal(reloaded.customer.blocks[0].enabled, false);
  assert.deepEqual(reloaded.customer.qr, { description: 'Avalie sua experiência!', descriptionPosition: 'above' });
  const invalid = normalizePrintLayoutConfig({ customer: { qr: { description: 'a'.repeat(400), descriptionPosition: 'invalid' } } });
  assert.equal(invalid.customer.qr.description.length, 240);
  assert.equal(invalid.customer.qr.descriptionPosition, 'right');
});
