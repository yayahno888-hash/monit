# Monit · Ruhiger Fokus für lange Sessions

Launch-Seite für **Monit**, eine erfundene Energy-Drink-Marke. Die Idee: kein lauter Drink mit Spitze und Absturz, sondern ruhige Energie für Code, Design und Lernen am Bildschirm. Statt Geschmackssorten gibt es sechs **Modi**: Deep Work, Afterlunch, Sprint, Night Shift, Zero und Monochrom.

**Live:** https://yayahno888-hash.github.io/monit/
**Case Study:** https://yayahno888-hash.github.io/case-monit.html

![Startseite von Monit](https://yayahno888-hash.github.io/img/monit-hero.jpg)

## Was die Seite zeigt

- **Sechs Dosen in Echtzeit-3D** (three.js). Die Etiketten werden im Browser gezeichnet, es gibt keine Fotos.
- **Farbe als System:** Jeder Modus hat eine eigene Palette. Hintergrund, Schrift, Tab-Icon und Browserleiste wechseln zusammen, und jeder Modus hat einen eigenen Link (zum Beispiel `#berry` für Night Shift).
- **„Keine Spitze. Kein Absturz.“:** Eine Kurve vergleicht den Energieverlauf mit einem typischen Energy Drink (schematisch, keine Messwerte).
- **Zutaten-Ansicht:** Linien führen von der Dose zu den Zutaten des gewählten Modus.
- **Handy-Version:** eigenes Layout und eigene Kameras statt einer verkleinerten Desktop-Seite.

## Technik

| Bereich | Umsetzung |
|---|---|
| Aufbau | HTML, CSS und JavaScript-Module, kein Build-Schritt, keine Fotos für die Dosen |
| 3D | three.js 0.160 |
| Animation & Scrollen | GSAP 3.12 mit ScrollTrigger, Lenis |
| Tests | `node --test`, laufen bei jedem Push per GitHub Actions |
| Schrift | Outfit (Google Fonts) |
| Hosting | GitHub Pages |

## Aufbau des Codes

```
index.html          Inhalt der Seite
css/style.css       Gestaltung, in 12 Abschnitte gegliedert
js/
  main.js           Start: lädt Bibliotheken, baut 3D auf, Hauptschleife
  data.js           Produktdaten der sechs Modi (ohne DOM, deshalb testbar)
  state.js          gemeinsamer Zustand: aktiver Modus, sichtbare Bereiche, Szenen
  story.js          Bereich "Modi": Wechsel, Autoplay, Zutaten-Fenster
  header.js         Kopfzeile übernimmt die Farbe des Bereichs darunter
  scroll.js         weiches Scrollen und Einblend-Animationen
  effects.js        Cursor, magnetische Knöpfe, Kurve, Session-Uhr
  dom.js            Hilfsfunktionen und Geräte-Erkennung
  three/
    can.js          Dose: Etikett (Canvas 2D), Form, Material
    viewer.js       Renderer, Kamera, Licht, Qualitätsanpassung
    scenes.js       die vier 3D-Szenen und die Vorschaubilder
tests/data.test.js  prüft, dass alle Produktangaben zueinander passen
```

**Wie die Teile zusammenspielen:** `setStep()` in `story.js` ist die zentrale Funktion. Sie setzt nur CSS-Variablen für die Farben (den Übergang macht CSS), tauscht Text und Etikett und passt Tab-Titel, Favicon und Link an. Die 3D-Szenen lesen den aktiven Modus aus `state.js`.

**Leistung:** Alle 3D-Szenen laufen in *einer* gemeinsamen Animationsschleife und pausieren außerhalb des Bildschirms (IntersectionObserver). Formen und Materialien werden einmal erzeugt und von allen Dosen geteilt. Shader werden hinter dem Ladebildschirm vorbereitet, damit beim ersten Wechsel nichts ruckelt. Die Bildschärfe sinkt automatisch, wenn ein Gerät dauerhaft nicht flüssig läuft.

**Robustheit:** Ohne WebGL zeigt die Karte eine flache Dose aus CSS in der Farbe des Modus, die Seite bleibt voll bedienbar. Wer im System "Bewegung reduzieren" eingestellt hat, bekommt keine Autoplay- und Scroll-Animationen.

## Lokal ansehen

JavaScript-Module brauchen einen kleinen Webserver (direkt per Doppelklick geht es nicht):

```
npm start          # oder: python -m http.server
npm test           # Tests ausführen
```

## Arbeitsweise

Konzept, Marke, Gestaltung, alle Entscheidungen und das Testen auf echten Geräten: **Kyrylo Yakhno**. Den Großteil des Codes hat Claude, ein KI-Assistent, nach meinen Vorgaben geschrieben. Ich arbeite mich gerade Stück für Stück in den Code ein, damit ich jede Stelle selbst erklären kann.

---

Monit ist eine erfundene Marke. Alle Produktdaten, Nährwerte und Kurven sind Beispielwerte.
