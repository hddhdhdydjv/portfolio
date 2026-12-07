const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const canHover = matchMedia('(any-hover: hover)');
const characters = 'hddhdhdydjv';
const alphabet = Array.from(characters);
const font = "'Geist Pixel', monospace";
const clamp = value => Math.min(1, Math.max(0, value));

function sample(image, columns, rows) {
  const grid = document.createElement('canvas');
  grid.width = columns;
  grid.height = rows;
  const ctx = grid.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(image, 0, 0, columns, rows);
  const bytes = ctx.getImageData(0, 0, columns, rows).data;
  const cells = [];
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < columns; col++) {
      const i = 4 * (row * columns + col);
      if (bytes[i + 3] < 25) continue;
      const noise = ((Math.imul(col + 23, 1640531513) ^ Math.imul(row + 11, 1597334677)) >>> 0) / 4294967296;
      cells.push({ col, row, color: `rgb(${bytes[i]}, ${bytes[i + 1]}, ${bytes[i + 2]})`, alpha: bytes[i + 3] / 255, noise });
    }
  }
  return cells;
}

function surface(canvas, width, height) {
  const scale = Math.min(devicePixelRatio || 1, 2);
  const rasterWidth = Math.max(1, Math.round(width * scale));
  const rasterHeight = Math.max(1, Math.round(height * scale));
  if (canvas.width !== rasterWidth) canvas.width = rasterWidth;
  if (canvas.height !== rasterHeight) canvas.height = rasterHeight;
  const ctx = canvas.getContext('2d');
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.clearRect(0, 0, width, height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  return ctx;
}

function makeCanvas(className) {
  const canvas = document.createElement('canvas');
  canvas.className = className;
  canvas.setAttribute('aria-hidden', 'true');
  return canvas;
}

function animateBlackCat(art) {
  if (!art || reduceMotion.matches || !('IntersectionObserver' in window)) return;
  const canvas = makeCanvas('portfolio-footer__cat portfolio-footer__cat-reveal');
  const columns = 52, rows = 62;
  let cells, frame, start;
  let observer;
  const latest = art.getBoundingClientRect();
  if (latest.top < innerHeight && latest.bottom > 0) return;
  canvas.style.aspectRatio = `${art.width} / ${art.height}`;
  art.after(canvas);
  art.dataset.revealPending = '';

  function finish() {
    cancelAnimationFrame(frame);
    observer.disconnect();
    delete art.dataset.revealPending;
    canvas.remove();
    reduceMotion.removeEventListener('change', finish);
  }

  function draw(time) {
    start ??= time;
    const progress = clamp((time - start) / 740);
    const { width, height } = art.getBoundingClientRect();
    const ctx = surface(canvas, width, height);
    const w = width / columns, h = height / rows;
    ctx.font = `${Math.max(6, h * 1.04)}px ${font}`;
    const sourceW = art.naturalWidth / columns, sourceH = art.naturalHeight / rows;
    for (const { col, row, color, alpha, noise } of cells) {
      const local = clamp((progress - (row / rows) * 0.40 - noise * 0.17) / 0.42);
      if (!local) continue;
      const x = col * w, y = row * h;
      const imageAmount = clamp((local - 0.35) / 0.65);
      if (imageAmount < 1) {
        ctx.fillStyle = color;
        ctx.globalAlpha = Math.min(1, alpha * 1.75) * (1 - imageAmount) * clamp(local * 5);
        const index = (col + row * 7 + Math.floor(local * 9)) % alphabet.length;
        ctx.fillText(alphabet[index], x + w / 2, y + h / 2 + (1 - local) * 3);
      }
      if (imageAmount) {
        ctx.globalAlpha = imageAmount;
        ctx.drawImage(art, col * sourceW, row * sourceH, sourceW, sourceH, x, y, w, h);
      }
    }
    if (progress === 1) finish();
    else frame = requestAnimationFrame(draw);
  }

  observer = new IntersectionObserver(async ([entry]) => {
    if (!entry.isIntersecting) return;
    observer.disconnect();
    try {
      await art.decode();
      if (!canvas.isConnected) return;
      cells = sample(art, columns, rows);
      frame = requestAnimationFrame(draw);
    } catch {
      finish();
    }
  });
  observer.observe(art);
  reduceMotion.addEventListener('change', finish);
}

const sidebarSource = new Image();
let sidebarCells;
const columns = 32, rows = 26;
const hosts = new WeakSet();

function attachSidebarCat(host) {
  if (hosts.has(host)) return;
  hosts.add(host);
  let canvas, pointer, frame = 0;
  let x = 0, y = 0, strength = 0;
  const radius = 47;

  function draw(time) {
    frame = 0;
    if (!host.isConnected || reduceMotion.matches) {
      canvas?.remove();
      canvas = null;
      strength = 0;
      pointer = null;
      return;
    }
    if (!sidebarCells) return;
    if (!canvas) {
      canvas = makeCanvas('portfolio-sidebar-cat-effect');
      host.append(canvas);
    }

    const box = host.getBoundingClientRect();
    if (pointer) {
      const targetX = pointer.x - box.left, targetY = pointer.y - box.top;
      x = strength ? x + (targetX - x) * 0.34 : targetX;
      y = strength ? y + (targetY - y) * 0.34 : targetY;
    }
    strength += ((pointer ? 1 : 0) - strength) * 0.18;
    if (strength < 0.015) {
      canvas.remove();
      canvas = null;
      strength = 0;
      return;
    }

    const { width, height } = box;
    const ctx = surface(canvas, width, height);
    const w = width / columns, h = height / rows;
    ctx.fillStyle = '#1c1c1c';
    ctx.fillRect(0, 0, width, height);
    ctx.globalAlpha = 0.56;
    ctx.drawImage(sidebarSource, 0, 0, width, height);
    ctx.font = `${h + 0.5}px ${font}`;
    for (const cell of sidebarCells) {
      const cx = (cell.col + 0.5) * w, cy = (cell.row + 0.5) * h;
      const dx = cx - x, dy = cy - y;
      const distance = Math.hypot(dx, dy);
      if (distance > radius + 9) continue;
      const lift = Math.sin(distance * 0.19 - time * 0.009) * (1 - clamp(distance / radius)) * strength;
      ctx.fillStyle = cell.color;
      ctx.globalAlpha = clamp(cell.alpha * 1.5);
      const index = (cell.col + cell.row * 3 + Math.floor((lift + 1) * 3)) % alphabet.length;
      ctx.fillText(alphabet[index], cx + dx * lift * 0.2, cy + dy * lift * 0.2);
    }
    const mask = ctx.createRadialGradient(x, y, radius * 0.25, x, y, radius);
    mask.addColorStop(0, `rgba(0, 0, 0, ${strength * 0.82})`);
    mask.addColorStop(1, 'transparent');
    ctx.globalCompositeOperation = 'destination-in';
    ctx.globalAlpha = 1;
    ctx.fillStyle = mask;
    ctx.fillRect(0, 0, width, height);
    ctx.globalCompositeOperation = 'source-over';
    frame = requestAnimationFrame(draw);
  }

  function schedule() {
    if (!frame) frame = requestAnimationFrame(draw);
  }
  host.addEventListener('pointermove', event => {
    if (!sidebarCells || !canHover.matches || reduceMotion.matches || event.pointerType === 'touch') return;
    pointer = { x: event.clientX, y: event.clientY };
    schedule();
  });
  for (const name of ['pointerleave', 'pointercancel']) {
    host.addEventListener(name, () => { pointer = null; });
  }
}

export function installCatEffects(footer, main) {
  animateBlackCat(footer.querySelector('.portfolio-footer__cat'));
  const selector = 'section.framer-WcLDf .framer-2h5yns-container > div';
  sidebarSource.src = new URL('./cat-sidebar-source.png', import.meta.url).href;
  sidebarSource.decode().then(() => {
    sidebarCells = sample(sidebarSource, columns, rows);
    main.addEventListener('pointerover', event => {
      const host = event.target.closest(selector);
      if (host) attachSidebarCat(host);
    });
    for (const host of main.querySelectorAll(selector)) attachSidebarCat(host);
  }).catch(() => {});
}
