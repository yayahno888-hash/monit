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
| Aufbau | Eine einzige `index.html` (~55 KB eigener Code), keine Bilddateien |
| 3D | three.js 0.160 |
| Animation & Scrollen | GSAP 3.12 mit ScrollTrigger, Lenis |
| Schrift | Outfit (Google Fonts) |
| Hosting | GitHub Pages |

**Leistung:** Alle 3D-Szenen laufen in einer gemeinsamen Animationsschleife und pausieren außerhalb des Bildschirms. Texturen und Shader werden hinter dem Ladebildschirm vorbereitet. Die Bildschärfe passt sich dem Gerät an und sinkt nur, wenn ein Gerät wirklich nicht mehr flüssig läuft.

## Lokal ansehen

Repository klonen und `index.html` im Browser öffnen. Es gibt keinen Build-Schritt; die Bibliotheken kommen per CDN.

## Arbeitsweise

Konzept, Marke, Gestaltung, alle Entscheidungen und das Testen auf echten Geräten: **Kyrylo Yakhno**. Den Großteil des Codes hat Claude, ein KI-Assistent, nach meinen Vorgaben geschrieben. Ich arbeite mich gerade Stück für Stück in den Code ein, damit ich jede Stelle selbst erklären kann.

---

Monit ist eine erfundene Marke. Alle Produktdaten, Nährwerte und Kurven sind Beispielwerte.
