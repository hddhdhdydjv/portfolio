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

export function installCatEffects(main) {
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
