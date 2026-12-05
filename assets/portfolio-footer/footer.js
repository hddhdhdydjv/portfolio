const footer = document.querySelector('.portfolio-footer');
const edge = footer.querySelector('.portfolio-footer__edge');
const context = edge.getContext('2d');
const main = document.querySelector('#main');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const mobile = matchMedia('(max-width: 809px)');
const tablet = matchMedia('(max-width: 1199px)');
const sequence = 'hddhdhdydjv';
const ink = '#1c1c1c';
const paper = '#efede6';

let sidebars = [];
let frame = 0;
let lastProgress = -1;
let edgeWidth = 0;
let edgeHeight = 0;
let scale = 1;

const clamp = value => Math.max(0, Math.min(1, value));
const mix = (a, b, weight) => a + (b - a) * weight;
function seed(x, y) {
  const value = Math.sin(x * 127.1 + y * 311.7 + 18.2) * 43758.5453;
  return value - Math.floor(value);
}

function drawEdge(progress) {
  if (!context || !edgeWidth || !edgeHeight) return;
  const cell = mobile.matches ? 8 : tablet.matches ? 10 : 12;
  const settledEdge = edgeHeight * (mobile.matches ? 123 / 212 : 0.55);
  context.setTransform(scale, 0, 0, scale, 0, 0);
  context.fillStyle = ink;
  context.fillRect(0, 0, edgeWidth, edgeHeight);
  context.font = `${cell - 1}px 'Geist Pixel', monospace`;
  context.textBaseline = 'top';

  for (let x = 0, col = 0; x < edgeWidth; x += cell, col++) {
    const rise = clamp((progress - seed(Math.floor(col / 3), 7) * 0.27) / 0.73);
    const eased = 1 - (1 - rise) ** 2;
    const ripple = 1.75 * Math.sin(col * 0.13) + 1.25 * Math.cos(col * 0.30);
    const broken = (seed(Math.floor(col / 3), 4) - 0.5) * 4.3;
    const boundary = Math.round(mix(edgeHeight / cell + 1, settledEdge / cell, eased) + ripple + broken) * cell;
    context.fillStyle = paper;
    context.fillRect(x, boundary, cell, Math.max(0, edgeHeight - boundary));

    for (let row = -10; row <= 12; row++) {
      const chance = seed(col, row + 20);
      const y = boundary + row * cell;
      if (y < 0 || y >= edgeHeight) continue;
      if (row < 0 && row >= -3 && chance < 0.32) {
        context.fillRect(x, y, cell, cell);
        continue;
      }
      if (row >= 0 && row <= 2 && chance < 0.24) {
        context.fillStyle = ink;
        context.fillRect(x, y, cell, cell);
        context.fillStyle = paper;
        continue;
      }
      if (chance >= 0.36 * Math.exp(-Math.abs(row) / 3.6)) continue;

      // Keep a stable set of marks. Their positions dissolve with the scroll.
      const drift = (1 - eased) * (seed(col, row + 45) - 0.5) * cell * 2;
      const offset = Math.round(eased * 3 * seed(col, row + 68));
      const index = (col + (row + 10) * 5 + offset) % sequence.length;
      context.fillStyle = row < 0 ? 'rgba(239,237,230,.68)' : 'rgba(28,28,28,.55)';
      context.fillText(sequence[index], x + 1 + drift, y + 1);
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

function update() {
  frame = 0;
  const top = footer.getBoundingClientRect().top;
  for (const { element, bottom } of sidebars) {
    const offset = Math.min(0, top - bottom - 24);
    element.style.setProperty('--footer-sidebar-offset', `${offset}px`);
  }
  const travel = Math.min(innerHeight * 0.55, edgeHeight * 1.4);
  const progress = reduceMotion.matches ? 1 : clamp((innerHeight - top) / travel);
  if (progress !== lastProgress) {
    drawEdge(progress);
    lastProgress = progress;
  }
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

addEventListener('scroll', schedule, { passive: true });
addEventListener('resize', refresh, { passive: true });
reduceMotion.addEventListener('change', schedule);
document.fonts.ready.then(refresh);
new ResizeObserver(refresh).observe(main);
new MutationObserver(refresh).observe(main, { childList: true });
refresh();
