// Home previews are rendered at build time; set up the globe, subtle motion, and email copy.
import '../core/site.js?v=fb28fff064';
import { initGlobe } from './globe.js?v=98c3500eac';
import { scramble, onEnter } from '../core/fx.js?v=60a4176a41';

const globe = document.getElementById('globe');
if (globe) initGlobe(globe);

scramble(document.querySelector('.section-kicker > span:first-child'), 650);
onEnter([...document.querySelectorAll('.home-section:not([hidden])')]);

// A small easter egg keeps the awards timeline out of the first impression.
// Two clicks on the accent dot reveal it with a restrained expansion effect.
const nameDot = document.querySelector('.name-dot');
const honors = document.getElementById('honors-awards');
if (nameDot && honors) {
  let revealed = false;
  nameDot.addEventListener('click', () => {
    if (revealed) return;
    nameDot.classList.remove('pulse');
    requestAnimationFrame(() => nameDot.classList.add('pulse'));
  });
  nameDot.addEventListener('dblclick', event => {
    event.preventDefault();
    if (revealed) return;
    revealed = true;
    honors.hidden = false;
    honors.open = true;
    honors.classList.add('unlocked');
    nameDot.classList.add('unlocked');
    nameDot.setAttribute('aria-expanded', 'true');
    nameDot.setAttribute('aria-label', 'Honors and awards shown');
  });
}

const emailLink = document.querySelector('.contact-link[href^="mailto:"]');
if (emailLink && navigator.clipboard?.writeText) {
  const address = emailLink.getAttribute('href').slice(7);
  const status = emailLink.querySelector('.copy-status');
  emailLink.title = 'Copy email address';
  emailLink.setAttribute('aria-label', 'Copy email address for Sun Tao');
  let resetTimer = 0;
  emailLink.addEventListener('click', async e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    try {
      await navigator.clipboard.writeText(address);
      clearTimeout(resetTimer);
      emailLink.classList.add('copied');
      status.textContent = 'Email copied';
      resetTimer = setTimeout(() => {
        emailLink.classList.remove('copied');
        status.textContent = '';
      }, 1600);
    } catch {
      location.href = emailLink.href;
    }
  });
}
