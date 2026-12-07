const original = document.querySelector('.framer-1rkjd9u');
const names = new Map([
  ['fan-raise', 'Fan Raise'],
  ['brikka', 'Brikka'],
  ['thinknube-ai', 'Thinknube.AI']
]);
const projects = Array.from(original?.querySelectorAll(':scope > a') ?? []).flatMap(link => {
  const slug = link.pathname.split('/').filter(Boolean).at(-1);
  const image = link.querySelector('img');
  return names.has(slug) && image ? [{ href: link.href, name: names.get(slug), src: image.getAttribute('src') }] : [];
});

if (projects.length > 1) {
  const gallery = document.createElement('section');
  gallery.className = 'project-gallery';
  gallery.setAttribute('aria-label', 'Featured projects');
  const track = document.createElement('div');
  track.className = 'project-gallery__track';
  const controls = document.createElement('div');
  controls.className = 'project-gallery__controls';
  const arrows = ['Previous project', 'Next project'].map((label, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('aria-label', label);
    button.textContent = index === 0 ? '←' : '→';
    controls.append(button);
    return button;
  });
  const cards = projects.map(({ name, src, href }) => {
    const link = document.createElement('a');
    link.className = 'project-gallery__card';
    link.href = href;
    const image = new Image();
    image.src = src;
    image.alt = '';
    image.decoding = 'async';
    const title = document.createElement('span');
    title.textContent = name;
    link.append(image, title);
    track.append(link);
    return link;
  });
  gallery.append(track, controls);
  function mount() {
    const list = document.querySelector('.framer-1rkjd9u');
    if (list && gallery.previousElementSibling !== list) {
      list.after(gallery);
      list.hidden = true;
      center(goal ?? active, 'instant');
    }
  }

  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let active = 0;
  let goal = null;
  let frame = 0;
  function update() {
    frame = 0;
    const center = track.getBoundingClientRect().left + track.clientWidth / 2;
    let nearest = Infinity;
    cards.forEach((card, index) => {
      const rect = card.getBoundingClientRect();
      const distance = Math.abs(rect.left + rect.width / 2 - center);
      card.style.setProperty('--gallery-scale', 1 - 0.15 * Math.min(distance / rect.width, 1));
      if (distance < nearest) { nearest = distance; active = index; }
    });
    if (nearest < 2 && goal === active) goal = null;
    cards.forEach((card, index) => card.toggleAttribute('data-centered', active === index));
    const selection = goal ?? active;
    arrows[0].disabled = selection === 0;
    arrows[1].disabled = selection === cards.length - 1;
  }

  function schedule() {
    if (!frame) frame = requestAnimationFrame(update);
  }

  function center(index, behavior = reduceMotion.matches ? 'instant' : 'smooth') {
    const card = cards[index];
    if (!card) return;
    goal = index;
    const rect = card.getBoundingClientRect();
    const delta = rect.left + rect.width / 2 - track.getBoundingClientRect().left - track.clientWidth / 2;
    track.scrollBy({ left: delta, behavior });
    schedule();
  }
  arrows[0].addEventListener('click', () => center((goal ?? active) - 1));
  arrows[1].addEventListener('click', () => center((goal ?? active) + 1));
  track.addEventListener('scroll', schedule, { passive: true });
  track.addEventListener('scrollend', () => { goal = null; schedule(); });
  track.addEventListener('focusin', event => center(cards.indexOf(event.target)));
  mount();
  new MutationObserver(() => { if (!gallery.isConnected) mount(); })
    .observe(document.querySelector('#main'), { childList: true, subtree: true });
  new ResizeObserver(schedule).observe(track);
  update();
}
