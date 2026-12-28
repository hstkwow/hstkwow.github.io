// Home previews are rendered at build time; set up the globe, subtle motion, and email copy.
import '../core/site.js?v=fb28fff064';
import { initGlobe } from './globe.js?v=acbfda91a1';
import { scramble, onEnter } from '../core/fx.js?v=60a4176a41';

const globe = document.getElementById('globe');
if (globe) initGlobe(globe);

scramble(document.querySelector('.section-kicker > span:first-child'), 650);
onEnter([...document.querySelectorAll('.home-section:not([hidden])')]);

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
