import { installCatEffects } from './cat-effects.js';

const footer = document.querySelector('.portfolio-footer');
const stage = footer.closest('.portfolio-footer-stage');
const edge = footer.querySelector('.portfolio-footer__edge');
const context = edge.getContext('2d');
const trail = document.createElement('canvas');
trail.className = 'portfolio-footer__trail';
trail.setAttribute('aria-hidden', 'true');
edge.after(trail);
const trailContext = trail.getContext('2d');
const trailCell = 18;
const trailDuration = 680;
const marks = new Map();
let lastMark = -Infinity;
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
let settledEdge = 0;
let curtainLine = 0;
let upperCurtainLine = 0;
let scale = 1;
let lastPaint = -Infinity;
let idleTimer = 0;
let lastIdleStep = -1;
const idleInterval = 240;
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

// Same 4 × 4 ordered dither and square dot sizes as the black cat artwork.
const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const ditherPatterns = new WeakMap();

function ditherCell(target, x, y, size, onDark, coverage) {
  const level = Math.min(16, Math.max(0, Math.round(coverage)));
  if (!level) return;
  let patterns = ditherPatterns.get(target);
  if (!patterns) {
    patterns = [];
    ditherPatterns.set(target, patterns);
  }
  if (!patterns[level]) {
    const tile = document.createElement('canvas');
    tile.width = tile.height = 16;
    const dots = tile.getContext('2d');
    dots.fillStyle = ink;
    bayer.forEach((threshold, index) => {
      if (threshold < level) {
        dots.fillRect((index % 4) * 4, Math.floor(index / 4) * 4,
          threshold < 11 ? 3 : 2, threshold < 9 ? 3 : 2);
      }
    });
    patterns[level] = target.createPattern(tile, 'repeat');
  }
  target.save();
  // On the dark side the micro-pixels are openings, so the artwork can show through.
  if (onDark) target.globalCompositeOperation = 'destination-out';
  target.fillStyle = patterns[level];
  target.fillRect(x, y, size, size);
  target.restore();
}

function upperEdge(progress, cell) {
  return document.documentElement.hasAttribute('data-home-loop')
    ? mix(settledEdge, -cell * 14, progress) : settledEdge;
}

function lowerEdge(progress, cell) {
  if (document.documentElement.hasAttribute('data-home-loop')) {
    return mix(edgeHeight * 0.97, edgeHeight * 0.71, progress);
  }
  return mix(settledEdge, edgeHeight + cell * 16, progress);
}

function drawEdge(progress, time, idleStep, target = context) {
  const context = target;
  if (!context || !edgeWidth || !edgeHeight) return;
  const cell = mobile.matches ? 8 : tablet.matches ? 10 : 12;

  context.setTransform(scale, 0, 0, scale, 0, 0);
  context.clearRect(0, 0, edgeWidth, edgeHeight);
  context.font = `${cell - 1}px 'Geist Pixel', monospace`;
  context.textBaseline = 'middle';
  context.textAlign = 'center';
  const pulses = waves.map(wave => {
    const age = time - wave.time;
    return { x: wave.x, y: wave.y, front: age * 0.32, strength: (1 - clamp(age / waveDuration)) ** 2 };
  });

  for (let x = 0, col = 0; x < edgeWidth; x += cell, col++) {
    const rise = clamp((progress - seed(Math.floor(col / 3), 7) * 0.055) / 0.945);
    const eased = 1 - (1 - rise) ** 2;
    const ripple = 1.75 * Math.sin(col * 0.13 - (1 - progress) * 2.8)
      + 1.25 * Math.cos(col * 0.30 + (1 - progress) * 1.6);
    const broken = (seed(Math.floor(col / 3), 4) - 0.5) * 4.3;
    const noise = ripple + broken;
    const upperRow = Math.round(upperEdge(progress, cell) / cell + noise);
    const lowerRow = Math.round(lowerEdge(rise, cell) / cell + noise);
    const centerX = x + cell / 2;
    const distanceX = Math.abs(centerX - brush.x);
    context.fillStyle = ink;
    context.fillRect(x, 0, cell, Math.max(0, upperRow * cell));
    const lowerY = lowerRow * cell;
    context.fillRect(x, lowerY, cell, Math.max(0, edgeHeight - lowerY));

    // The fixed lip blends into the page, while the inverted edge travels down.
    if (lowerRow - upperRow < 7) continue;
    const paintBoundary = (edgeRow, darkBelow) => {
      for (let row = -10; row <= 12; row++) {
        const y = (edgeRow + row) * cell;
        if (y < 0 || y >= edgeHeight) continue;

        // The wave changes cell states. Their coordinates never come from the pointer.
        const centerY = y + cell / 2;
        const distance = distanceX < pointerRadius && brush.strength
          ? Math.hypot(distanceX, centerY - brush.y) : pointerRadius;
        const influence = brush.strength * (1 - clamp(distance / pointerRadius)) ** 2;
        const wave = waveAt(centerX, centerY, pulses);
        const glow = influence * (0.5 + 0.5 * Math.sin(distance / 23 - time / 220));
        const chance = seed(col, row + 20);
        const onDark = darkBelow ? row >= 0 : row < 0;
        const mark = onDark ? paper : ink;

        const pixelThreshold = onDark ? 0.32 : 0.24;
        const nearThreshold = Math.abs(chance - pixelThreshold) < 0.065;
        let flicker = 0;
        if (idleStep >= 0 && nearThreshold && row >= -3 && row <= 2) {
          const phase = (idleStep + Math.floor(seed(col, row + 119) * 48)) % 48;
          if (phase < 4) flicker = 0.07;
          else if (phase >= 24 && phase < 28) flicker = -0.07;
        }
        const block = row >= -3 && row <= 2 && chance < pixelThreshold + wave * 0.21 + flicker;
        if (block) {
          ditherCell(context, x, y, cell, onDark, 13 + 6 * glow + 3 * wave);
          continue;
        }
        if (Math.abs(row + 0.5) <= 2.5 || (glow > 0.16 && Math.abs(row) < 6)) {
          const coverage = Math.max(0, 6 - Math.abs(row + 0.5) * 2.1) + glow * 7 + wave * 3;
          ditherCell(context, x, y, cell, onDark, coverage);
        }

        const density = 0.36 * Math.exp(-Math.abs(row) / 3.6);
        const opacity = clamp((density + glow * 0.18 + wave * 0.14 - chance) / 0.065);
        if (!opacity) continue;

        const offset = Math.round(eased * 3 * seed(col, row + 68));
        const morph = Math.round((glow + Math.max(0, wave)) * 3);
        const index = (col + (row + 10) * 5 + offset + morph) % sequence.length;
        context.save();
        context.beginPath();
        context.rect(x, y, cell, cell);
        context.clip();
        context.fillStyle = mark;
        context.globalAlpha = (onDark ? 0.68 : 0.55) * opacity;
        context.fillText(sequence[index], centerX, centerY);
        context.restore();
      }
    };
    paintBoundary(upperRow, false);
    if (lowerRow * cell < edgeHeight + cell * 10) paintBoundary(lowerRow, true);
  }
}

export function paintLoopBuffer(buffer) {
  if (!edgeWidth || !edgeHeight) return;
  buffer.width = Math.round(edgeWidth * scale);
  buffer.height = Math.round(edgeHeight * scale);
  drawEdge(1, 0, -1, buffer.getContext('2d'));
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
  clearTimeout(idleTimer);
  const stageBounds = stage.getBoundingClientRect();
  const top = stageBounds.top;
  const leadingOffset = document.documentElement.hasAttribute('data-home-loop')
    ? Math.max(0, main.getBoundingClientRect().top) : 0;
  const looping = document.documentElement.hasAttribute('data-home-loop');
  const pinOffset = reduceMotion.matches || looping ? 0 : Math.min(0, innerHeight - edgeHeight - top);
  footer.style.setProperty('--footer-pin-offset', `${pinOffset}px`);
  for (const { element, bottom } of sidebars) {
    const offset = leadingOffset + Math.min(0, top - bottom - 24);
    element.style.setProperty('--footer-sidebar-offset', `${offset}px`);
  }
  const bounds = edge.getBoundingClientRect();
  const visible = stageBounds.bottom > 0 && top < innerHeight;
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

  const travel = Math.max(1, stageBounds.height - (looping ? edgeHeight : 1));
  const progress = reduceMotion.matches ? 1 : clamp((looping ? -top : innerHeight - top) / travel);
  const cell = mobile.matches ? 8 : tablet.matches ? 10 : 12;
  curtainLine = lowerEdge(progress, cell);
  upperCurtainLine = upperEdge(progress, cell);
  const linksBottom = footer.querySelector('.portfolio-footer__links').getBoundingClientRect().bottom;
  footer.toggleAttribute('data-links-covered', !looping && !reduceMotion.matches && bounds.top + curtainLine - 36 < linksBottom);
  waves = visible && !reduceMotion.matches ? waves.filter(wave => time - wave.time < waveDuration) : [];
  const hasEffect = brush.strength > 0 || waves.length > 0;
  const idleActive = visible && !document.hidden && !reduceMotion.matches;
  const idleStep = idleActive ? Math.floor(time / idleInterval) : -1;
  if (progress !== lastProgress || idleStep !== lastIdleStep || (hadPointerEffect && !hasEffect)
      || (hasEffect && time - lastPaint >= 32)) {
    drawEdge(progress, time, idleStep);
    lastProgress = progress;
    lastIdleStep = idleStep;
    lastPaint = time;
    hadPointerEffect = hasEffect;
  }
  const trailActive = marks.size > 0 && paintTrail(time);
  if (hover || hasEffect || trailActive) schedule();
  else if (idleActive) idleTimer = setTimeout(schedule, idleInterval - time % idleInterval);
}

function schedule() {
  if (!frame) frame = requestAnimationFrame(update);
}

function refresh() {
  edgeWidth = edge.clientWidth;
  edgeHeight = edge.clientHeight;
  const style = getComputedStyle(footer);
  settledEdge = parseFloat(style.getPropertyValue('--before-edge'))
    + parseFloat(style.getPropertyValue('--edge-height')) * (mobile.matches ? 123 / 212 : 0.55);
  scale = Math.min(devicePixelRatio || 1, 2);
  if (context && edgeWidth && edgeHeight) {
    edge.width = Math.round(edgeWidth * scale);
    edge.height = Math.round(edgeHeight * scale);
  }
  trail.width = Math.round(trail.clientWidth * scale);
  trail.height = Math.round(trail.clientHeight * scale);
  marks.clear();
  lastMark = -Infinity;
  findSidebars();
  lastProgress = -1;
  schedule();
}

function paintTrail(time) {
  trailContext.setTransform(scale, 0, 0, scale, 0, 0);
  trailContext.clearRect(0, 0, trail.width / scale, trail.height / scale);
  trailContext.fillStyle = ink;
  trailContext.font = "12px 'Geist Pixel', monospace";
  trailContext.textAlign = 'center';
  trailContext.textBaseline = 'middle';
  for (const [key, mark] of marks) {
    const age = (time - mark.time) / trailDuration;
    if (age >= 1 || reduceMotion.matches) {
      marks.delete(key);
      continue;
    }
    trailContext.globalAlpha = 0.4 * (1 - age) ** 1.6;
    trailContext.fillText(mark.glyph, mark.x, mark.y);
  }
  return marks.size > 0;
}

footer.addEventListener('pointermove', event => {
  if (!trailContext || reduceMotion.matches || event.pointerType === 'touch') return;
  const bounds = trail.getBoundingClientRect();
  const x = event.clientX - bounds.left, y = event.clientY - bounds.top;
  if (x < 0 || x >= bounds.width || y < 0 || y >= bounds.height) return;
  const time = performance.now();
  if (time - lastMark < 28) return;
  const col = Math.floor(x / trailCell), row = Math.floor(y / trailCell);
  const key = col + ':' + row;
  if (marks.has(key)) return;
  const glyph = sequence[(col + row * 5) % sequence.length];
  marks.set(key, { x: (col + 0.5) * trailCell, y: (row + 0.5) * trailCell, glyph, time });
  lastMark = time;
  schedule();
}, { passive: true });

footer.addEventListener('pointermove', event => {
  if (event.pointerType === 'touch' || reduceMotion.matches) return;
  const bounds = edge.getBoundingClientRect();
  const x = event.clientX - bounds.left, y = event.clientY - bounds.top;
  if (Math.min(Math.abs(y - upperCurtainLine), Math.abs(y - curtainLine)) > 130) {
    if (pointer) clearPointer();
    return;
  }
  pointer = { x: event.clientX, y: event.clientY };
  const now = performance.now();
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
footer.addEventListener('pointerleave', clearPointer);
footer.addEventListener('pointercancel', clearPointer);
footer.addEventListener('focusin', () => {
  if (footer.hasAttribute('data-links-covered')) stage.scrollIntoView({ block: 'end' });
});
addEventListener('blur', clearPointer);
addEventListener('scroll', schedule, { passive: true });
addEventListener('resize', refresh, { passive: true });
reduceMotion.addEventListener('change', schedule);
document.addEventListener('visibilitychange', schedule);
document.fonts.ready.then(refresh);
const resize = new ResizeObserver(refresh);
resize.observe(main);
resize.observe(footer);
new MutationObserver(refresh).observe(main, { childList: true });
if (context) stage.dataset.revealReady = '';
refresh();

installCatEffects(footer, main);
