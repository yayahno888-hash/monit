// Gemeinsame Grundlage für alle 3D-Szenen: Renderer, Kamera, Licht, Größe.
// Dazu die automatische Qualitätsanpassung bei langsamen Geräten.
/* global THREE */

import { IS_PHONE } from '../dom.js';
import { state } from '../state.js';
import { getCanKit, createEnvironmentMap } from './can.js';

/**
 * Bildschärfe (Pixel pro CSS-Pixel). Startet hoch und sinkt in 0,25-Schritten bis 1,
 * wenn das Gerät dauerhaft unter ~45 Bildern pro Sekunde liegt.
 * Auf dem Handy schneller (nach ~12 langsamen Bildern), damit das Scrollen nicht ruckelt:
 * flüssig ist dort wichtiger als die letzte Schärfe.
 */
const quality = {
  pixelRatio: Math.min(devicePixelRatio, IS_PHONE ? 2 : 1.75),
  minimum: 1,
};
const SLOW_FRAME_MS = 22; // langsamer als ~45 Bilder pro Sekunde
const FAST_FRAME_MS = 17.5; // etwa 60 Bilder pro Sekunde
const SLOW_FRAMES_BEFORE_DROP = IS_PHONE ? 12 : 45;
const viewers = [];
let slowFrames = 0;

function createRenderer(canvas) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    // Kantenglättung kostet bei hoher Pixeldichte viel und bringt dort kaum etwas
    antialias: !IS_PHONE || devicePixelRatio < 2,
    alpha: true,
    powerPreference: 'high-performance',
    stencil: false,
  });
  renderer.setPixelRatio(quality.pixelRatio);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; // filmischer Look, helle Stellen brennen nicht aus
  return renderer;
}

/** Zwei Lichter: Hauptlicht von links oben vorne, Kantenlicht von rechts hinten */
export function addLights(scene) {
  const key = new THREE.DirectionalLight(0xffffff, 1.3);
  key.position.set(-3, 4, 5);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xffffff, 0.7);
  rim.position.set(3, 1, -4);
  scene.add(rim);
  return { key, rim };
}

/**
 * Ein "Viewer" = ein Canvas mit eigener Szene und Kamera.
 * box ist das Element, nach dessen Größe sich das Canvas richtet.
 */
export function createViewer(canvas, box, { fov = 28 } = {}) {
  const renderer = createRenderer(canvas);
  const scene = new THREE.Scene();
  scene.environment = createEnvironmentMap(renderer);
  const camera = new THREE.PerspectiveCamera(fov, 1, 0.1, 50);
  const lights = addLights(scene);
  const visibilityKey = box.dataset.v;

  // Größe nur prüfen, wenn sich die Box wirklich geändert hat (ResizeObserver)
  let lastWidth = 0;
  let lastHeight = 0;
  let sizeMayHaveChanged = true;
  new ResizeObserver(() => (sizeMayHaveChanged = true)).observe(box);

  const viewer = {
    renderer, scene, camera, lights,

    get isVisible() {
      return state.visible[visibilityKey];
    },

    applyPixelRatio() {
      renderer.setPixelRatio(quality.pixelRatio);
      lastWidth = 0;
      sizeMayHaveChanged = true;
    },

    /** Passt Canvas und Kamera an. onResize(w, h) darf Szene/Kamera dafür anpassen. */
    resizeIfNeeded(onResize) {
      if (!sizeMayHaveChanged) return;
      sizeMayHaveChanged = false;
      const width = box.clientWidth;
      const height = box.clientHeight;
      if (width === lastWidth && height === lastHeight) return;
      lastWidth = width;
      lastHeight = height;
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      onResize?.(width, height);
      camera.updateProjectionMatrix();
    },

    /** Einmal unsichtbar rendern, damit die Grafikkarte alles schon hochgeladen hat */
    prime() {
      const width = Math.max(1, box.clientWidth);
      const height = Math.max(1, box.clientHeight);
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.render(scene, camera);
      lastWidth = 0;
      sizeMayHaveChanged = true;
    },

    /**
     * Shader und Texturen aller Modi vorab vorbereiten. Sonst ruckelt es
     * beim ersten Wechsel, weil der Browser dann erst kompiliert.
     */
    warmUp(mesh) {
      const { labelMaterials } = getCanKit();
      for (const material of labelMaterials) {
        renderer.initTexture(material.map);
        if (mesh) {
          mesh.material = material;
          renderer.compile(scene, camera);
        }
      }
      if (mesh) mesh.material = labelMaterials[0];
      renderer.compile(scene, camera);
    },
  };
  viewers.push(viewer);
  return viewer;
}

/** Aus der Hauptschleife: misst die Bildzeit und senkt bei Bedarf die Schärfe */
export function adaptQuality(frameMs) {
  if (document.hidden || frameMs >= 100) return; // Tab im Hintergrund oder Ausreißer: nicht werten
  if (frameMs > SLOW_FRAME_MS) slowFrames++;
  else if (frameMs < FAST_FRAME_MS) slowFrames = Math.max(0, slowFrames - 1);

  if (slowFrames > SLOW_FRAMES_BEFORE_DROP && quality.pixelRatio > quality.minimum) {
    quality.pixelRatio = Math.max(quality.minimum, Number((quality.pixelRatio - 0.25).toFixed(2)));
    viewers.forEach((v) => v.applyPixelRatio());
    slowFrames = 0;
  }
}
