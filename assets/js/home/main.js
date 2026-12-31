// Home previews are rendered at build time; set up the globe, subtle motion, and email copy.
import '../core/site.js?v=fb28fff064';
import { initGlobe } from './globe.js?v=98c3500eac';
import { scramble, onEnter } from '../core/fx.js?v=60a4176a41';

const globe = document.getElementById('globe');
if (globe) initGlobe(globe);

scramble(document.querySelector('.section-kicker > span:first-child'), 650);
onEnter([...document.querySelectorAll('.home-section:not([hidden])')]);

// A small easter egg keeps the awards timeline out of the first impression.
// Two clicks inflate the dot, then release a one-shot burst that reveals it.
const nameDot = document.querySelector('.name-dot');
const honors = document.getElementById('honors-awards');
const homeTitle = document.getElementById('home-title');
const nameWord = homeTitle?.querySelector('.name-word');
if (nameDot && honors && homeTitle && nameWord) {
  let clickCount = 0;
  let exploded = false;
  let springFrame = 0;
  let currentScale = 1;
  let currentAngle = 0;

  const revealHonors = () => {
    honors.hidden = false;
    // Keep the timeline collapsed. The native details control opens it on demand.
    honors.open = false;
    honors.classList.add('unlocked');
    nameDot.setAttribute('aria-expanded', 'true');
    nameDot.setAttribute('aria-label', 'Honors and awards revealed');
  };

  const createBurst = () => {
    const layer = document.createElement('span');
    layer.className = 'name-burst';
    layer.setAttribute('aria-hidden', 'true');
    const titleRect = homeTitle.getBoundingClientRect();
    const dotRect = nameDot.getBoundingClientRect();
    const originX = dotRect.left - titleRect.left + dotRect.width / 2;
    const originY = dotRect.top - titleRect.top + dotRect.height / 2;
    const colors = ['var(--accent)', 'var(--ink)', '#f5c77a', '#f0a26f'];
    const particles = [];

    for (let index = 0; index < 18; index += 1) {
      const particle = document.createElement('i');
      const angle = (Math.PI * 2 * index / 18) + (Math.random() - .5) * .28;
      const speed = 2.2 + Math.random() * 3.2;
      particle.className = 'name-burst-particle';
      particle.style.left = `${originX}px`;
      particle.style.top = `${originY}px`;
      particle.style.setProperty('--particle-size', `${2 + Math.random() * 4}px`);
      particle.style.setProperty('--particle-color', colors[index % colors.length]);
      layer.appendChild(particle);
      particles.push({
        element: particle,
        x: 0,
        y: 0,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - (1 + Math.random() * 1.8),
        gravity: .12 + Math.random() * .1,
        drag: .975 + Math.random() * .012,
        rotation: Math.random() * 360,
        spin: -7 + Math.random() * 14,
        age: 0,
        life: 620 + Math.random() * 420,
      });
    }
    homeTitle.appendChild(layer);
    let last = performance.now();
    const animateParticles = now => {
      const delta = Math.min(32, now - last) / 16.667;
      last = now;
      let active = 0;
      particles.forEach(particle => {
        particle.age += delta * 16.667;
        const progress = particle.age / particle.life;
        if (progress >= 1) return;
        active += 1;
        particle.vx *= particle.drag ** delta;
        particle.vy = particle.vy * (particle.drag ** delta) + particle.gravity * delta;
        particle.x += particle.vx * delta;
        particle.y += particle.vy * delta;
        particle.rotation += particle.spin * delta;
        const fade = progress < .12 ? progress / .12 : 1 - ((progress - .12) / .88);
        particle.element.style.opacity = Math.max(0, fade).toFixed(3);
        particle.element.style.transform = `translate3d(${particle.x.toFixed(2)}px, ${particle.y.toFixed(2)}px, 0) rotate(${particle.rotation.toFixed(1)}deg) scale(${(1 - progress * .72).toFixed(3)})`;
      });
      if (active) requestAnimationFrame(animateParticles);
      else layer.remove();
    };
    requestAnimationFrame(animateParticles);
  };

  const explode = () => {
    if (exploded) return;
    cancelAnimationFrame(springFrame);
    nameDot.style.removeProperty('transform');
    exploded = true;
    nameDot.classList.add('dot-explode');
    nameDot.disabled = true;
    nameDot.setAttribute('aria-hidden', 'true');
    homeTitle.classList.add('name-bursting');
    nameWord.style.setProperty('--splash-x', `${85 + Math.random() * 18}%`);
    nameWord.style.setProperty('--splash-y', `${38 + Math.random() * 26}%`);
    nameWord.style.setProperty('--splash-x-two', `${48 + Math.random() * 35}%`);
    nameWord.style.setProperty('--splash-y-two', `${28 + Math.random() * 46}%`);
    createBurst();
    revealHonors();
    window.setTimeout(() => { nameDot.hidden = true; }, 620);
  };

  const springDot = (targetScale, stretchX, stretchY, rotation) => {
    cancelAnimationFrame(springFrame);
    let scale = currentScale;
    let velocity = 0;
    let angle = currentAngle;
    let angleVelocity = 0;
    const tick = () => {
      velocity += (targetScale - scale) * .18;
      velocity *= .72;
      scale += velocity;
      angleVelocity += (rotation - angle) * .14;
      angleVelocity *= .68;
      angle += angleVelocity;
      const wobble = 1 + Math.sin(scale * 9) * .035;
      nameDot.style.transform = `scale(${(scale * stretchX * wobble).toFixed(3)}, ${(scale * stretchY / wobble).toFixed(3)}) rotate(${angle.toFixed(2)}deg)`;
      currentScale = scale;
      currentAngle = angle;
      if (Math.abs(targetScale - scale) < .006 && Math.abs(velocity) < .006 && Math.abs(rotation - angle) < .08) {
        currentScale = targetScale;
        currentAngle = 0;
        nameDot.style.transform = `scale(${targetScale * stretchX}, ${targetScale * stretchY}) rotate(0deg)`;
        return;
      }
      springFrame = requestAnimationFrame(tick);
    };
    springFrame = requestAnimationFrame(tick);
  };

  nameDot.addEventListener('click', () => {
    if (exploded) return;
    clickCount += 1;
    const stretchX = (0.72 + Math.random() * 0.68).toFixed(2);
    const stretchY = (0.78 + Math.random() * 0.58).toFixed(2);
    const rotation = (-13 + Math.random() * 26).toFixed(1);
    const growth = (1 + clickCount * .24).toFixed(2);
    nameDot.style.setProperty('--dot-growth', growth);
    nameDot.style.setProperty('--dot-stretch-x', stretchX);
    nameDot.style.setProperty('--dot-stretch-y', stretchY);
    nameDot.style.setProperty('--dot-rotation', `${rotation}deg`);
    nameDot.setAttribute('aria-label', clickCount === 1 ? 'One more click to reveal honors and awards' : 'Releasing honors and awards');
    springDot(Number(growth), Number(stretchX), Number(stretchY), Number(rotation));
    if (clickCount >= 2) window.setTimeout(explode, 360);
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
