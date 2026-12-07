const mobileNav = document.createElement('nav');
mobileNav.className = 'home-anchor-nav';
mobileNav.setAttribute('aria-label', 'On this page');
for (const [id, label] of [['projects', 'Projects'], ['about', 'About'], ['contact', 'Contact']]) {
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
let storyFrame = 0;
let story = '';
let headings = [];
let storyNodes = [];
const chapters = [
  ['contact', 'Let’s get in touch.'],
  ['about', 'A little more about me.'],
  ['experience', 'Here’s where I’ve worked and taught.'],
  ['skills', 'Here’s how I work.']
];
const intro = 'I’m Alejandro Arab and I design digital things.';

function writeStory(next, targets) {
  if (next === story && targets.length === headings.length
      && targets.every((heading, index) => heading === headings[index]
        && storyNodes[index]?.parentNode === heading)) return;
  cancelAnimationFrame(storyFrame);
  story = next;
  headings = targets;
  storyNodes = headings.map(heading => {
    heading.setAttribute('aria-label', next);
    const text = document.createTextNode(reducedMotion.matches ? next : '');
    heading.replaceChildren(text);
    return text;
  });
  if (reducedMotion.matches) return;
  const started = performance.now();
  function type(time) {
    const count = Math.min(next.length, Math.floor((time - started) / 32) + 1);
    for (const text of storyNodes) text.data = next.slice(0, count);
    if (count < next.length) storyFrame = requestAnimationFrame(type);
  }
  storyFrame = requestAnimationFrame(type);
}

function configure() {
  const column = document.querySelector('main[data-framer-name="Main"]');
  const list = column?.querySelector('.framer-1rkjd9u');
  if (!list) return;
  column.id = 'home';
  list.id = 'projects';
  list.classList.add('project-gallery');
  const originals = [...list.querySelectorAll(':scope > a:not([data-project-repeat])')];
  if (originals.length === 3 && !list.querySelector('[data-project-repeat]')) {
    for (const original of originals) {
      const copy = original.cloneNode(true);
      copy.dataset.projectRepeat = '';
      copy.querySelector('img')?.setAttribute('loading', 'lazy');
      list.append(copy);
    }
  }
  for (const link of list.querySelectorAll(':scope > a')) {
    const name = names.get(link.pathname.split('/').filter(Boolean).at(-1));
    if (!name) continue;
    link.classList.add('project-gallery__card');
    link.setAttribute('aria-label', name);
  }
  column.querySelector('[data-framer-name="Skills Section"]')?.setAttribute('id', 'skills');
  column.querySelector('[data-framer-name="Experience Section"]')?.setAttribute('id', 'experience');
  for (const link of document.querySelectorAll('[name="Tab 1"] > a, .portfolio-footer__nav a')) {
    const original = link.getAttribute('href');
    const path = link.pathname.replace(/\/$/, '') || '/';
    const target = original.startsWith('#')
      ? original.slice(1) : navTargets.get(link.protocol === 'mailto:' ? original : path);
    if (!target) continue;
    if (target === 'home' && link.matches('[name="Tab 1"] > a')) {
      link.parentElement.hidden = true;
      continue;
    }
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
  const cards = [...document.querySelectorAll('.project-gallery__card')];
  for (const [index, card] of cards.entries()) {
    const bounds = card.getBoundingClientRect();
    const offset = bounds.top + bounds.height / 2 - center;
    const distance = index === 0
      ? Math.max(0, -offset) * Math.min(1, scrollY / 120) : Math.abs(offset);
    const focus = Math.max(0, 1 - distance / (bounds.height * 0.85));
    const scale = reducedMotion.matches ? 1 : 0.86 + 0.14 * focus;
    card.style.setProperty('--project-scale', scale);
    const imageBottom = bounds.bottom - (1 - scale) * bounds.height / 2;
    const extra = Math.max(0, imageBottom - innerHeight + 20);
    card.style.setProperty('--title-inset', `${Math.min(bounds.height / 3, extra) / scale}px`);
    if (distance < nearest) { nearest = distance; closest = card; }
  }
  for (const card of cards) {
    card.toggleAttribute('data-centered', card === closest);
  }
  const marker = innerHeight * 0.44;
  const active = ['contact', 'about'].find(id => {
    const bounds = document.getElementById(id)?.getBoundingClientRect();
    return bounds && bounds.top <= marker;
  }) ?? 'projects';
  const chapter = chapters.find(([id]) => document.getElementById(id)?.getBoundingClientRect().top <= marker);
  const hasPassedFirst = closest && closest !== cards[0];
  const message = chapter?.[1] ?? (hasPassedFirst ? 'Here are a few things I’ve worked on.' : intro);
  writeStory(message, [...document.querySelectorAll('section.framer-WcLDf [data-framer-name="Header"] h1')]);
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
reducedMotion.addEventListener('change', () => { story = ''; schedule(); });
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
