// Gemeinsamer Zustand, den mehrere Module lesen.
// Alles an einer Stelle, statt viele globale Variablen zu verteilen.

export const state = {
  /** Aktiver Modus (Index in FLAVOURS). -1 = noch keiner gewählt */
  step: -1,

  /** Wie weit der Nutzer die Dose in der Karte mit der Maus gedreht hat */
  cardDragRotation: 0,

  /** Mausposition, normiert von 0 bis 1 (für die Neigung der Hero-Dosen) */
  pointer: { x: 0.5, y: 0.5 },

  /** Lenis-Instanz für weiches Scrollen (null, wenn nicht geladen) */
  lenis: null,

  /** Die vier 3D-Szenen. Jede hat frame(time), die Hauptschleife ruft sie auf. */
  scenes: { hero: null, story: null, anatomy: null, photo: null },

  /** Welche Bereiche gerade sichtbar sind. Unsichtbare Szenen rendern nicht. */
  visible: {},
};

/** Beobachtet die Bereiche und schreibt in state.visible, ob sie im Bild sind */
export function initVisibilityTracking() {
  const observer = new IntersectionObserver(
    (entries) => entries.forEach((e) => (state.visible[e.target.dataset.v] = e.isIntersecting)),
    { rootMargin: '80px 0px' },
  );
  const areas = { story: '#story', top: '#top', card: '#card', abox: '#abox', photo: '#photo' };
  for (const [key, selector] of Object.entries(areas)) {
    const element = document.querySelector(selector);
    element.dataset.v = key;
    state.visible[key] = false;
    observer.observe(element);
  }
}
