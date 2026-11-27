// Kleine Effekte: eigener Cursor, magnetische Knöpfe, Kurve, Session-Uhr.

import { $, FINE_POINTER, REDUCED_MOTION } from './dom.js';
import { state } from './state.js';

/** Wird jedes Bild aus der Hauptschleife aufgerufen. Ohne Maus: nichts tun. */
export let updateCursor = () => {};

function initCursor() {
  addEventListener('pointermove', (e) => {
    state.pointer.x = e.clientX / innerWidth;
    state.pointer.y = e.clientY / innerHeight;
  });
  if (!FINE_POINTER) return;

  const cursor = $('#cur');
  const dot = cursor.lastChild;
  let targetX = innerWidth / 2;
  let targetY = innerHeight / 2;
  let ringX = targetX;
  let ringY = targetY;

  addEventListener('pointermove', (e) => {
    cursor.classList.toggle('on', e.pointerType === 'mouse');
    targetX = e.clientX;
    targetY = e.clientY;
    const overLink = Boolean(e.target.closest('a, button'));
    cursor.classList.toggle('link', overLink); // Ring wird gefüllt
    cursor.classList.toggle('big', !overLink && Boolean(e.target.closest('#card, #abox'))); // Ring wird groß
  });
  document.addEventListener('pointerleave', () => (cursor.style.opacity = 0));
  document.addEventListener('pointerenter', () => (cursor.style.opacity = 1));

  // Der Ring folgt der Maus mit Verzögerung (22 % des Abstands pro Bild),
  // der Punkt sitzt immer genau auf der Maus.
  updateCursor = () => {
    const dx = targetX - ringX;
    const dy = targetY - ringY;
    if (Math.abs(dx) + Math.abs(dy) < 0.1) return; // Maus steht: nichts zu tun
    ringX += dx * 0.22;
    ringY += dy * 0.22;
    cursor.style.transform = `translate3d(${ringX}px,${ringY}px,0)`;
    dot.style.transform = `translate3d(${targetX - ringX}px,${targetY - ringY}px,0)`;
  };
}

/** Knöpfe ziehen sich leicht zur Maus hin */
function initMagneticButtons() {
  if (!FINE_POINTER || REDUCED_MOTION) return;
  document.querySelectorAll('.btn, .cta, .carr').forEach((button) => {
    button.addEventListener('pointermove', (e) => {
      const rect = button.getBoundingClientRect();
      const x = (e.clientX - rect.left - rect.width / 2) * 0.25;
      const y = (e.clientY - rect.top - rect.height / 2) * 0.35;
      button.style.transform = `translate(${x}px,${y}px)`;
    });
    button.addEventListener('pointerleave', () => (button.style.transform = ''));
  });
}

/** Fügt die Klasse "in" hinzu, sobald das Element genug sichtbar ist (startet CSS-Animationen) */
function revealWhenVisible(element, threshold, once) {
  new IntersectionObserver((entries, observer) => entries.forEach((entry) => {
    if (!entry.isIntersecting) return;
    entry.target.classList.add('in');
    if (once) observer.disconnect();
  }), { threshold }).observe(element);
}

/** Zeigt, wie lange man schon auf der Seite ist: 00:00 */
function initSessionTimer() {
  const element = $('#sess');
  const start = Date.now();
  let shown = '';
  setInterval(() => {
    const seconds = Math.floor((Date.now() - start) / 1000);
    const hours = seconds >= 3600 ? `${Math.floor(seconds / 3600)}:` : '';
    const minutes = String(Math.floor(seconds / 60) % 60).padStart(2, '0');
    const text = `${hours}${minutes}:${String(seconds % 60).padStart(2, '0')}`;
    if (text !== shown) element.textContent = shown = text;
  }, 1000);
}

export function initEffects() {
  initCursor();
  initMagneticButtons();
  revealWhenVisible($('#photo'), 0.35, false);
  revealWhenVisible($('#chart'), 0.45, true);
  initSessionTimer();
}
