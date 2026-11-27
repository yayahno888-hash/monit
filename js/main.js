// Einstiegspunkt: startet alles in der richtigen Reihenfolge.
//
// Ablauf:
//   1. Seite sofort bedienbar machen (Modi, Kopfzeile, Effekte)
//   2. Schrift und Bibliotheken laden, während der Ladebildschirm läuft
//   3. 3D-Szenen Schritt für Schritt aufbauen (ein Schritt pro Bild, damit nichts hängt)
//   4. Ladebildschirm ausblenden und die Hauptschleife starten

import { $, loadScript, supportsWebGL } from './dom.js';
import { state, initVisibilityTracking } from './state.js';
import { initHeader } from './header.js';
import { initStory, tickAutoplay } from './story.js';
import { initEffects, updateCursor } from './effects.js';
import { initAnchorLinks, startScrollEffects } from './scroll.js';
import { adaptQuality } from './three/viewer.js';
import { getCanKit } from './three/can.js';
import {
  createHeroScene, createStoryCanScene, createAnatomyScene, createPhotoScene, renderThumbnails,
} from './three/scenes.js';

const LIBS = {
  gsap: 'https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/gsap.min.js',
  scrollTrigger: 'https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/ScrollTrigger.min.js',
  lenis: 'https://cdn.jsdelivr.net/npm/lenis@1.1.14/dist/lenis.min.js',
  three: 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.min.js',
};
const MAX_WAIT_MS = 7000; // Langsames Netz: spätestens dann trotzdem starten

const setProgress = (percent) => ($('#preBar').style.width = `${percent}%`);

/** Wartet auf das nächste Bild (oder höchstens 80 ms, falls der Tab im Hintergrund ist) */
function nextFrame() {
  return new Promise((resolve) => {
    let done = false;
    const go = () => {
      if (!done) {
        done = true;
        resolve();
      }
    };
    requestAnimationFrame(() => setTimeout(go, 0));
    setTimeout(go, 80);
  });
}

/* ---------- Hauptschleife: eine für alles statt vieler einzelner ---------- */
let lastTime = 0;
function tick(time) {
  const frameMs = lastTime ? Math.min(250, time - lastTime) : 16;
  lastTime = time;

  state.lenis?.raf(time);
  updateCursor();
  tickAutoplay(frameMs);
  for (const scene of Object.values(state.scenes)) scene?.frame(time);
  adaptQuality(frameMs);

  requestAnimationFrame(tick);
}

/* ---------- 3D aufbauen ---------- */
async function build3D() {
  const { scenes } = state;
  const jobs = [
    () => getCanKit(), // Etiketten zeichnen, Formen erzeugen
    () => (scenes.hero = createHeroScene()),
    () => {
      scenes.story = createStoryCanScene();
      scenes.story.setFlavour(state.step, true);
    },
    () => (scenes.anatomy = createAnatomyScene()),
    () => (scenes.photo = createPhotoScene()),
    () => renderThumbnails(),
  ];
  for (let i = 0; i < jobs.length; i++) {
    try {
      jobs[i]();
    } catch (error) {
      console.warn('3D-Schritt fehlgeschlagen:', i, error); // ein Fehler stoppt nicht die ganze Seite
    }
    setProgress(75 + Math.round(((i + 1) / jobs.length) * 25));
    await nextFrame();
  }
  // Ein stiller Durchlauf, damit jede Szene ihre Daten schon auf der Grafikkarte hat
  for (const scene of Object.values(scenes)) {
    try {
      scene?.prime();
    } catch {
      /* egal, dann eben beim ersten echten Bild */
    }
  }
  await nextFrame();
}

/* ---------- Start ---------- */
async function boot() {
  setProgress(10);
  const startedAt = performance.now();

  // Schrift zuerst laden, sonst zeichnet Canvas die Etiketten in einer Ersatzschrift
  const fonts = document.fonts
    ? Promise.all(['800 250px Outfit', '600 22px Outfit', '400 20px Outfit', '700 34px Outfit']
        .map((font) => document.fonts.load(font))).catch(() => {})
    : Promise.resolve();
  const animationLibs = Promise.all([
    loadScript(LIBS.gsap).then(() => loadScript(LIBS.scrollTrigger)),
    loadScript(LIBS.lenis),
  ]).then(() => setProgress(40)).catch(() => {});
  const three = supportsWebGL()
    ? loadScript(LIBS.three).then(() => setProgress(75)).catch(() => {})
    : Promise.resolve();

  await Promise.race([
    Promise.all([fonts, animationLibs, three]),
    new Promise((resolve) => setTimeout(resolve, MAX_WAIT_MS)),
  ]);

  if (window.THREE) await build3D();
  // Ohne 3D (kein WebGL oder Fehler): flache CSS-Dose anzeigen, Seite bleibt bedienbar
  if (!state.scenes.story) document.body.classList.add('no-webgl');

  setProgress(100);
  startScrollEffects();
  requestAnimationFrame(tick);

  // Ladebildschirm mindestens 0,8 s zeigen, damit er nicht nur kurz aufblitzt
  const preloader = $('#pre');
  setTimeout(() => {
    if (window.gsap) gsap.to(preloader, { opacity: 0, duration: 0.6, onComplete: () => preloader.remove() });
    else preloader.remove();
  }, Math.max(250, 800 - (performance.now() - startedAt)));
}

initVisibilityTracking();
initStory();
initHeader();
initEffects();
initAnchorLinks();
boot();
