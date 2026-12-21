// Home previews are rendered at build time; set up the globe, subtle motion, and email copy.
import '../core/site.js?v=2a10eda844';
import { initGlobe } from './globe.js?v=19924a0cc5';
import { scramble, onEnter } from '../core/fx.js';

const globe = document.getElementById('globe');
if (globe) initGlobe(globe);

scramble(document.querySelector('.section-kicker > span:first-child'), 650);
onEnter([...document.querySelectorAll('.home-section:not([hidden])')]);

const emailLink = document.querySelector('.contact-link[href^="mailto:"]');
if (emailLink && navigator.clipboard?.writeText) {
  const address = emailLink.getAttribute('href').slice(7);
  const label = emailLink.querySelector('span');
  let resetTimer = 0;
  emailLink.addEventListener('click', async e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    try {
      await navigator.clipboard.writeText(address);
      clearTimeout(resetTimer);
      emailLink.classList.add('copied');
      if (label) label.textContent = 'Copied ✓';
      resetTimer = setTimeout(() => {
        emailLink.classList.remove('copied');
        if (label) label.textContent = 'Email';
      }, 1600);
    } catch {
      location.href = emailLink.href;
    }
  });
}
