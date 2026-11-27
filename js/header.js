// Die Kopfzeile übernimmt die Farben des Bereichs, der gerade unter ihr liegt.

import { $ } from './dom.js';
import { state } from './state.js';
import { FLAVOURS } from './data.js';

const header = $('#hdr');
const HEADER_HEIGHT = 70;
let currentColours = '';

export function setHeaderColours(background, foreground) {
  if (currentColours === background + foreground) return; // nichts geändert
  currentColours = background + foreground;
  header.style.setProperty('--bg', background);
  header.style.setProperty('--fg', foreground);
}

const isUnderHeader = (element) => {
  const rect = element.getBoundingClientRect();
  return rect.top <= HEADER_HEIGHT && rect.bottom > HEADER_HEIGHT;
};

export const isStoryUnderHeader = () => isUnderHeader($('#story'));

export function updateHeader() {
  header.classList.toggle('sc', scrollY > 40);

  if (isStoryUnderHeader()) {
    const { bg, fg } = FLAVOURS[state.step].palette;
    setHeaderColours(bg, fg);
  } else if (isUnderHeader($('#anat'))) {
    setHeaderColours('#171717', '#ECEAE6');
  } else if (isUnderHeader($('#photo'))) {
    setHeaderColours('#C8123A', '#FFFFFF');
  } else {
    setHeaderColours('#ECEAE6', '#171717');
  }
}

export function initHeader() {
  addEventListener('scroll', updateHeader, { passive: true });
  updateHeader();
}
