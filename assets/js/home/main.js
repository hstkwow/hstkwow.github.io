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
const inkCanvas = homeTitle?.querySelector('.ink-canvas');
if (nameDot && honors && homeTitle && nameWord && inkCanvas) {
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

  const runInkBurst = () => {
    const context = inkCanvas.getContext('2d');
    if (!context) return;
    const titleRect = homeTitle.getBoundingClientRect();
    const dotRect = nameDot.getBoundingClientRect();
    const originX = dotRect.left - titleRect.left + dotRect.width / 2;
    const originY = dotRect.top - titleRect.top + dotRect.height / 2;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.max(1, Math.ceil(titleRect.width));
    const height = Math.max(1, Math.ceil(titleRect.height));
    inkCanvas.width = Math.ceil(width * dpr);
    inkCanvas.height = Math.ceil(height * dpr);
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
    inkCanvas.hidden = false;
    inkCanvas.style.opacity = '1';

    const accent = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim();
    const parseColor = value => {
      const match = value.match(/^#([\da-f]{6})$/i);
      return match ? [parseInt(match[1].slice(0, 2), 16), parseInt(match[1].slice(2, 4), 16), parseInt(match[1].slice(4, 6), 16)] : [239, 124, 94];
    };
    const accentRgb = parseColor(accent);
    const goldRgb = [245, 199, 122];
    const shape = () => Array.from({ length: 16 }, () => .8 + Math.random() * .4);
    const drops = [];
    for (let index = 0; index < 20; index += 1) {
      const angle = (Math.PI * 2 * index / 20) + (Math.random() - .5) * .32;
      const speed = 48 + Math.random() * 110;
      drops.push({
        x: originX,
        y: originY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - (16 + Math.random() * 34),
        gravity: 84 + Math.random() * 58,
        drag: .94 + Math.random() * .035,
        radius: 1.4 + Math.random() * 3.8,
        growth: 2 + Math.random() * 6,
        rotation: Math.random() * Math.PI,
        spin: (-1.5 + Math.random() * 3),
        age: 0,
        life: 680 + Math.random() * 720,
        color: index % 4 === 0 ? goldRgb : accentRgb,
        shape: shape(),
      });
    }

    const drawBlob = (x, y, radius, color, alpha, jitter, rotation = 0) => {
      context.save();
      context.translate(x, y);
      context.rotate(rotation);
      context.beginPath();
      jitter.forEach((factor, index) => {
        const angle = (Math.PI * 2 * index) / jitter.length;
        const wobble = factor * radius * (1 + Math.sin(index * 2.7 + radius * .08) * .08);
        const pointX = Math.cos(angle) * wobble;
        const pointY = Math.sin(angle) * wobble;
        if (index === 0) context.moveTo(pointX, pointY);
        else context.lineTo(pointX, pointY);
      });
      context.closePath();
      context.fillStyle = `rgba(${color.join(',')}, ${alpha})`;
      context.fill();
      context.restore();
    };

    let last = performance.now();
    let elapsed = 0;
    const animateInk = now => {
      const frameTime = Number.isFinite(now) ? now : performance.now();
      const delta = Math.max(0, Math.min(34, frameTime - last)) / 1000;
      last = frameTime;
      elapsed += delta * 1000;
      context.clearRect(0, 0, width, height);
      const spread = Math.min(1, elapsed / 920);
      const stainRadius = 5 + Math.sqrt(spread) * 46;
      const halo = context.createRadialGradient(originX, originY, 0, originX, originY, stainRadius * 1.8);
      halo.addColorStop(0, `rgba(${accentRgb.join(',')}, ${.2 * (1 - spread * .35)})`);
      halo.addColorStop(.55, `rgba(${accentRgb.join(',')}, ${.08 * (1 - spread)})`);
      halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
      context.fillStyle = halo;
      context.beginPath();
      context.arc(originX, originY, stainRadius * 1.8, 0, Math.PI * 2);
      context.fill();
      drawBlob(originX, originY, stainRadius, accentRgb, .18 * (1 - spread * .68), shape(), elapsed * .001);
      let active = false;
      drops.forEach(drop => {
        drop.age += delta * 1000;
        const progress = drop.age / drop.life;
        if (progress >= 1) return;
        active = true;
        drop.vx *= drop.drag ** (delta * 60);
        drop.vy = drop.vy * (drop.drag ** (delta * 60)) + drop.gravity * delta;
        drop.x += drop.vx * delta;
        drop.y += drop.vy * delta;
        drop.rotation += drop.spin * delta;
        const fade = progress < .08 ? progress / .08 : 1 - ((progress - .08) / .92);
        drawBlob(drop.x, drop.y, drop.radius + drop.growth * progress, drop.color, Math.max(0, fade) * .72, drop.shape, drop.rotation);
      });
      if (active || elapsed < 980) requestAnimationFrame(animateInk);
      else {
        context.clearRect(0, 0, width, height);
        inkCanvas.hidden = true;
        inkCanvas.style.opacity = '0';
      }
    };
    requestAnimationFrame(animateInk);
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
    runInkBurst();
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
