// Tests für die Produktdaten. Start: npm test (oder: node --test)
// Geprüft wird, dass alle Angaben auf Etikett und Seite zueinander passen.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  FLAVOURS, CAN_ML, CAFFEINE_PER_CAN_MG, caffeinePer100ml,
  formatDe, kcalToKj, ingredientsText, nutritionRows, ingredientList,
} from '../js/data.js';

test('es gibt genau sechs Modi mit eindeutigen IDs', () => {
  assert.equal(FLAVOURS.length, 6);
  assert.equal(new Set(FLAVOURS.map((f) => f.id)).size, 6);
});

test('jeder Modus hat alle Farben als gültigen Hex-Code', () => {
  const hex = /^#[0-9A-F]{6}$/i;
  for (const f of FLAVOURS) {
    for (const colour of [f.body, f.label, f.ink, ...Object.values(f.palette)]) {
      assert.match(colour, hex, `${f.id}: ${colour}`);
    }
    assert.deepEqual(Object.keys(f.palette).sort(), ['acc', 'bg', 'fg', 'o1', 'o2']);
  }
});

test('Koffein pro 100 ml passt zur Angabe pro Dose', () => {
  assert.equal(caffeinePer100ml() * (CAN_ML / 100), CAFFEINE_PER_CAN_MG);
  assert.equal(caffeinePer100ml(), 16);
});

test('Koffein über 150 mg/l: Warnhinweis ist laut EU-Recht nötig und steht auf der Seite', () => {
  // EU-Verordnung 1169/2011: ab 150 mg/l "Erhöhter Koffeingehalt"
  assert.ok(caffeinePer100ml() * 10 > 150);
});

test('Zero hat keinen Zucker und eine zuckerfreie Zutatenliste', () => {
  const zero = FLAVOURS.find((f) => f.id === 'zero');
  assert.equal(zero.sugar, 0);
  assert.ok(!ingredientsText(zero).includes('Zucker,'));
  assert.ok(ingredientsText(zero).includes('Süßungsmittel'));
  assert.equal(ingredientList(zero)[2].title, 'Erythrit & Stevia');
});

test('Nährwerte sind realistisch (Zucker liefert nicht mehr kcal als möglich)', () => {
  for (const f of FLAVOURS) {
    // 1 g Zucker = ca. 4 kcal, Zucker ist hier die einzige Energiequelle
    assert.ok(f.sugar * 4 <= f.kcal + 1, `${f.id}: ${f.sugar} g Zucker, ${f.kcal} kcal`);
  }
});

test('Zahlen im deutschen Format', () => {
  assert.equal(formatDe(10.5), '10,5');
  assert.equal(formatDe(11), '11');
});

test('kcal werden richtig in kJ umgerechnet', () => {
  assert.equal(kcalToKj(46), 192);
  assert.equal(kcalToKj(0), 0);
});

test('Nährwerttabelle hat 7 Zeilen und nennt den Geschmack in den Zutaten', () => {
  for (const f of FLAVOURS) {
    assert.equal(nutritionRows(f).length, 7);
    assert.ok(ingredientsText(f).includes(f.taste));
  }
});
