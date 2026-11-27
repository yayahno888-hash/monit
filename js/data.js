// Produktdaten der sechs Modi.
// Nur Daten und reine Funktionen, kein Zugriff auf die Seite (DOM).
// Deshalb lassen sie sich ohne Browser mit "node --test" prüfen (siehe tests/).

export const CAN_ML = 500;
export const CAFFEINE_PER_CAN_MG = 80;
export const THEANINE_PER_CAN_MG = 100;

/** Koffein pro 100 ml, wie es auf dem Etikett stehen muss. */
export const caffeinePer100ml = () => (CAFFEINE_PER_CAN_MG / CAN_ML) * 100;

/**
 * Die sechs Modi (Sorten).
 *  body    Farbe der Dose
 *  ink     Schriftfarbe auf der Vorderseite
 *  label   Farbe des Etiketts auf der Rückseite
 *  kcal, sugar  Nährwerte pro 100 ml
 *  palette Farben, in die sich die ganze Seite umfärbt
 */
export const FLAVOURS = [
  {
    id: 'original',
    name: 'Deep Work',
    taste: 'Zitrus',
    text: 'Zitrus, klar und frisch. Für die Stunden, in denen nichts stören darf.',
    body: '#F0442E', label: '#F5F0DC', ink: '#F5F0DC',
    kcal: 46, sugar: 11,
    palette: { bg: '#F4DAD0', fg: '#2A1410', acc: '#E2361F', o1: '#F0442E', o2: '#F7A88F' },
  },
  {
    id: 'mango',
    name: 'Afterlunch',
    taste: 'Mango',
    text: 'Reife Mango, ein Hauch Maracuja. Gegen das Nachmittagsloch, ohne Zuckerschock danach.',
    body: '#F2C14E', label: '#28666E', ink: '#28666E',
    kcal: 48, sugar: 11.5,
    palette: { bg: '#F7E6B8', fg: '#33250A', acc: '#D48A0C', o1: '#F2C14E', o2: '#F28C3B' },
  },
  {
    id: 'lime',
    name: 'Sprint',
    taste: 'Limette',
    text: 'Limette, trocken und herb. Für die letzte Stunde vor der Deadline.',
    body: '#B8C98A', label: '#365447', ink: '#365447',
    kcal: 44, sugar: 10.5,
    palette: { bg: '#E1EACB', fg: '#1D2E24', acc: '#3E6A4F', o1: '#B8C98A', o2: '#6E8F4E' },
  },
  {
    id: 'berry',
    name: 'Night Shift',
    taste: 'Brombeere',
    text: 'Brombeere, weich im Abgang. Für lange Abende am Rechner.',
    body: '#7650A8', label: '#B8C98A', ink: '#F5F0DC',
    kcal: 47, sugar: 11,
    palette: { bg: '#E2D7EF', fg: '#21153A', acc: '#6A43A0', o1: '#7650A8', o2: '#B49AD6' },
  },
  {
    id: 'zero',
    name: 'Zero',
    taste: 'Zitrus, zuckerfrei',
    text: 'Zitrus, null Zucker. Gleicher Fokus, nichts dazu.',
    body: '#171717', label: '#F0442E', ink: '#F5F0DC',
    kcal: 3, sugar: 0,
    palette: { bg: '#121212', fg: '#F2EFE8', acc: '#F0442E', o1: '#F0442E', o2: '#3A3A3A' },
  },
  {
    id: 'mono',
    name: 'Monochrom',
    taste: 'Weiße Grapefruit',
    text: 'Weiße Grapefruit, leicht bitter. Reduziert auf das Wesentliche, wie ein leerer Desktop.',
    body: '#E8E6E1', label: '#171717', ink: '#171717',
    kcal: 45, sugar: 10.8,
    palette: { bg: '#E6E4DF', fg: '#171717', acc: '#171717', o1: '#C9C6BF', o2: '#2A2A2A' },
  },
];

/** Zahl im deutschen Format: 10.5 → "10,5" */
export const formatDe = (number) => String(number).replace('.', ',');

/** Kilokalorien in Kilojoule (1 kcal = 4,184 kJ), gerundet */
export const kcalToKj = (kcal) => Math.round(kcal * 4.184);

/** Zutatenliste als Fließtext, wie auf der Dose */
export function ingredientsText(flavour) {
  const base = flavour.sugar
    ? 'Wasser, Zucker, Kohlensäure, '
    : 'Wasser, Kohlensäure, Süßungsmittel (Erythrit, Steviolglycoside), ';
  return (
    base +
    `Säuerungsmittel Citronensäure, natürliches Aroma (${flavour.taste}), ` +
    'Koffein aus grünem Kaffee, L-Theanin, Vitamine (Niacin, B6, B12).'
  );
}

/** Nährwerttabelle pro 100 ml als Liste von [Bezeichnung, Wert] */
export function nutritionRows(flavour) {
  return [
    ['Energie', `${kcalToKj(flavour.kcal)} kJ / ${flavour.kcal} kcal`],
    ['Fett', '0 g'],
    ['Kohlenhydrate', `${formatDe(flavour.sugar)} g`],
    ['davon Zucker', `${formatDe(flavour.sugar)} g`],
    ['Eiweiß', '0 g'],
    ['Salz', '0,1 g'],
    ['Koffein', `${caffeinePer100ml()} mg`],
  ];
}

/** Zutaten für die Beschriftungen in der 3D-Zutaten-Ansicht */
export function ingredientList(flavour) {
  return [
    { title: 'Wasser', detail: 'Basis, sanft gefiltert' },
    { title: 'Koffein', detail: `aus grünem Kaffee · ${CAFFEINE_PER_CAN_MG} mg pro Dose` },
    flavour.sugar
      ? { title: 'Zucker', detail: `${formatDe(flavour.sugar)} g pro 100 ml` }
      : { title: 'Erythrit & Stevia', detail: 'null Zucker, null Absturz' },
    { title: 'Kohlensäure', detail: 'feinperlig' },
    { title: 'Natürliches Aroma', detail: flavour.taste },
    { title: 'L-Theanin', detail: 'aus grünem Tee · für ruhigen Fokus' },
    { title: 'Vitamine', detail: 'Niacin · B6 · B12' },
  ];
}
