// Weiches Scrollen (Lenis) und Einblend-Animationen beim Scrollen (GSAP).

import { $, REDUCED_MOTION } from './dom.js';
import { state } from './state.js';
import { updateHeader } from './header.js';

const easeInOutQuart = (t) => (t < 0.5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2);

/** Scrollt weich zu einem Element. Längere Wege dauern etwas länger. */
export function smoothScrollTo(element) {
  const target = Math.round(element.getBoundingClientRect().top + scrollY);
  const from = scrollY;
  const duration = Math.min(1.5, Math.max(0.9, Math.abs(target - from) / 1500));

  if (state.lenis) {
    state.lenis.scrollTo(target, { duration, easing: easeInOutQuart });
    return;
  }
  if (REDUCED_MOTION) {
    scrollTo(0, target);
    return;
  }
  // Ohne Lenis: selbst animieren, ein Schritt pro Bild
  const start = performance.now();
  const step = (now) => {
    const progress = Math.min(1, (now - start) / (duration * 1000));
    scrollTo(0, from + (target - from) * easeInOutQuart(progress));
    if (progress < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

/** Links wie href="#story" scrollen weich statt zu springen */
export function initAnchorLinks() {
  document.querySelectorAll('a[href^="#"]').forEach((link) =>
    link.addEventListener('click', (event) => {
      event.preventDefault();
      smoothScrollTo($(link.getAttribute('href')));
    }),
  );
}

/** Teilt ein Wort in einzelne Buchstaben, damit GSAP sie nacheinander animieren kann */
function splitIntoLetters(element) {
  const text = element.textContent;
  element.innerHTML = [...text].map((c) => `<span style="display:inline-block">${c}</span>`).join('');
  return element.children;
}

/** Wird nach dem Laden der Bibliotheken aufgerufen */
export function startScrollEffects() {
  const { Lenis, gsap, ScrollTrigger } = window;

  if (Lenis && !REDUCED_MOTION) {
    state.lenis = new Lenis({ lerp: 0.11 });
    state.lenis.on('scroll', updateHeader);
    if (ScrollTrigger) state.lenis.on('scroll', () => ScrollTrigger.update());
  }
  if (!gsap || !ScrollTrigger) return; // ohne GSAP bleibt alles sichtbar (.no-gsap)

  gsap.ticker.lagSmoothing(0);
  gsap.registerPlugin(ScrollTrigger);
  document.body.classList.remove('no-gsap');

  // Abschnitte gleiten beim Scrollen von unten herein
  gsap.utils.toArray('.rv').forEach((element) =>
    gsap.to(element, {
      opacity: 1, y: 0, duration: 0.9, ease: 'power3.out',
      scrollTrigger: { trigger: element, start: 'top 88%' },
    }),
  );

  // Wortmarke im Hero: Buchstaben steigen nacheinander auf
  gsap.from(splitIntoLetters($('.word')), {
    yPercent: 70, opacity: 0, duration: 1.1, ease: 'power4.out', stagger: 0.07, delay: 0.15,
  });

  // Wortmarke im Footer, erst wenn sie ins Bild kommt
  const footerWord = $('footer .fw');
  gsap.from(splitIntoLetters(footerWord), {
    yPercent: 60, opacity: 0, duration: 1, ease: 'power4.out', stagger: 0.06,
    scrollTrigger: { trigger: footerWord, start: 'top 95%' },
  });

  gsap.from('.ph-txt h2', {
    yPercent: 40, opacity: 0, duration: 1, ease: 'power3.out',
    scrollTrigger: { trigger: '#photo', start: 'top 60%' },
  });
  gsap.from('.hero .tl', { y: 20, opacity: 0, duration: 1, ease: 'power3.out', delay: 0.5 });
}
