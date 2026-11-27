// Die vier 3D-Szenen der Seite und die kleinen Vorschaubilder.
// Jede Szene gibt { prime, frame(time) } zurück. frame() wird von der
// Hauptschleife jedes Bild aufgerufen und tut nichts, solange die Szene
// nicht sichtbar ist. So kostet ein Bereich außerhalb des Bildschirms nichts.
/* global THREE */

import { $, FINE_POINTER, REDUCED_MOTION } from '../dom.js';
import { state } from '../state.js';
import { FLAVOURS, ingredientList } from '../data.js';
import { goStep } from '../story.js';
import { createViewer, addLights } from './viewer.js';
import { createCan, getCanKit, createEnvironmentMap } from './can.js';

const clamp01 = (x) => Math.max(0, Math.min(1, x));
const easeOutCubic = (x) => 1 - (1 - x) ** 3;
/** Schießt kurz über das Ziel hinaus und federt zurück */
const easeOutBack = (x) => 1 + 2.7 * (x - 1) ** 3 + 1.7 * (x - 1) ** 2;

/* =====================================================================
   1. Hero: sechs Dosen schweben vor der Wortmarke
   ===================================================================== */

// Positionen: [x, y, z, Drehung, Neigung]. Desktop in einer Reihe, Handy als 3 × 2 Raster.
const HERO_LAYOUT_DESKTOP = [
  [-2.55, 0.05, -0.35, 0.5, -0.12], [-1.55, 0.28, 0.05, 0.25, 0.08], [-0.52, -0.02, 0.35, 0.1, -0.05],
  [0.52, 0.22, 0.3, -0.1, 0.06], [1.55, -0.04, 0.0, -0.25, -0.08], [2.55, 0.24, -0.4, -0.5, 0.12],
];
const HERO_LAYOUT_PHONE = [
  [-1.08, 1.02, 0, 0.3, -0.06], [0, 1.1, 0.2, 0, 0.04], [1.08, 1.02, 0, -0.3, 0.06],
  [-1.08, -1.02, 0.1, 0.3, 0.05], [0, -0.94, 0.3, 0, -0.04], [1.08, -1.02, 0.1, -0.3, -0.05],
];

function showHeroTooltip(index, event) {
  const tip = $('#htip');
  if (index < 0 || !FINE_POINTER) {
    tip.classList.remove('on');
    return;
  }
  tip.textContent = `${FLAVOURS[index].name} ansehen`;
  tip.style.left = `${event.clientX}px`;
  tip.style.top = `${event.clientY}px`;
  tip.classList.add('on');
}

export function createHeroScene() {
  const hero = $('#top');
  const viewer = createViewer($('#gl'), hero, { fov: 30 });
  const group = new THREE.Group();
  viewer.scene.add(group);
  viewer.camera.position.set(0, 0.15, 7);
  viewer.camera.lookAt(0, 0, 0);

  const cans = FLAVOURS.map((_, index) => {
    const can = createCan(index, false);
    group.add(can.group);
    return { ...can, hover: 0 }; // hover geht weich von 0 auf 1
  });

  let isNarrow = false;
  let hoveredIndex = -1;
  let startTime = 0;
  let pendingPointer = null;

  // Raycasting: Welche Dose liegt unter der Maus?
  const raycaster = new THREE.Raycaster();
  const screenPoint = new THREE.Vector2();
  function canUnderPointer(event) {
    const rect = hero.getBoundingClientRect();
    screenPoint.set(
      ((event.clientX - rect.left) / rect.width) * 2 - 1,
      -((event.clientY - rect.top) / rect.height) * 2 + 1,
    );
    raycaster.setFromCamera(screenPoint, viewer.camera);
    const hit = raycaster.intersectObjects(cans.map((c) => c.body), false)[0];
    return hit ? cans.findIndex((c) => c.body === hit.object) : -1;
  }

  // Mausbewegung nur merken; ausgewertet wird einmal pro Bild in frame()
  hero.addEventListener('pointermove', (e) => (pendingPointer = e), { passive: true });
  hero.addEventListener('pointerleave', () => {
    pendingPointer = null;
    hoveredIndex = -1;
    hero.style.cursor = '';
    showHeroTooltip(-1);
  });
  hero.addEventListener('click', (e) => {
    const index = canUnderPointer(e);
    if (index >= 0) goStep(index);
  });

  viewer.warmUp();

  function updateHover() {
    if (!pendingPointer) return;
    const event = pendingPointer;
    pendingPointer = null;
    const index = canUnderPointer(event);
    if (index !== hoveredIndex) {
      hoveredIndex = index;
      hero.style.cursor = index >= 0 ? 'pointer' : '';
      $('#cur').classList.toggle('link', index >= 0);
    }
    showHeroTooltip(hoveredIndex, event);
  }

  function fitToScreen(width, height) {
    isNarrow = width < 700;
    const aspect = width / height;
    if (isNarrow) {
      group.scale.setScalar(Math.min(0.37, (0.37 * aspect) / 0.46));
      group.position.y = -0.1;
    } else {
      const lowScreen = Math.max(0.84, Math.min(1, height / 860)); // niedrige Fenster: etwas kleiner
      group.scale.setScalar(Math.min(0.74, (0.55 * aspect) / 1.4 + 0.24) * lowScreen);
      group.position.y = -0.13 - (1 - lowScreen) * 0.9;
    }
  }

  return {
    prime: () => viewer.prime(),
    frame(time) {
      if (!viewer.isVisible) return;
      updateHover();
      viewer.resizeIfNeeded(fitToScreen);
      if (!startTime) startTime = time;

      const layout = isNarrow ? HERO_LAYOUT_PHONE : HERO_LAYOUT_DESKTOP;
      const wavePhase = (time % 7000) / 7000; // alle 7 s läuft eine "Welle" durch die Reihe
      const { pointer } = state;

      cans.forEach((can, k) => {
        const [x, y, z, turn, tilt] = layout[k];
        can.hover += ((hoveredIndex === k ? 1 : 0) - can.hover) * 0.12;

        const wave = Math.max(0, Math.sin(clamp01((wavePhase - k * 0.06) / 0.18) * Math.PI));
        const lift = wave * (isNarrow ? 0.12 : 0.35);
        const intro = clamp01((time - startTime - k * 110) / 900); // Dosen fallen nacheinander herein
        const drop = (1 - easeOutBack(intro)) * 4;
        const float = Math.sin(time * 0.001 + k * 1.7) * (isNarrow ? 0.03 : 0.05);

        can.group.position.set(x, y + float + can.hover * 0.18 + lift + drop, z + can.hover * 0.4);
        can.spin.rotation.set(
          (pointer.y - 0.5) * 0.18,
          turn + Math.sin(time * 0.0004 + k) * 0.12 + (pointer.x - 0.5) * 0.45 + can.hover * 0.5 + wave * Math.PI,
          tilt * (1 - can.hover),
        );
      });
      viewer.renderer.render(viewer.scene, viewer.camera);
    },
  };
}

/* =====================================================================
   2. Karte im Bereich "Modi": eine Dose, die beim Wechsel heraus- und
      mit neuem Etikett wieder hereinfährt
   ===================================================================== */
export function createStoryCanScene() {
  const card = $('#card');
  const viewer = createViewer($('#gl2'), card, { fov: 26 });
  const can = createCan(0);
  viewer.scene.add(can.group);
  viewer.camera.position.set(0, 0.15, 4.7);
  viewer.camera.lookAt(0, 0, 0);
  viewer.warmUp(can.body);

  const SWAP_MS = 700;
  let swap = null; // laufender Wechsel: { index, start, labelChanged }
  let turn = 0;    // jede Runde eine halbe Drehung weiter

  return {
    prime: () => viewer.prime(),

    setFlavour(index, instant) {
      if (instant || !viewer.isVisible || REDUCED_MOTION) {
        swap = null;
        can.body.material = getCanKit().labelMaterials[index];
        return;
      }
      swap = { index, start: performance.now(), labelChanged: false };
    },

    frame(time) {
      if (!viewer.isVisible) return;
      viewer.resizeIfNeeded((w, h) => can.group.scale.setScalar(Math.min(1, w / h / 0.5) * 0.92));

      let offsetY = 0;
      let roll = 0;
      if (swap) {
        const progress = (time - swap.start) / SWAP_MS;
        if (progress < 0.5) {
          // erste Hälfte: nach unten aus dem Bild fallen
          const e = progress / 0.5;
          offsetY = -e * e * 2.6;
          roll = e * 0.25;
        } else {
          // Mitte: unsichtbar das Etikett tauschen; zweite Hälfte: von unten zurück
          if (!swap.labelChanged) {
            can.body.material = getCanKit().labelMaterials[swap.index];
            swap.labelChanged = true;
            turn += Math.PI;
          }
          const back = easeOutCubic((progress - 0.5) / 0.5);
          offsetY = (1 - back) * 2.6;
          roll = (1 - back) * -0.25;
        }
        if (progress >= 1) swap = null;
      }

      can.group.position.y = offsetY + Math.sin(time * 0.0012) * 0.04;
      can.group.rotation.z = roll;
      // Weich zur Zieldrehung (8 % pro Bild): Rundenzahl + Ziehen mit der Maus + leichtes Pendeln
      const targetRotation = turn + state.cardDragRotation + Math.sin(time * 0.0006) * 0.35;
      can.spin.rotation.y += (targetRotation - can.spin.rotation.y) * 0.08;
      viewer.lights.key.position.x = -3 + Math.sin(time * 0.0004) * 2;
      viewer.renderer.render(viewer.scene, viewer.camera);
    },
  };
}

/* =====================================================================
   3. "Was drin ist": Dose dreht sich, Linien führen zu den Zutaten
   ===================================================================== */
export function createAnatomyScene() {
  const box = $('#abox');
  const viewer = createViewer($('#gl3'), box, { fov: 26 });
  const can = createCan(0, false);
  viewer.scene.add(can.group);
  viewer.lights.key.intensity = 2;
  viewer.lights.rim.color.set(0xf0442e); // rotes Kantenlicht
  viewer.lights.rim.intensity = 2.6;
  const fill = new THREE.DirectionalLight(0xffffff, 1);
  fill.position.set(1, 1, 6);
  viewer.scene.add(fill);
  viewer.warmUp(can.body);

  const svg = $('#alines');
  const list = $('#alabels');
  const LOOP_MS = 12000;
  let labels = [];
  let shownFlavour = -1;
  let autoRotation = 0;
  let lastTime = 0;
  let loopTime = 0;
  let isNarrow = false;
  let wasVisible = false;
  let layoutSize = null;

  // Ziehen zum Drehen
  let drag = null;
  let dragRotation = 0;
  box.addEventListener('pointerdown', (e) => {
    drag = { startX: e.clientX, startRotation: dragRotation };
    box.setPointerCapture(e.pointerId);
  });
  box.addEventListener('pointermove', (e) => {
    if (drag) dragRotation = drag.startRotation + (e.clientX - drag.startX) * 0.012;
  });
  box.addEventListener('pointerup', () => (drag = null));
  box.addEventListener('pointercancel', () => (drag = null));

  function showFlavour(index) {
    shownFlavour = index;
    const flavour = FLAVOURS[index];
    can.body.material = getCanKit().labelMaterials[index];
    $('#anSub').textContent = `Monit ${flavour.name} · Zutaten`;

    const items = ingredientList(flavour);
    list.innerHTML = items.map((_, k) => `<li class="${k % 2 ? 'r' : 'l'}"><b></b><span></span></li>`).join('');
    [...list.children].forEach((li, k) => {
      li.querySelector('b').textContent = items[k].title; // textContent statt innerHTML: sicher
      li.querySelector('span').textContent = items[k].detail;
    });
    svg.innerHTML = items.map(() => '<path/><circle r="3"/>').join('');
    labels = [...list.children].map((li, k) => ({
      li, path: svg.children[k * 2], dot: svg.children[k * 2 + 1], side: k % 2 ? 1 : -1,
    }));
    layoutSize = null;
    loopTime = 0;
  }

  /** Rechnet aus, wo die Dose auf dem Bildschirm ist, und legt Linien und Beschriftungen daneben */
  function layoutLines() {
    const W = box.clientWidth;
    const H = box.clientHeight;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    // 3D-Punkte (Rand und Oberkante der Dose) in Bildschirm-Koordinaten umrechnen
    const edge = new THREE.Vector3(0.33, 0, 0).project(viewer.camera);
    const top = new THREE.Vector3(0, 0.7, 0).project(viewer.camera);
    const centerX = W / 2;
    const centerY = H / 2;
    const canRadius = (Math.abs(edge.x) * W) / 2;
    const canHalfHeight = (Math.abs(top.y) * H) / 2;
    const reach = Math.min(W * 0.2, 240);

    const place = (group, side) => group.forEach((label, j) => {
      const steps = Math.max(1, group.length - 1);
      const labelY = centerY - canHalfHeight * 0.75 + (group.length > 1 ? (j * canHalfHeight * 1.5) / steps : 0);
      const startX = centerX + side * canRadius * 0.9;
      const startY = centerY - canHalfHeight * 0.6 + (j * canHalfHeight * 1.2) / steps;
      const bendX = centerX + side * (canRadius + reach * 0.35);
      const endX = centerX + side * (canRadius + reach);
      label.dot.setAttribute('cx', startX);
      label.dot.setAttribute('cy', startY);
      label.path.setAttribute('d', `M${startX} ${startY} L${bendX} ${labelY} L${endX} ${labelY}`);
      label.length = label.path.getTotalLength();
      label.path.style.strokeDasharray = label.length;
      label.li.style.left = `${endX + side * 12}px`;
      label.li.style.top = `${labelY}px`;
    });
    place(labels.filter((l) => l.side < 0), -1);
    place(labels.filter((l) => l.side > 0), 1);
    layoutSize = `${W}x${H}`;
  }

  return {
    prime: () => viewer.prime(),
    frame(time) {
      const visible = viewer.isVisible;
      // Beim Hereinscrollen den gerade gewählten Modus übernehmen
      if (visible && !wasVisible && shownFlavour !== state.step) showFlavour(Math.max(0, state.step));
      wasVisible = visible;
      if (!visible) {
        lastTime = 0;
        return;
      }
      if (shownFlavour < 0) showFlavour(0);
      viewer.resizeIfNeeded((w) => {
        isNarrow = w < 900;
        layoutSize = null;
      });

      const dt = lastTime ? Math.min(60, time - lastTime) : 16;
      lastTime = time;
      loopTime += dt;

      // Kamera-Abstand so, dass die Dose in jedes Seitenverhältnis passt
      const distance = isNarrow
        ? 6.4 / Math.min(1, innerWidth / innerHeight / 0.8)
        : 6.4 / Math.min(1, innerHeight / 860);
      viewer.camera.position.set(0, 0, distance);
      viewer.camera.lookAt(0, isNarrow ? -0.25 : 0, 0);
      viewer.camera.updateMatrixWorld();
      if (!isNarrow && layoutSize !== `${box.clientWidth}x${box.clientHeight}`) layoutLines();

      autoRotation += dt * 0.0004;
      can.spin.rotation.y = autoRotation + dragRotation;
      can.group.rotation.z = 0.1 + Math.sin(time * 0.0007) * 0.04;
      can.group.position.y = Math.sin(time * 0.0011) * 0.05;

      // 12-Sekunden-Schleife: Linien zeichnen sich nacheinander, am Ende alle zurück
      const cycle = (loopTime % LOOP_MS) / LOOP_MS;
      labels.forEach((label, k) => {
        const progress = cycle < 0.84
          ? easeOutCubic(clamp01((cycle - 0.04 - k * 0.06) / 0.14))
          : clamp01((0.98 - cycle) / 0.1);
        const dashOffset = Math.round((label.length || 0) * (1 - progress));
        const opacity = (isNarrow ? progress : clamp01((progress - 0.75) / 0.25)).toFixed(3);
        // Nur ins DOM schreiben, wenn sich etwas geändert hat
        if (!isNarrow && dashOffset !== label.lastOffset) {
          label.path.style.strokeDashoffset = dashOffset;
          label.dot.style.opacity = progress > 0 ? 1 : 0;
          label.lastOffset = dashOffset;
        }
        if (opacity !== label.lastOpacity) {
          label.li.style.setProperty('--o', opacity);
          label.lastOpacity = opacity;
        }
      });

      viewer.lights.key.position.set(-3 + Math.sin(time * 0.0004) * 2, 4, 5);
      viewer.renderer.render(viewer.scene, viewer.camera);
    },
  };
}

/* =====================================================================
   4. Foto-Bereich: Dose dreht sich beim Hereinscrollen ins Bild
   ===================================================================== */
export function createPhotoScene() {
  const box = $('#photo');
  const viewer = createViewer($('#gl4'), box, { fov: 24 });
  const can = createCan(0, false);
  viewer.scene.add(can.group);
  viewer.camera.position.set(0, 0, 6);
  viewer.camera.lookAt(0, 0, 0);
  viewer.lights.key.intensity = 1.8;
  viewer.lights.rim.intensity = 1.4;
  const fill = new THREE.DirectionalLight(0xffd0d8, 0.8); // rosa Licht von unten
  fill.position.set(2, -1, 4);
  viewer.scene.add(fill);
  viewer.warmUp(can.body);

  let isNarrow = false;
  let reveal = 0; // 0 = noch nicht da, 1 = ganz im Bild

  return {
    prime: () => viewer.prime(),
    frame(time) {
      if (!viewer.isVisible) return;
      viewer.resizeIfNeeded((w, h) => {
        isNarrow = w < 700;
        can.group.scale.setScalar(isNarrow ? 0.6 : 1.05);
        can.group.position.x = isNarrow ? 0 : Math.min(1.15, 0.55 * (w / h));
      });
      reveal += ((box.classList.contains('in') ? 1 : 0) - reveal) * 0.035;

      can.group.rotation.z = -0.42 + Math.sin(time * 0.0007) * 0.05;
      can.group.rotation.x = 0.12;
      can.spin.rotation.y = -0.35 + Math.sin(time * 0.00045) * 0.55 - (1 - reveal) * 1.5;
      can.group.position.y = (isNarrow ? 0.42 : 0) + Math.sin(time * 0.0011) * 0.06 - (1 - reveal) * 0.8;
      viewer.lights.key.position.set(-3 + Math.sin(time * 0.0005) * 2, 4, 5);
      viewer.renderer.render(viewer.scene, viewer.camera);
    },
  };
}

/* =====================================================================
   5. Vorschaubilder für die Leiste "Modus wählen"
      Einmal mit einem kleinen Renderer fotografieren, dann als <img> einsetzen.
   ===================================================================== */
export function renderThumbnails() {
  try {
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(1);
    renderer.setSize(90, 180);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    const scene = new THREE.Scene();
    scene.environment = createEnvironmentMap(renderer);
    const camera = new THREE.PerspectiveCamera(22, 0.5, 0.1, 20);
    camera.position.set(0, 0, 5.3);
    camera.lookAt(0, 0, 0);
    addLights(scene);
    const can = createCan(0, false);
    can.spin.rotation.y = -0.3;
    can.group.rotation.z = -0.06;
    scene.add(can.group);

    [...$('#vars').children].forEach((button, i) => {
      can.body.material = getCanKit().labelMaterials[i];
      renderer.render(scene, camera);
      const image = new Image();
      image.alt = '';
      image.src = renderer.domElement.toDataURL('image/png');
      button.querySelector('.ph').replaceWith(image);
    });
    renderer.dispose();
    renderer.forceContextLoss(); // Browser erlauben nur wenige WebGL-Kontexte gleichzeitig
  } catch {
    // Kein Problem: dann bleiben die farbigen Platzhalter stehen
  }
}
