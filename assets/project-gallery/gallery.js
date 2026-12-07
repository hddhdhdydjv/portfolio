import { playKey } from './story-audio.js';
import { installHomeLoop } from './home-loop.js';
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
        && storyNodes[index]?.parentNode?.parentNode === heading)) return;
  cancelAnimationFrame(storyFrame);
  const previous = storyNodes[0]?.data ?? '';
  const instant = reducedMotion.matches || !story || next === intro;
  story = next;
  headings = targets;
  storyNodes = headings.map(heading => {
    heading.setAttribute('aria-label', next);
    const typed = document.createElement('span');
    typed.className = 'home-story';
    typed.setAttribute('aria-hidden', 'true');
    const text = document.createTextNode(instant ? next : previous);
    typed.append(text);
    heading.replaceChildren(typed);
    return text;
  });
  if (instant) return;

  const started = performance.now();
  const selectionDuration = previous ? 135 : 0;
  let cleared = !previous;
  let count = 0;
  let nextKey = started + selectionDuration + 60;
  if (previous) {
    for (const node of storyNodes) node.parentElement.dataset.selected = '';
    playKey('SelectAll');
  }

  function type(time) {
    if (!cleared && time >= started + selectionDuration) {
      for (const node of storyNodes) {
        delete node.parentElement.dataset.selected;
        node.data = '';
      }
      cleared = true;
      nextKey = time + 60;
      playKey('Backspace');
    }
    if (cleared && time >= nextKey && count < next.length) {
      const character = next[count++];
      for (const node of storyNodes) node.data = next.slice(0, count);
      playKey(character);
      nextKey = time + (character === ' ' ? 54 : 28 + Math.random() * 20);
    }
    if (!cleared || count < next.length) storyFrame = requestAnimationFrame(type);
  }
  storyFrame = requestAnimationFrame(type);
}

const revealObserver = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    entry.target.dataset.homeReveal = 'visible';
    revealObserver.unobserve(entry.target);
  }
}, { threshold: 0.05 });

function configureReveals() {
  const sections = document.querySelectorAll('#skills, #experience, .home-about');
  for (const section of sections) {
    for (const element of section.children) {
      if (element.dataset.homeReveal) continue;
      element.dataset.homeReveal = 'pending';
      revealObserver.observe(element);
    }
  }
}


function configure() {
  const column = document.querySelector('main[data-framer-name="Main"]');
  const list = column?.querySelector('.framer-1rkjd9u');
  if (!list) return;
  column.id = 'home';
  list.id = 'projects';
  list.classList.add('project-gallery');
  const originals = [...list.querySelectorAll(':scope > a:not([data-project-repeat]):not(.loop-project-peek)')];
  if (originals.length === 3 && !list.querySelector('[data-project-repeat]')) {
    for (const original of originals) {
      const copy = original.cloneNode(true);
      copy.dataset.projectRepeat = '';
      copy.querySelector('img')?.setAttribute('loading', 'lazy');
      list.append(copy);
    }
  }
  if (originals.length && !list.querySelector('.loop-project-peek')) {
    const image = originals.at(-1).querySelector('img');
    if (image) {
      const teaser = document.createElement('a');
      teaser.className = 'loop-project-peek';
      teaser.href = originals.at(-1).href;
      teaser.setAttribute('aria-label', names.get(originals.at(-1).pathname.split('/').filter(Boolean).at(-1)));
      const arrow = document.createElement('span');
      arrow.className = 'project-gallery__arrow';
      arrow.textContent = '↗';
      arrow.setAttribute('aria-hidden', 'true');
      const preview = new Image();
      preview.src = image.src;
      const width = Number(image.getAttribute('width')) || 16;
      const height = Number(image.getAttribute('height')) || 9;
      teaser.style.setProperty('--loop-peek-ratio', `${width} / ${height}`);
      teaser.style.setProperty('--loop-peek-width-factor', width / height);
      preview.alt = '';
      teaser.append(preview, arrow);
      list.prepend(teaser);
    }
  }
  for (const link of list.querySelectorAll(':scope > a:not(.loop-project-peek)')) {
    const name = names.get(link.pathname.split('/').filter(Boolean).at(-1));
    if (!name) continue;
    link.classList.add('project-gallery__card');
    link.setAttribute('aria-label', name);
    const caption = link.querySelector('figure');
    if (caption && !caption.querySelector('.project-gallery__arrow')) {
      const arrow = document.createElement('span');
      arrow.className = 'project-gallery__arrow';
      arrow.setAttribute('aria-hidden', 'true');
      arrow.textContent = '↗';
      caption.append(arrow);
    }
    const image = link.querySelector('figure img');
    if (image?.width && image?.height && !link.style.getPropertyValue('--project-ratio')) {
      const width = Number(image.getAttribute('width'));
      const height = Number(image.getAttribute('height'));
      if (width && height) link.style.setProperty('--project-ratio', `${width} / ${height}`);
    }
  }
  column.querySelector('[data-framer-name="Skills Section"]')?.setAttribute('id', 'skills');
  column.querySelector('[data-framer-name="Experience Section"]')?.setAttribute('id', 'experience');
  configureReveals();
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
  const gallery = cards[0]?.parentElement;
  const leading = gallery?.querySelector('.loop-project-peek');
  if (leading) {
    const bounds = leading.getBoundingClientRect();
    leading.toggleAttribute('data-peek-dimmed', Math.abs(bounds.top + bounds.height / 2 - center) > bounds.height * 0.46);
  }
  const width = gallery?.clientWidth ?? 0;
  let virtualTop = cards[0]?.getBoundingClientRect().top ?? 0;
  const homeScroll = Math.max(0, -(document.getElementById('main')?.getBoundingClientRect().top ?? 0));
  let renderedTop = virtualTop;
  for (const [index, card] of cards.entries()) {
    const image = card.querySelector('figure img');
    const ratio = (Number(image?.getAttribute('height')) || 9) / (Number(image?.getAttribute('width')) || 16);
    const height = width * ratio;
    const nominalHeight = height * 0.92;
    const offset = virtualTop + nominalHeight / 2 - center;
    const distance = index === 0 ? Math.max(0, -offset) * Math.min(1, homeScroll / 120)
      : index === cards.length - 1 ? Math.max(0, offset) : Math.abs(offset);
    const focus = Math.max(0, 1 - Math.max(0, distance - height * 0.15) / Math.max(1, height * 0.75));
    const scale = reducedMotion.matches ? 1 : 0.86 + 0.14 * focus;
    const renderedHeight = height * scale;
    card.style.setProperty('--project-scale', scale);
    const fromCenter = Math.abs(renderedTop + renderedHeight / 2 - center);
    if (fromCenter < nearest) { nearest = fromCenter; closest = card; }
    renderedTop += renderedHeight;
    virtualTop += nominalHeight;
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

function fitGallery() {
  const gallery = document.querySelector('.project-gallery');
  if (!gallery) return;
  const column = gallery.parentElement.getBoundingClientRect();
  const left = innerWidth >= 810 ? column.left : 0;
  const right = document.documentElement.clientWidth;
  gallery.style.setProperty('--gallery-left', `${Math.max(0, column.left - left)}px`);
  gallery.style.setProperty('--gallery-right', `${Math.max(0, right - column.right)}px`);
}

function refresh() {
  configure();
  fitGallery();
  schedule();
}
const root = document.getElementById('main');
new MutationObserver(refresh).observe(root, { childList: true, subtree: true });
window.addEventListener('scroll', schedule, { passive: true });
window.addEventListener('resize', refresh, { passive: true });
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
  if (id === 'home') document.getElementById('main').scrollIntoView({ block: 'start', behavior });
  else if (id === 'contact') {
    window.scrollTo({ top: target.getBoundingClientRect().top + scrollY, behavior });
  }
  else target.scrollIntoView({ block: 'start', behavior });
}, true);
refresh();
installHomeLoop(root);
if (location.hash) {
  requestAnimationFrame(() => document.getElementById(location.hash.slice(1))?.scrollIntoView());
}
