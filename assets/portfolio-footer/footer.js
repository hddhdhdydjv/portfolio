const footer = document.querySelector('.portfolio-footer');
const main = document.querySelector('#main');
const edge = footer.querySelector('.portfolio-footer__edge');
const cat = footer.querySelector('.portfolio-footer__cat');
const catCanvas = cat.querySelector('canvas');
const catImage = cat.querySelector('img');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const mobile = matchMedia('(max-width: 809px)');
const alphabet = 'INTRODUCE YOURSELF · DESIGN DIGITAL THINGS · CONTACT · ALEJANDRO ARAB · ';
const glyphs = '.:+=*#%@';
let sidebars = [];
let samples = [];
let scheduled = false;
let lastEdge = -1;
let lastCat = -1;

const clamp = (value) => Math.max(0, Math.min(1, value));
const noise = (x, y) => ((Math.imul(x + 3, 73856093) ^ Math.imul(y + 17, 19349663)) >>> 0) / 4294967296;

function fit(canvas) {
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  const ratio = Math.min(devicePixelRatio || 1, 2);
  const rasterWidth = Math.round(width * ratio);
  const rasterHeight = Math.round(height * ratio);
  if (canvas.width !== rasterWidth) canvas.width = rasterWidth;
  if (canvas.height !== rasterHeight) canvas.height = rasterHeight;
  const ctx = canvas.getContext('2d');
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.clearRect(0, 0, width, height);
  return { ctx, width, height };
}

function drawEdge(progress) {
  const { ctx, width, height } = fit(edge);
  const stepX = mobile.matches ? 8 : 11;
  const stepY = mobile.matches ? 12 : 15;
  ctx.font = (mobile.matches ? '10' : '12') + 'px monospace';
  ctx.textBaseline = 'middle';
  for (let x = 0, col = 0; x < width; x += stepX, col++) {
    const ripple = reduceMotion.matches ? 0 : noise(col, 11) * stepY * 3;
    const boundary = Math.round((height * (0.78 - progress * 0.56) + ripple) / stepY);
    for (let y = 0, row = 0; y < height; y += stepY, row++) {
      const dark = row < boundary;
      ctx.fillStyle = dark ? '#1c1c1c' : '#efede5';
      ctx.fillRect(x, y, stepX, stepY);
      const near = Math.abs(row - boundary) < 4;
      const activity = noise(col + Math.floor(progress * 31), row);
      ctx.fillStyle = dark
        ? (near ? 'rgba(255,255,255,.60)' : 'rgba(255,255,255,.14)')
        : (near ? 'rgba(48,46,41,.39)' : 'rgba(48,46,41,.09)');
      if (activity > 0.18) {
        const index = col + row * 11 + (near && !reduceMotion.matches ? Math.floor(progress * 13) : 0);
        ctx.fillText(alphabet[index % alphabet.length], x + 1, y + stepY / 2);
      }
    }
  }
}

function readCat() {
  const source = document.createElement('canvas');
  const sourceWidth = catImage.naturalWidth;
  const sourceHeight = catImage.naturalHeight;
  if (!sourceWidth || !sourceHeight) return;
  source.width = sourceWidth;
  source.height = sourceHeight;
  const ctx = source.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(catImage, 0, 0);
  const pixels = ctx.getImageData(0, 0, sourceWidth, sourceHeight).data;
  let left = sourceWidth, right = 0, top = sourceHeight, bottom = 0;
  for (let y = 0; y < sourceHeight; y++) {
    for (let x = 0; x < sourceWidth; x++) {
      if (pixels[(y * sourceWidth + x) * 4 + 3] > 90) {
        left = Math.min(left, x);
        right = Math.max(right, x);
        top = Math.min(top, y);
        bottom = Math.max(bottom, y);
      }
    }
  }
  if (right <= left || bottom <= top) return;
  const cols = mobile.matches ? 33 : 57;
  const rows = mobile.matches ? 25 : 43;
  const scale = Math.min(cols / (right - left), rows * 1.52 / (bottom - top));
  const sampleWidth = (right - left) * scale;
  const sampleHeight = (bottom - top) * scale / 1.52;
  const grid = document.createElement('canvas');
  grid.width = cols;
  grid.height = rows;
  const gridCtx = grid.getContext('2d', { willReadFrequently: true });
  gridCtx.drawImage(catImage, left, top, right - left + 1, bottom - top + 1,
    (cols - sampleWidth) / 2, (rows - sampleHeight) / 2, sampleWidth, sampleHeight);
  const data = gridCtx.getImageData(0, 0, cols, rows).data;
  samples = [];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const i = (y * cols + x) * 4;
      if (data[i + 3] < 72) continue;
      const luminance = (data[i] * 0.21 + data[i + 1] * 0.72 + data[i + 2] * 0.07) / 255;
      samples.push({ x, y, cols, rows, luminance });
    }
  }
  cat.dataset.asciiReady = '';
  lastCat = -1;
  requestUpdate();
}

function drawCat(progress) {
  const { ctx, width, height } = fit(catCanvas);
  if (!samples.length) return;
  const { cols, rows } = samples[0];
  const cellWidth = width / cols;
  const cellHeight = height / rows;
  ctx.font = Math.ceil(cellHeight * 1.02) + 'px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const { x, y, luminance } of samples) {
    const seed = noise(x, y);
    const state = clamp((progress - seed * 0.65) * 3);
    if (state === 0) continue;
    const strength = clamp((0.54 - luminance) / 0.50);
    const settled = Math.min(glyphs.length - 1, Math.floor(strength * (glyphs.length - 1)));
    const alternate = Math.floor(noise(x + Math.floor(progress * 19), y) * glyphs.length);
    ctx.fillStyle = `rgba(24,23,22,${state * (0.28 + strength * 0.72)})`;
    ctx.fillText(glyphs[state < 0.92 ? alternate : settled], (x + 0.5) * cellWidth, (y + 0.5) * cellHeight);
  }
}

function findSidebars() {
  for (const { element } of sidebars) {
    delete element.dataset.footerReleased;
    delete element.dataset.footerSidebar;
  }
  sidebars = [];
  if (mobile.matches) return;
  const wrappers = new Set();
  for (const section of main.querySelectorAll('section')) {
    let element = section.parentElement;
    while (element && element !== main) {
      if (getComputedStyle(element).position === 'fixed') {
        if (element.getBoundingClientRect().width) wrappers.add(element);
        break;
      }
      element = element.parentElement;
    }
  }
  for (const element of wrappers) {
    let container = element.parentElement;
    while (container !== main && getComputedStyle(container).position === 'static') container = container.parentElement;
    element.dataset.footerSidebar = '';
    sidebars.push({ element, container, fixedTop: element.getBoundingClientRect().top });
  }
}

function update() {
  scheduled = false;
  const footerTop = footer.getBoundingClientRect().top;
  const gap = 24;
  for (const { element, container, fixedTop } of sidebars) {
    const end = footerTop - gap - element.getBoundingClientRect().height;
    if (end < fixedTop) {
      element.style.setProperty('--footer-sidebar-end', (end - container.getBoundingClientRect().top) + 'px');
      element.dataset.footerReleased = '';
    } else {
      delete element.dataset.footerReleased;
    }
  }
  const viewport = innerHeight;
  const edgeProgress = reduceMotion.matches ? 1 : clamp((viewport - footerTop) / (viewport * 0.7));
  const catBounds = cat.getBoundingClientRect();
  const catProgress = reduceMotion.matches ? 1 : clamp((viewport - catBounds.top) / (catBounds.height * 0.8 || 1));
  if (Math.abs(edgeProgress - lastEdge) >= 0.008 || (edgeProgress === 1 && lastEdge !== 1)) {
    drawEdge(edgeProgress);
    lastEdge = edgeProgress;
  }
  if (samples.length && (Math.abs(catProgress - lastCat) >= 0.008 || (catProgress === 1 && lastCat !== 1))) {
    drawCat(catProgress);
    lastCat = catProgress;
  }
}

function requestUpdate() {
  if (scheduled) return;
  scheduled = true;
  requestAnimationFrame(update);
}

function refresh() {
  findSidebars();
  lastEdge = -1;
  readCat();
  requestUpdate();
}

addEventListener('scroll', requestUpdate, { passive: true });
addEventListener('resize', refresh, { passive: true });
reduceMotion.addEventListener('change', requestUpdate);
catImage.addEventListener('load', readCat);
new MutationObserver(refresh).observe(main, { childList: true });
new ResizeObserver(requestUpdate).observe(main);
refresh();
