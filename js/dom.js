// Kleine Hilfsfunktionen für die Seite und Infos über das Gerät.

export const $ = (selector) => document.querySelector(selector);

/** Handy oder Tablet (Touch und kleiner Bildschirm): dort sparen wir Leistung */
export const IS_PHONE =
  matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 900;

/** Nutzer hat im System "Bewegung reduzieren" eingeschaltet */
export const REDUCED_MOTION = matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Echte Maus vorhanden (für eigenen Cursor und Tooltips) */
export const FINE_POINTER = matchMedia('(pointer: fine)').matches;

/** Lädt ein externes Skript (z. B. three.js vom CDN) und wartet, bis es da ist */
export function loadScript(src) {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = src;
    script.onload = resolve;
    script.onerror = reject;
    document.head.appendChild(script);
  });
}

/** Liegt das Element ungefähr in der Mitte des Bildschirms? */
export function isMostlyInView(element) {
  const rect = element.getBoundingClientRect();
  return rect.bottom > innerHeight * 0.35 && rect.top < innerHeight * 0.65;
}

/** Kann der Browser WebGL (3D)? Wenn nicht, zeigt die Seite eine flache Version. */
export function supportsWebGL() {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext && (canvas.getContext('webgl2') || canvas.getContext('webgl')),
    );
  } catch {
    return false;
  }
}
