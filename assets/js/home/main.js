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
    const wordRect = nameWord.getBoundingClientRect();
    const wordX = wordRect.left - titleRect.left;
    const wordY = wordRect.top - titleRect.top;
    const wordStyle = getComputedStyle(nameWord);
    const font = wordStyle.font || `${wordStyle.fontWeight} ${wordStyle.fontSize} ${wordStyle.fontFamily}`;

    // The ink front is computed on a small paper-like grid. Every cell has a
    // slightly different cost, so the front branches and slows down naturally.
    const cellSize = Math.max(4, Math.round(Math.min(width, height) / 20));
    const cols = Math.ceil(width / cellSize);
    const rows = Math.ceil(height / cellSize);
    const total = cols * rows;
    const costs = new Float32Array(total);
    const distances = new Float32Array(total);
    distances.fill(Number.POSITIVE_INFINITY);
    const textMask = document.createElement('canvas');
    textMask.width = inkCanvas.width;
    textMask.height = inkCanvas.height;
    const maskContext = textMask.getContext('2d');
    maskContext.setTransform(dpr, 0, 0, dpr, 0, 0);
    maskContext.fillStyle = '#fff';
    maskContext.font = font;
    maskContext.textBaseline = 'top';
    maskContext.fillText(nameWord.textContent.trim(), wordX, wordY - Math.max(0, parseFloat(wordStyle.fontSize) * .04));

    const textPixels = maskContext.getImageData(0, 0, inkCanvas.width, inkCanvas.height).data;
    const textCells = [];
    for (let y = 0; y < rows; y += 1) {
      for (let x = 0; x < cols; x += 1) {
        const index = y * cols + x;
        costs[index] = .76 + Math.random() * .55;
        const px = Math.min(inkCanvas.width - 1, Math.floor((x * cellSize + cellSize * .5) * dpr));
        const py = Math.min(inkCanvas.height - 1, Math.floor((y * cellSize + cellSize * .5) * dpr));
        const alpha = textPixels[(py * inkCanvas.width + px) * 4 + 3];
        if (alpha > 20) textCells.push(index);
      }
    }

    const startX = Math.max(0, Math.min(cols - 1, Math.floor(originX / cellSize)));
    const startY = Math.max(0, Math.min(rows - 1, Math.floor(originY / cellSize)));
    const start = startY * cols + startX;
    const heap = [];
    const push = node => {
      heap.push(node);
      let index = heap.length - 1;
      while (index > 0) {
        const parent = (index - 1) >> 1;
        if (heap[parent].distance <= heap[index].distance) break;
        [heap[parent], heap[index]] = [heap[index], heap[parent]];
        index = parent;
      }
    };
    const pop = () => {
      const first = heap[0];
      const last = heap.pop();
      if (heap.length && last) {
        heap[0] = last;
        let index = 0;
        while (true) {
          const left = index * 2 + 1;
          const right = left + 1;
          let smallest = index;
          if (left < heap.length && heap[left].distance < heap[smallest].distance) smallest = left;
          if (right < heap.length && heap[right].distance < heap[smallest].distance) smallest = right;
          if (smallest === index) break;
          [heap[index], heap[smallest]] = [heap[smallest], heap[index]];
          index = smallest;
        }
      }
      return first;
    };
    distances[start] = 0;
    push({ index: start, distance: 0 });
    while (heap.length) {
      const current = pop();
      if (!current || current.distance !== distances[current.index]) continue;
      const x = current.index % cols;
      const y = Math.floor(current.index / cols);
      const neighbors = [[x - 1, y, .9], [x + 1, y, .9], [x, y - 1, 1.14], [x, y + 1, 1.14]];
      neighbors.forEach(([nextX, nextY, directionCost]) => {
        if (nextX < 0 || nextX >= cols || nextY < 0 || nextY >= rows) return;
        const next = nextY * cols + nextX;
        const distance = current.distance + costs[next] * directionCost;
        if (distance < distances[next]) {
          distances[next] = distance;
          push({ index: next, distance });
        }
      });
    }
    const maxDistance = Math.max(...textCells.map(index => distances[index]).filter(Number.isFinite), 1);
    const paint = document.createElement('canvas');
    paint.width = inkCanvas.width;
    paint.height = inkCanvas.height;
    const paintContext = paint.getContext('2d');
    paintContext.setTransform(dpr, 0, 0, dpr, 0, 0);
    const drawCell = (x, y, radius, color, alpha) => {
      const wobble = .82 + Math.random() * .34;
      paintContext.beginPath();
      paintContext.ellipse(x * cellSize + cellSize * .5, y * cellSize + cellSize * .5, radius * wobble, radius * (1.02 - wobble * .12), Math.random() * Math.PI, 0, Math.PI * 2);
      paintContext.fillStyle = `rgba(${color.join(',')}, ${alpha})`;
      paintContext.fill();
    };

    const startedAt = performance.now();
    const soakDuration = 1700;
    const animateInk = now => {
      const elapsed = Math.max(0, (Number.isFinite(now) ? now : performance.now()) - startedAt);
      const normalized = Math.min(1, elapsed / soakDuration);
      const front = Math.sqrt(normalized) * maxDistance;
      context.clearRect(0, 0, width, height);

      const haloRadius = cellSize * (2.1 + front * .45);
      const halo = context.createRadialGradient(originX, originY, 0, originX, originY, haloRadius);
      halo.addColorStop(0, `rgba(${accentRgb.join(',')}, ${.12 * (1 - normalized * .45)})`);
      halo.addColorStop(.5, `rgba(${accentRgb.join(',')}, ${.035 * (1 - normalized * .25)})`);
      halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
      context.fillStyle = halo;
      context.beginPath();
      context.arc(originX, originY, haloRadius, 0, Math.PI * 2);
      context.fill();

      paintContext.clearRect(0, 0, width, height);
      const textAlpha = normalized < .42 ? 0 : Math.min(.92, ((normalized - .42) / .58) ** 1.25);
      if (textAlpha > 0) {
        paintContext.fillStyle = `rgb(${accentRgb.join(',')})`;
        paintContext.globalAlpha = textAlpha;
        paintContext.font = font;
        paintContext.textBaseline = 'top';
        paintContext.fillText(nameWord.textContent.trim(), wordX, wordY - Math.max(0, parseFloat(wordStyle.fontSize) * .04));
        paintContext.globalAlpha = 1;
      }
      textCells.forEach(index => {
        const distance = distances[index];
        if (!Number.isFinite(distance) || distance > front + 2.2) return;
        const x = index % cols;
        const y = Math.floor(index / cols);
        const edge = distance > front;
        const wetness = edge ? Math.max(.16, 1 - (distance - front) / 2.2) : .9 + Math.random() * .1;
        const color = Math.random() < .13 ? goldRgb : accentRgb;
        drawCell(x, y, cellSize * (edge ? .86 : 1.08), color, wetness);
      });
      paintContext.save();
      paintContext.setTransform(1, 0, 0, 1, 0, 0);
      paintContext.globalCompositeOperation = 'destination-in';
      paintContext.drawImage(textMask, 0, 0);
      paintContext.restore();
      // The offscreen layer is DPR-sized. Give drawImage the CSS-space
      // destination size so Retina displays do not scale it twice.
      context.drawImage(paint, 0, 0, width, height);

      if (normalized < 1) requestAnimationFrame(animateInk);
      else {
        homeTitle.classList.add('name-ink-settled');
        inkCanvas.style.opacity = '0';
        window.setTimeout(() => { inkCanvas.hidden = true; }, 220);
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
