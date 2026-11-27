// Bereich "Modi": Karte mit 3D-Dose, Text, Nährwerte, Auswahl-Leiste.
// Die Modi wechseln alle 6 Sekunden von selbst; Klick, Pfeiltasten und
// Ziehen funktionieren auch. setStep() ist die zentrale Funktion.

import { $, REDUCED_MOTION, isMostlyInView } from './dom.js';
import { state } from './state.js';
import {
  FLAVOURS, CAFFEINE_PER_CAN_MG, THEANINE_PER_CAN_MG,
  formatDe, ingredientsText, nutritionRows, caffeinePer100ml,
} from './data.js';
import { setHeaderColours, isStoryUnderHeader } from './header.js';
import { smoothScrollTo } from './scroll.js';

const COUNT = FLAVOURS.length;
const AUTOPLAY_MS = 6000;

const story = $('#story');
const orbs = $('#orbs');
const variantBar = $('#vars');
const sheet = $('#sheet');

let activeVariantButton = null;
let lastProgress = -1;
let autoplayElapsed = 0;
let autoplayPaused = false;

// Kugeln im Hintergrund: [x in %, y in %, Größe in px, blasser?]
const ORBS = [
  [0.06, 0.18, 140, 0], [0.86, 0.12, 90, 1], [0.9, 0.8, 170, 0],
  [0.12, 0.78, 70, 1], [0.5, 0.06, 46, 0], [0.94, 0.48, 60, 1],
];

function renderOrbs() {
  orbs.innerHTML = ORBS.map(([x, y, size, pale], i) => {
    const colour = i % 2 ? 'o2' : 'o1';
    return `<i class="orb${pale ? ' b' : ''}" style="left:${x * 100}%;top:${y * 100}%;` +
      `width:${size}px;height:${size}px;--c:var(--${colour});animation-delay:${-i * 1.3}s"></i>`;
  }).join('');
}

function renderVariantButtons() {
  // Bis die 3D-Vorschaubilder fertig sind, zeigt .ph einen Farbblock
  variantBar.innerHTML = FLAVOURS.map((f, i) =>
    `<button class="vt" data-i="${i}" aria-pressed="false" aria-label="${f.name}">` +
    `<i class="ph" style="background:${f.body}"></i><span>${f.name}</span><i class="pr"></i></button>`,
  ).join('');
}

/** Wechselt zum Modus "index". instant = ohne Übergangsanimation. */
export function setStep(index, instant = false) {
  if (index === state.step) return;
  const isFirst = state.step < 0;
  state.step = index;
  const flavour = FLAVOURS[index];
  const { palette } = flavour;

  // 1. Farben: nur CSS-Variablen setzen, den Übergang macht CSS
  for (const key of ['bg', 'fg', 'acc', 'o1', 'o2']) story.style.setProperty(`--${key}`, palette[key]);
  story.style.setProperty('--can', flavour.body);
  story.classList.toggle('zero-on', flavour.id === 'zero');

  // 2. Auswahl-Leiste: aktiven Knopf markieren und ins Bild scrollen
  activeVariantButton?.style.setProperty('--p', 0);
  lastProgress = -1;
  [...variantBar.children].forEach((button, i) => {
    button.setAttribute('aria-pressed', i === index);
    if (i !== index) return;
    activeVariantButton = button;
    if (variantBar.scrollWidth > variantBar.clientWidth) {
      variantBar.scrollTo({ left: button.offsetLeft - 40, behavior: 'smooth' });
    }
  });

  // 3. Kugeln an neue Positionen schieben (berechnet, damit es nicht zufällig wirkt)
  [...orbs.children].forEach((orb, k) => {
    const x = Math.sin(index * 1.7 + k) * 40;
    const y = Math.cos(index * 1.3 + k) * 30;
    const scale = 0.85 + ((index + k) % 3) * 0.15;
    orb.style.transform = `translate(${x}px,${y}px) scale(${scale})`;
  });

  // 4. Text: ausblenden, austauschen, einblenden
  const info = $('#sinfo');
  const applyText = () => {
    animateName($('#sname'), flavour.name);
    $('#stext').textContent = flavour.text;
    $('#cn').textContent = `0${index + 1} / 0${COUNT}`;
    $('#specs').innerHTML =
      `<div><b>${CAFFEINE_PER_CAN_MG} mg</b><span>Koffein</span></div>` +
      `<div><b>${formatDe(flavour.sugar)} g</b><span>Zucker*</span></div>` +
      `<div><b>${flavour.kcal}</b><span>kcal*</span></div>` +
      `<div><b>${THEANINE_PER_CAN_MG} mg</b><span>L-Theanin</span></div>`;
    info.classList.remove('out');
  };
  if (isFirst || REDUCED_MOTION || instant) {
    applyText();
  } else {
    info.classList.add('out');
    setTimeout(applyText, 280);
  }

  // 5. 3D-Dose, Kopfzeile, Tab-Titel und Link
  state.scenes.story?.setFlavour(index, instant);
  if (isStoryUnderHeader()) setHeaderColours(palette.bg, palette.fg);
  updatePageMeta(flavour, isFirst);
}

/** Tab-Titel, Farbe der Browserleiste, Favicon und #link passen sich dem Modus an */
function updatePageMeta(flavour, isFirst) {
  document.title = `Monit · ${flavour.name}`;
  $('#tc').content = flavour.palette.bg;
  const outline = flavour.body === '#E8E6E1' ? '#999' : 'none';
  const icon =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">' +
    '<rect x="10" y="2" width="12" height="3" rx="1.5" fill="#bbb"/>' +
    `<rect x="8" y="4" width="16" height="25" rx="4" fill="${flavour.body}" stroke="${outline}"/>` +
    '<rect x="10" y="28" width="12" height="3" rx="1.5" fill="#bbb"/></svg>';
  $('#fav').href = 'data:image/svg+xml,' + encodeURIComponent(icon);
  if (!isFirst) history.replaceState(null, '', `#${flavour.id}`);
}

/** Wechselt den Modus; scrollt vorher zum Bereich, wenn er nicht im Bild ist */
export function goStep(index, scrollIntoView = true) {
  autoplayElapsed = 0;
  const wrapped = (index + COUNT) % COUNT; // -1 → 5, 6 → 0
  if (scrollIntoView && !isMostlyInView(story)) {
    setStep(wrapped, true);
    smoothScrollTo(story);
  } else {
    setStep(wrapped);
  }
}

/** Wird jedes Bild aufgerufen. dt = Millisekunden seit dem letzten Bild. */
export function tickAutoplay(dt) {
  if (!state.visible.story || !isMostlyInView(story) || isSheetOpen()) return;
  if (!autoplayPaused && !REDUCED_MOTION) autoplayElapsed += dt;

  // Fortschrittsbalken unter dem aktiven Knopf (gerundet, damit nicht jedes Bild neu gezeichnet wird)
  const progress = Math.round(Math.min(1, autoplayElapsed / AUTOPLAY_MS) * 400) / 400;
  if (activeVariantButton && progress !== lastProgress) {
    activeVariantButton.style.setProperty('--p', progress);
    lastProgress = progress;
  }
  if (autoplayElapsed >= AUTOPLAY_MS) {
    autoplayElapsed = 0;
    setStep((state.step + 1) % COUNT);
  }
}

/** Verkleinert den Namen, falls er nicht in die Spalte passt */
function fitName(element) {
  element.style.fontSize = '';
  const maxWidth = element.parentElement.clientWidth;
  const fontSize = parseFloat(getComputedStyle(element).fontSize);
  if (element.scrollWidth > maxWidth) {
    element.style.fontSize = Math.floor((fontSize * maxWidth / element.scrollWidth) * 0.98) + 'px';
  }
}

/** Schreibt den Namen Buchstabe für Buchstabe; GSAP lässt sie von unten hereinrollen */
function animateName(element, name) {
  const twoLines = name.includes(' ') && innerWidth > 900;
  element.style.whiteSpace = twoLines ? 'normal' : 'nowrap';
  element.innerHTML = name.split(' ').map((word) =>
    '<span style="display:inline-block;overflow:hidden;vertical-align:top;padding-bottom:.06em">' +
    '<span class="ch" style="display:inline-block">' +
    [...word].map((c) => `<span style="display:inline-block">${c}</span>`).join('') +
    '</span></span>',
  ).join(' ');
  fitName(element);
  if (window.gsap && !REDUCED_MOTION) {
    gsap.from(element.querySelectorAll('.ch > span'), {
      yPercent: 105, duration: 0.7, ease: 'power4.out', stagger: 0.025,
    });
  }
}

/* ---------- Zutaten-Fenster ---------- */
export const isSheetOpen = () => sheet.classList.contains('open');

function openSheet() {
  const flavour = FLAVOURS[state.step];
  const rows = nutritionRows(flavour).map(([k, v]) => `<tr><td>${k}</td><td>${v}</td></tr>`).join('');
  $('#zin').innerHTML =
    `<h3 id="zh">Zutaten · ${flavour.name}</h3><p>${ingredientsText(flavour)}</p>` +
    `<table>${rows}</table>` +
    `<small>Nährwerte pro 100 ml. Erhöhter Koffeingehalt (${caffeinePer100ml()} mg/100 ml). ` +
    'Für Kinder und schwangere oder stillende Frauen nicht empfohlen. Beispielwerte.</small>';
  sheet.classList.add('open');
  $('#scrim').classList.add('open');
  state.lenis?.stop(); // Seite hinter dem Fenster nicht mitscrollen
  $('#closeZ').focus();
}

function closeSheet() {
  sheet.classList.remove('open');
  $('#scrim').classList.remove('open');
  state.lenis?.start();
  $('#openZ').focus(); // Fokus zurück, wichtig für Tastatur-Nutzer
}

/* ---------- Start ---------- */
export function initStory() {
  renderOrbs();
  renderVariantButtons();

  variantBar.addEventListener('click', (e) => {
    const button = e.target.closest('button');
    if (button) goStep(Number(button.dataset.i), false);
  });
  $('#prevF').onclick = () => goStep(state.step - 1, false);
  $('#nextF2').onclick = () => goStep(state.step + 1, false);

  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && isSheetOpen()) closeSheet();
    if (!isMostlyInView(story) || isSheetOpen()) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); goStep(state.step + 1, false); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); goStep(state.step - 1, false); }
  });

  // Solange die Maus auf der Karte ist, pausiert der automatische Wechsel
  const card = $('#card');
  card.addEventListener('pointerenter', () => (autoplayPaused = true));
  card.addEventListener('pointerleave', () => (autoplayPaused = false));

  // Dose in der Karte mit Maus/Finger drehen
  let drag = null;
  card.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button')) return;
    drag = { startX: e.clientX, startRotation: state.cardDragRotation };
    card.setPointerCapture(e.pointerId);
  });
  card.addEventListener('pointermove', (e) => {
    if (drag) state.cardDragRotation = drag.startRotation + (e.clientX - drag.startX) * 0.012;
  });
  const endDrag = () => { drag = null; autoplayElapsed = 0; };
  card.addEventListener('pointerup', endDrag);
  card.addEventListener('pointercancel', endDrag);

  $('#openZ').onclick = openSheet;
  $('#closeZ').onclick = closeSheet;
  $('#scrim').onclick = closeSheet;

  addEventListener('resize', () => fitName($('#sname')));

  // Link wie .../monit/#berry öffnet direkt diesen Modus
  const fromLink = FLAVOURS.findIndex((f) => `#${f.id}` === location.hash);
  setStep(Math.max(0, fromLink));
}
