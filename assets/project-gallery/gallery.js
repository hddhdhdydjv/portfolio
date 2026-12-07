const mobileNav = document.createElement('nav');
mobileNav.className = 'home-anchor-nav';
mobileNav.setAttribute('aria-label', 'On this page');
for (const [id, label] of [['home', 'Home'], ['projects', 'Projects'], ['about', 'About'], ['contact', 'Contact']]) {
  const link = document.createElement('a');
  link.href = '#' + id;
  link.dataset.homeAnchor = id;
  link.textContent = label;
  mobileNav.append(link);
}
document.body.append(mobileNav);

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const names = new Map([
  ['fan-raise', 'Fan Raise'],
  ['brikka', 'Brikka'],
  ['thinknube-ai', 'Thinknube.AI']
]);
const navTargets = new Map([
  ['/', 'home'],
  ['/projects', 'projects'],
  ['/about', 'about'],
  ['mailto:arab.alejandro.v@gmail.com', 'contact']
]);
let frame = 0;

function configure() {
  const column = document.querySelector('main[data-framer-name="Main"]');
  const list = column?.querySelector('.framer-1rkjd9u');
  if (!list) return;
  column.id = 'home';
  list.id = 'projects';
  list.classList.add('project-gallery');
  for (const link of list.querySelectorAll(':scope > a')) {
    const name = names.get(link.pathname.split('/').filter(Boolean).at(-1));
    if (!name) continue;
    link.classList.add('project-gallery__card');
    link.setAttribute('aria-label', name);
    if (!link.querySelector('.project-gallery__title')) {
      const title = document.createElement('span');
      title.className = 'project-gallery__title';
      title.setAttribute('aria-hidden', 'true');
      title.textContent = name;
      link.append(title);
    }
  }
  for (const link of document.querySelectorAll('[name="Tab 1"] > a, .portfolio-footer__nav a')) {
    const original = link.getAttribute('href');
    const path = link.pathname.replace(/\/$/, '') || '/';
    const target = original.startsWith('#')
      ? original.slice(1) : navTargets.get(link.protocol === 'mailto:' ? original : path);
    if (!target) continue;
    if (original !== '#' + target) link.setAttribute('href', '#' + target);
    link.dataset.homeAnchor = target;
    if (target === 'contact') {
      const paragraph = link.querySelector('p');
      if (paragraph && paragraph.textContent !== 'Contact') paragraph.textContent = 'Contact';
    }
  }
}

function update() {
  frame = 0;
  const center = innerHeight / 2;
  let closest;
  let nearest = Infinity;
  for (const card of document.querySelectorAll('.project-gallery__card')) {
    const bounds = card.getBoundingClientRect();
    const distance = Math.abs(bounds.top + bounds.height / 2 - center);
    const focus = Math.max(0, 1 - distance / (bounds.height * 0.85));
    card.style.setProperty('--project-scale', reducedMotion.matches ? 1 : 0.86 + 0.14 * focus);
    if (distance < nearest) { nearest = distance; closest = card; }
  }
  for (const card of document.querySelectorAll('.project-gallery__card')) {
    card.toggleAttribute('data-centered', card === closest);
  }
  const marker = innerHeight * 0.44;
  const active = window.scrollY < 48 ? 'home' : ['contact', 'about', 'projects'].find(id => {
    const bounds = document.getElementById(id)?.getBoundingClientRect();
    return bounds && bounds.top <= marker;
  }) ?? 'home';
  for (const link of document.querySelectorAll('[data-home-anchor]')) {
    if (link.dataset.homeAnchor === active) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
}

function schedule() {
  if (!frame) frame = requestAnimationFrame(update);
}

function refresh() {
  configure();
  schedule();
}
const root = document.getElementById('main');
new MutationObserver(refresh).observe(root, { childList: true, subtree: true });
window.addEventListener('scroll', schedule, { passive: true });
window.addEventListener('resize', schedule, { passive: true });
reducedMotion.addEventListener('change', schedule);
document.addEventListener('click', event => {
  const link = event.target.closest('[data-home-anchor]');
  if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
  const id = link.dataset.homeAnchor;
  const target = document.getElementById(id);
  if (!target) return;
  event.preventDefault();
  event.stopPropagation();
  const hash = '#' + id;
  if (location.hash !== hash) history.pushState(null, '', hash);
  const behavior = reducedMotion.matches ? 'instant' : 'smooth';
  if (id === 'home') window.scrollTo({ top: 0, behavior });
  else if (id === 'contact') window.scrollTo({ top: document.documentElement.scrollHeight, behavior });
  else target.scrollIntoView({ block: 'start', behavior });
}, true);
refresh();
if (location.hash) {
  requestAnimationFrame(() => document.getElementById(location.hash.slice(1))?.scrollIntoView());
}
