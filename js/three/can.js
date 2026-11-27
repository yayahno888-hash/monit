// Die 3D-Dose: Etikett, Form, Material.
// THREE kommt global vom CDN (siehe main.js), deshalb kein import.
/* global THREE */

import { FLAVOURS, ingredientsText, nutritionRows, CAFFEINE_PER_CAN_MG, CAN_ML } from '../data.js';
import { IS_PHONE } from '../dom.js';

/**
 * Zeichnet das Etikett mit Canvas 2D in ein Bild. Dieses Bild wird dann
 * als Textur um den Zylinder gewickelt. So braucht es keine Fotos.
 * Breite 1024 = einmal um die Dose herum. Mitte = Vorderseite,
 * linker und rechter Rand treffen sich hinten (Zutaten-Etikett).
 */
function drawLabelTexture(flavour) {
  const W = 1024;
  const H = 744;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  // Grundfarbe und ein leichter Verlauf von hell nach dunkel
  ctx.fillStyle = flavour.body;
  ctx.fillRect(0, 0, W, H);
  const shade = ctx.createLinearGradient(0, 0, 0, H);
  shade.addColorStop(0, 'rgba(255,255,255,.08)');
  shade.addColorStop(1, 'rgba(0,0,0,.12)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, W, H);

  // Vorderseite: senkrechte Wortmarke "monit"
  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.fillStyle = flavour.ink;
  ctx.font = '800 250px Outfit, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('monit', 0, 10);
  ctx.restore();

  // Kleine Schrift oben, unten und seitlich
  ctx.fillStyle = flavour.ink;
  ctx.globalAlpha = 0.85;
  ctx.font = '600 22px Outfit, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('ENERGY DRINK', W / 2, 58);
  ctx.fillText(`${flavour.name.toUpperCase()} · ${CAN_ML} ML`, W / 2, H - 40);
  ctx.fillRect(392, 76, 240, 2);
  ctx.fillRect(392, H - 74, 240, 2);
  ctx.font = '500 16px Outfit';
  drawRotatedText(ctx, `KOFFEINHALTIG · ${CAFFEINE_PER_CAN_MG} MG`, 338, H / 2, -Math.PI / 2);
  drawRotatedText(ctx, flavour.taste.toUpperCase(), 686, H / 2, Math.PI / 2);
  ctx.globalAlpha = 1;

  // Rückseite: liegt genau auf der Naht, deshalb an beiden Rändern zeichnen (x = 0 und x = W)
  for (const seamX of [0, W]) drawBackPanel(ctx, flavour, seamX, H);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = IS_PHONE ? 4 : 8; // schärfer, wenn man schräg auf die Dose schaut
  return texture;
}

function drawRotatedText(ctx, text, x, y, angle) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillText(text, 0, 0);
  ctx.restore();
}

/** Zutaten, Nährwerte und ein Strichcode auf der Rückseite */
function drawBackPanel(ctx, flavour, centerX, H) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(centerX - 250, 40, 500, H - 80);
  ctx.clip();

  ctx.fillStyle = flavour.label;
  ctx.beginPath();
  ctx.roundRect(centerX - 230, 46, 460, H - 92, 20);
  ctx.fill();

  const lightLabel = ['mono', 'lime', 'mango'].includes(flavour.id);
  ctx.fillStyle = lightLabel ? '#F5F0DC' : '#171717';
  const left = centerX - 200;
  ctx.textAlign = 'left';
  ctx.font = '700 34px Outfit';
  ctx.fillText('Zutaten', left, 100);

  // Zutatenliste mit Zeilenumbruch bei 400 px
  ctx.font = '400 20px Outfit';
  let line = '';
  let y = 134;
  for (const word of ingredientsText(flavour).split(' ')) {
    const candidate = line ? `${line} ${word}` : word;
    if (ctx.measureText(candidate).width > 400) {
      ctx.fillText(line, left, y);
      y += 25;
      line = word;
    } else {
      line = candidate;
    }
  }
  ctx.fillText(line, left, y);

  // Nährwerttabelle
  y += 42;
  ctx.font = '600 21px Outfit';
  ctx.fillText('Nährwerte pro 100 ml', left, y);
  y += 8;
  ctx.font = '400 20px Outfit';
  for (const [name, value] of nutritionRows(flavour)) {
    y += 29;
    ctx.globalAlpha = 0.35;
    ctx.fillRect(left, y - 22, 400, 1.5);
    ctx.globalAlpha = 1;
    ctx.fillText(name, left, y);
    ctx.textAlign = 'right';
    ctx.fillText(value, centerX + 200, y);
    ctx.textAlign = 'left';
  }

  // Strichcode: abwechselnd Balken und Lücken mit 1 bis 3 Einheiten Breite
  y += 26;
  let x = left;
  for (let i = 0; i < 40; i++) {
    const width = 1 + ((i * 7) % 3);
    if (i % 2 === 0) ctx.fillRect(x, y, width * 2, 46);
    x += width * 2 + 1;
  }
  ctx.restore();
}

/**
 * Spiegelungen für das Metall: ein kleiner "Fotostudio"-Raum mit hellen
 * Lichtflächen, aus dem three.js eine Umgebungs-Textur berechnet.
 */
export function createEnvironmentMap(renderer) {
  const studio = new THREE.Scene();
  studio.add(new THREE.Mesh(
    new THREE.BoxGeometry(10, 10, 10),
    new THREE.MeshBasicMaterial({ color: 0x3a3a3a, side: THREE.BackSide }),
  ));
  const addPanel = (width, height, x, y, z, color) => {
    const panel = new THREE.Mesh(
      new THREE.PlaneGeometry(width, height),
      new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide }),
    );
    panel.position.set(x, y, z);
    panel.lookAt(0, 0, 0);
    studio.add(panel);
  };
  addPanel(1.6, 8, -4.6, 0, 1, 0xffffff);
  addPanel(1.4, 8, 4.6, 0, 1.5, 0xfff4e8);
  addPanel(6, 1.2, 0, 4.6, 0, 0xffffff);
  addPanel(3, 6, 0, 0, -4.8, 0xdedad2);
  addPanel(1, 6, -3, 0, -4.4, 0xffffff);
  addPanel(2, 6, 1.5, 0, 4.8, 0xffffff);

  const generator = new THREE.PMREMGenerator(renderer);
  const texture = generator.fromScene(studio, 0.03).texture;
  generator.dispose();
  return texture;
}

let kit = null;

/**
 * Formen und Materialien werden nur einmal erzeugt und von allen Dosen
 * geteilt. Das spart Speicher und Ladezeit.
 */
export function getCanKit() {
  if (kit) return kit;
  const RADIUS = 0.33;
  // Profil für Deckel und Boden: Punkte [Abstand zur Mitte, Höhe], die um die Achse gedreht werden
  const profile = (points) => points.map(([r, y]) => new THREE.Vector2(r, y));

  // Weicher runder Schatten als kleine Textur
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = shadowCanvas.height = 128;
  const ctx = shadowCanvas.getContext('2d');
  const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  gradient.addColorStop(0, 'rgba(0,0,0,.45)');
  gradient.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 128, 128);

  kit = {
    bodyGeometry: new THREE.CylinderGeometry(RADIUS, RADIUS, 1.36, IS_PHONE ? 40 : 64, 1, true, -Math.PI, Math.PI * 2),
    topGeometry: new THREE.LatheGeometry(profile([
      [RADIUS, 0.68], [RADIUS * 0.985, 0.72], [RADIUS * 0.86, 0.8], [RADIUS * 0.84, 0.815],
      [RADIUS * 0.86, 0.832], [RADIUS * 0.82, 0.838], [RADIUS * 0.78, 0.82], [0, 0.818],
    ]), 48),
    bottomGeometry: new THREE.LatheGeometry(profile([
      [0, -0.8], [RADIUS * 0.55, -0.785], [RADIUS * 0.62, -0.8], [RADIUS * 0.8, -0.79],
      [RADIUS * 0.97, -0.73], [RADIUS, -0.68],
    ]), 48),
    tabGeometry: new THREE.BoxGeometry(0.12, 0.012, 0.07),
    metal: new THREE.MeshStandardMaterial({ color: 0xd8d8d8, metalness: 1, roughness: 0.2, side: THREE.DoubleSide }),
    shadowTexture: new THREE.CanvasTexture(shadowCanvas),
  };

  // Ein Material pro Modus. Auf dem Handy ein einfacheres (ohne Klarlack), weil schneller.
  kit.labelMaterials = FLAVOURS.map((flavour) => {
    const map = drawLabelTexture(flavour);
    return IS_PHONE
      ? new THREE.MeshStandardMaterial({ map, metalness: 0.5, roughness: 0.24, envMapIntensity: 1.35 })
      : new THREE.MeshPhysicalMaterial({
          map, metalness: 0.45, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.2,
        });
  });
  return kit;
}

/**
 * Baut eine Dose. Aufbau:
 *   group  bewegt und neigt die ganze Dose
 *   spin   dreht sie um ihre eigene Achse
 */
export function createCan(flavourIndex, withShadow = true) {
  const k = getCanKit();
  const group = new THREE.Group();
  const spin = new THREE.Group();
  const body = new THREE.Mesh(k.bodyGeometry, k.labelMaterials[flavourIndex]);
  const top = new THREE.Mesh(k.topGeometry, k.metal);
  const bottom = new THREE.Mesh(k.bottomGeometry, k.metal);
  const tab = new THREE.Mesh(k.tabGeometry, k.metal); // Verschlusslasche
  tab.position.set(0.05, 0.83, 0);
  spin.add(body, top, bottom, tab);
  group.add(spin);

  if (withShadow) {
    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({ map: k.shadowTexture, transparent: true, depthWrite: false }),
    );
    shadow.rotation.x = -Math.PI / 2; // flach auf den Boden legen
    shadow.position.y = -0.82;
    shadow.scale.set(0.9, 0.5, 1);
    group.add(shadow);
  }
  return { group, spin, body, top, bottom, tab };
}
