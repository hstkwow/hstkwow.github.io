// Shared initialization for Home, Projects, and Blog.
import { $, reducedMotion } from './dom.js?v=d253863f81';
import { initPalette } from './palette.js?v=c87ce6b25e';

// Theme toggle + browser theme-color synchronization.
(() => {
  const button = $('theme');
  if (!button) return;
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  function set(dark, store) {
    document.documentElement.classList.toggle('dark', dark);
    button.setAttribute('aria-pressed', String(dark));
    button.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
    button.title = dark ? 'Light theme' : 'Dark theme';
    if (metaTheme) metaTheme.content = dark ? '#171816' : '#f5f1e8';
    if (store) try { localStorage.setItem('theme', dark ? 'dark' : 'light'); } catch {}
    document.dispatchEvent(new CustomEvent('themechange', { detail: { dark } }));
  }
  set(document.documentElement.classList.contains('dark'), false);
  button.addEventListener('click', () => set(!document.documentElement.classList.contains('dark'), true));
})();

// Floating capsule navigation indicator and scroll elevation.
(() => {
  const masthead = document.querySelector('.masthead');
  const nav = masthead?.querySelector('nav');
  const pill = nav?.querySelector('.nav-indicator');
  if (!pill) return;
  const current = nav.querySelector('[aria-current="page"]');
  function moveTo(link, instant) {
    if (!link) { pill.style.opacity = '0'; return; }
    if (instant || reducedMotion()) pill.style.transition = 'none';
    pill.style.opacity = '1';
    pill.style.width = link.offsetWidth + 'px';
    pill.style.transform = `translateX(${link.offsetLeft}px)`;
    if (instant) requestAnimationFrame(() => requestAnimationFrame(() => pill.style.removeProperty('transition')));
  }
  nav.addEventListener('pointerover', e => { const a = e.target.closest('a'); if (a) moveTo(a); });
  nav.addEventListener('focusin', e => { const a = e.target.closest('a'); if (a) moveTo(a); });
  nav.addEventListener('pointerleave', () => moveTo(current));
  nav.addEventListener('focusout', e => { if (!nav.contains(e.relatedTarget)) moveTo(current); });
  moveTo(current, true);
  document.fonts?.ready.then(() => moveTo(current, true));
  addEventListener('resize', () => moveTo(current, true));

  // Quiet back-to-top button for long pages.
  const topBtn = document.createElement('button');
  topBtn.type = 'button';
  topBtn.className = 'back-to-top';
  topBtn.setAttribute('aria-label', 'Back to top');
  topBtn.title = 'Back to top';
  topBtn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M6 11l6-6 6 6"/></svg>';
  topBtn.addEventListener('click', () => {
    const brand = masthead.querySelector('.brand');
    (brand.offsetWidth ? brand : current)?.focus({ preventScroll: true });
    scrollTo({ top: 0, behavior: reducedMotion() ? 'auto' : 'smooth' });
  });
  document.body.append(topBtn);

  const footer = document.querySelector('footer');
  const narrow = matchMedia('(max-width: 760px)');
  let lastY = 0, goingUp = false;
  const onScroll = () => {
    const y = scrollY;
    masthead.classList.toggle('scrolled', y > 8);
    const overlap = footer ? Math.max(0, innerHeight - footer.getBoundingClientRect().top) : 0;
    // On a phone the button competes with the text. Reveal it on an upward
    // scroll or near the footer, keeping keyboard navigation available.
    if (Math.abs(y - lastY) > 24) {
      goingUp = y < lastY;
      lastY = y;
    }
    topBtn.classList.toggle('visible', y > 420 && (!narrow.matches || goingUp || overlap > 0));
    topBtn.inert = y <= 420;
    topBtn.style.setProperty('--back-top-bottom', `${Math.max(76, overlap + 16)}px`);
  };
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);
  new ResizeObserver(onScroll).observe(document.querySelector('main'));
  onScroll();
})();

initPalette();
