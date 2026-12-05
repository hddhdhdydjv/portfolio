import { installCatEffects } from './cat-effects.js';

const footer = document.querySelector('.portfolio-footer');
const edge = footer.querySelector('.portfolio-footer__edge');
const context = edge.getContext('2d');
const main = document.querySelector('#main');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const mobile = matchMedia('(max-width: 809px)');
const tablet = matchMedia('(max-width: 1199px)');
const sequence = 'hddhdhdydjv';
const ink = '#1c1c1c';
const paper = getComputedStyle(footer).getPropertyValue('--paper').trim();

let sidebars = [];
let frame = 0;
let lastProgress = -1;
let edgeWidth = 0;
let edgeHeight = 0;
let scale = 1;
let lastPaint = -Infinity;
let hadPointerEffect = false;
let pointer = null;
const brush = { x: 0, y: 0, strength: 0 };
const pointerRadius = 144;
const waveDuration = 640;
let waves = [];

const clamp = value => Math.max(0, Math.min(1, value));
const mix = (a, b, weight) => a + (b - a) * weight;
function seed(x, y) {
  const value = Math.sin(x * 127.1 + y * 311.7 + 18.2) * 43758.5453;
  return value - Math.floor(value);
}

function waveAt(x, y, pulses) {
  let displacement = 0;
  for (const pulse of pulses) {
    const distance = Math.hypot(x - pulse.x, y - pulse.y);
    const band = (distance - pulse.front) / 25;
    if (Math.abs(band) < 2.8) {
      displacement += Math.cos(band * 1.7) * Math.exp(-band * band) * pulse.strength;
    }
  }
  return Math.max(-1, Math.min(1, displacement));
}

function drawEdge(progress, time) {
  if (!context || !edgeWidth || !edgeHeight) return;
  const cell = mobile.matches ? 8 : tablet.matches ? 10 : 12;
  const settledEdge = edgeHeight * (mobile.matches ? 123 / 212 : 0.55);
  context.setTransform(scale, 0, 0, scale, 0, 0);
  context.fillStyle = ink;
  context.fillRect(0, 0, edgeWidth, edgeHeight);
  context.font = `${cell - 1}px 'Geist Pixel', monospace`;
  context.textBaseline = 'top';
  const pulses = waves.map(wave => {
    const age = time - wave.time;
    return { x: wave.x, y: wave.y, front: age * 0.32, strength: (1 - clamp(age / waveDuration)) ** 2 };
  });

  for (let x = 0, col = 0; x < edgeWidth; x += cell, col++) {
    const rise = clamp((progress - seed(Math.floor(col / 3), 7) * 0.27) / 0.73);
    const eased = 1 - (1 - rise) ** 2;
    const ripple = 1.75 * Math.sin(col * 0.13) + 1.25 * Math.cos(col * 0.30);
    const broken = (seed(Math.floor(col / 3), 4) - 0.5) * 4.3;
    const resting = Math.round(mix(edgeHeight / cell + 1, settledEdge / cell, eased) + ripple + broken) * cell;
    const boundary = resting + Math.round(waveAt(x + cell / 2, resting, pulses) * cell * 0.55);
    const distanceX = Math.abs(x + cell / 2 - brush.x);
    context.fillStyle = paper;
    context.fillRect(x, boundary, cell, Math.max(0, edgeHeight - boundary));

    for (let row = -10; row <= 12; row++) {
      const y = boundary + row * cell;
      const distance = distanceX < pointerRadius && brush.strength
        ? Math.hypot(distanceX, y + cell / 2 - brush.y) : pointerRadius;
      const falloff = 1 - clamp(distance / pointerRadius);
      const influence = brush.strength * falloff ** 2;
      const phase = time / 190 + seed(col, row + 85) * Math.PI * 2;
      const shimmer = influence * Math.sin(phase) * 0.42 + waveAt(x + cell / 2, y + cell / 2, pulses);
      const chance = seed(col, row + 20) + shimmer * 0.28;
      if (y < 0 || y >= edgeHeight) continue;
      if (row < 0 && row >= -3 && chance < 0.32) {
        context.fillRect(x, y + Math.round(shimmer * 3), cell, cell);
        continue;
      }
      if (row >= 0 && row <= 2 && chance < 0.24) {
        context.fillStyle = ink;
        context.fillRect(x, y + Math.round(shimmer * 3), cell, cell);
        context.fillStyle = paper;
        continue;
      }
      if (chance >= 0.36 * Math.exp(-Math.abs(row) / 3.6)) continue;

      // Keep a stable set of marks. Their positions dissolve with the scroll.
      const drift = (1 - eased) * (seed(col, row + 45) - 0.5) * cell * 2;
      const offset = Math.round(eased * 3 * seed(col, row + 68));
      const morph = Math.round(influence * (1 + Math.sin(phase * 0.73)) * 3);
      const index = (col + (row + 10) * 5 + offset + morph) % sequence.length;
      context.fillStyle = row < 0 ? paper : ink;
      context.globalAlpha = (row < 0 ? 0.68 : 0.55) * clamp(1 + shimmer * 0.75);
      context.fillText(sequence[index], x + 1 + drift + Math.round(shimmer * 2), y + 1);
      context.globalAlpha = 1;
      context.fillStyle = paper;
    }
  }
}

function findSidebars() {
  const fixed = new Set();
  if (!mobile.matches) {
    for (const section of main.querySelectorAll('section')) {
      let ancestor = section.parentElement;
      while (ancestor && ancestor !== main) {
        if (getComputedStyle(ancestor).position === 'fixed') {
          if (ancestor.getBoundingClientRect().width) fixed.add(ancestor);
          break;
        }
        ancestor = ancestor.parentElement;
      }
    }
  }
  for (const { element } of sidebars) {
    delete element.dataset.footerSidebar;
    element.style.removeProperty('--footer-sidebar-offset');
  }
  sidebars = [...fixed].map(element => {
    element.dataset.footerSidebar = '';
    return { element, bottom: element.getBoundingClientRect().bottom };
  });
}

function update(time) {
  frame = 0;
  const top = footer.getBoundingClientRect().top;
  for (const { element, bottom } of sidebars) {
    const offset = Math.min(0, top - bottom - 24);
    element.style.setProperty('--footer-sidebar-offset', `${offset}px`);
  }
  const bounds = edge.getBoundingClientRect();
  const visible = bounds.bottom > 0 && bounds.top < innerHeight;
  const hover = !reduceMotion.matches && visible && pointer
    && pointer.x >= bounds.left && pointer.x < bounds.right
    && pointer.y >= bounds.top && pointer.y < bounds.bottom;

  if (hover) {
    const x = pointer.x - bounds.left, y = pointer.y - bounds.top;
    brush.x = brush.strength ? mix(brush.x, x, 0.34) : x;
    brush.y = brush.strength ? mix(brush.y, y, 0.34) : y;
  }
  brush.strength = reduceMotion.matches || !visible ? 0 : mix(brush.strength, hover ? 1 : 0, 0.16);
  if (brush.strength < 0.012) brush.strength = 0;

  const travel = Math.min(innerHeight * 0.55, edgeHeight * 1.4);
  const progress = reduceMotion.matches ? 1 : clamp((innerHeight - bounds.top) / travel);
  waves = visible && !reduceMotion.matches ? waves.filter(wave => time - wave.time < waveDuration) : [];
  const hasEffect = brush.strength > 0 || waves.length > 0;
  if (progress !== lastProgress || (hadPointerEffect && !hasEffect)
      || (hasEffect && time - lastPaint >= 32)) {
    drawEdge(progress, time);
    lastProgress = progress;
    lastPaint = time;
    hadPointerEffect = hasEffect;
  }
  if (hover || hasEffect) schedule();
}

function schedule() {
  if (!frame) frame = requestAnimationFrame(update);
}

function refresh() {
  edgeWidth = edge.clientWidth;
  edgeHeight = edge.clientHeight;
  scale = Math.min(devicePixelRatio || 1, 2);
  if (context && edgeWidth && edgeHeight) {
    edge.width = Math.round(edgeWidth * scale);
    edge.height = Math.round(edgeHeight * scale);
  }
  findSidebars();
  lastProgress = -1;
  schedule();
}

edge.addEventListener('pointermove', event => {
  if (event.pointerType === 'touch' || reduceMotion.matches) return;
  pointer = { x: event.clientX, y: event.clientY };
  const now = performance.now();
  const bounds = edge.getBoundingClientRect();
  const x = pointer.x - bounds.left, y = pointer.y - bounds.top;
  const previous = waves.at(-1);
  if (!previous || (now - previous.time > 100 && Math.hypot(x - previous.x, y - previous.y) > 24)) {
    waves.push({ x, y, time: now });
    if (waves.length > 4) waves.shift();
  }
  schedule();
});
function clearPointer() {
  pointer = null;
  schedule();
}
edge.addEventListener('pointerleave', clearPointer);
edge.addEventListener('pointercancel', clearPointer);
addEventListener('blur', clearPointer);
addEventListener('scroll', schedule, { passive: true });
addEventListener('resize', refresh, { passive: true });
reduceMotion.addEventListener('change', schedule);
document.fonts.ready.then(refresh);
new ResizeObserver(refresh).observe(main);
new MutationObserver(refresh).observe(main, { childList: true });
refresh();

installCatEffects(footer, main);
