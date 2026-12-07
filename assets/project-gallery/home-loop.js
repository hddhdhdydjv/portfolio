import { paintLoopBuffer } from '../portfolio-footer/footer.js';

export function installHomeLoop(root) {
  const gallery = root.querySelector('.project-gallery');
  const stage = document.getElementById('contact');
  const footer = stage?.querySelector('.portfolio-footer');
  if (!gallery || !footer) return;

  document.documentElement.dataset.homeLoop = '';

  const head = document.createElement('div');
  head.className = 'portfolio-footer-stage loop-footer-buffer';
  head.dataset.revealReady = '';
  head.inert = true;
  const duplicate = footer.cloneNode(true);
  duplicate.removeAttribute('aria-labelledby');
  duplicate.setAttribute('aria-label', 'Contact');
  duplicate.querySelectorAll('[id]').forEach(node => node.removeAttribute('id'));
  duplicate.querySelector('.portfolio-footer__cat-reveal')?.remove();
  duplicate.querySelector('.portfolio-footer__trail')?.remove();
  duplicate.querySelector('img').removeAttribute('data-reveal-pending');
  duplicate.querySelector('img').loading = 'eager';
  head.append(duplicate);
  root.before(head);

  const tail = document.createElement('div');
  tail.className = 'loop-home-buffer';
  tail.setAttribute('aria-hidden', 'true');
  tail.inert = true;
  stage.after(tail);

  function forwardOffset() {
    const lead = root.querySelector('.loop-project-peek')?.getBoundingClientRect();
    if (!lead) return 0;
    return Math.max(0, lead.bottom - root.getBoundingClientRect().top - innerHeight + 4);
  }

  function updatePreview() {
    const list = root.querySelector('.project-gallery');
    const cards = [...list.querySelectorAll('.project-gallery__card')];
    const preview = document.createElement('div');
    preview.className = 'loop-project-preview';
    const bounds = list.getBoundingClientRect();
    preview.style.left = `${bounds.left}px`;
    preview.style.top = `${bounds.top - root.getBoundingClientRect().top - forwardOffset()}px`;
    preview.style.width = `${bounds.width}px`;

    const teaser = list.querySelector('.loop-project-peek');
    if (teaser) preview.append(teaser.cloneNode(true));
    for (const [index, card] of cards.slice(0, 2).entries()) {
      const source = card.querySelector('img');
      const image = new Image();
      image.src = source.currentSrc || source.src;
      image.alt = '';
      image.className = index ? 'loop-preview-neighbor' : '';
      preview.append(image);
    }
    tail.replaceChildren(preview);
    const source = [...root.querySelectorAll('section.framer-WcLDf')]
      .find(node => node.getBoundingClientRect().width);
    if (source) {
      const bounds = source.getBoundingClientRect();
      const position = source.closest('[data-footer-sidebar]');
      const offset = parseFloat(position?.style.getPropertyValue('--footer-sidebar-offset')) || 0;
      const sidebar = source.cloneNode(true);
      sidebar.classList.add('loop-preview-sidebar');
      sidebar.style.left = `${bounds.left}px`;
      sidebar.style.top = `${bounds.top - (position ? offset : root.getBoundingClientRect().top) - forwardOffset()}px`;
      sidebar.style.width = `${bounds.width}px`;
      sidebar.style.height = `${bounds.height}px`;
      sidebar.querySelectorAll('[id], [data-framer-appear-id]').forEach(node => {
        node.removeAttribute('id');
        node.removeAttribute('data-framer-appear-id');
        node.style.opacity = '1';
        node.style.transform = 'none';
      });
      const heading = sidebar.querySelector('[data-framer-name="Header"] h1');
      if (heading) {
        const text = document.createElement('span');
        text.className = 'home-story';
        text.textContent = 'I’m Alejandro Arab and I design digital things.';
        heading.replaceChildren(text);
      }
      sidebar.querySelectorAll('[data-home-anchor]').forEach(link => {
        if (link.dataset.homeAnchor === 'projects') link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });
      const cat = sidebar.querySelector('.framer-2h5yns-container > div');
      if (cat) {
        const image = new Image();
        image.src = '/assets/portfolio-footer/cat-sidebar-source.png';
        image.alt = '';
        cat.classList.add('loop-preview-cat');
        cat.replaceChildren(image);
      }
      tail.prepend(sidebar);
    }
    paintLoopBuffer(duplicate.querySelector('.portfolio-footer__edge'));
  }

  function moveToStart() {
    const first = root.querySelector('.project-gallery__card');
    const bounds = first?.getBoundingClientRect();
    const y = bounds ? bounds.top + scrollY - Math.max(0, (innerHeight - bounds.height) / 2)
      : root.getBoundingClientRect().top + scrollY;
    scrollTo({ top: Math.max(head.offsetHeight, y), behavior: 'instant' });
  }

  let ready = false;
  function wrap() {
    if (!ready) return;
    const start = head.offsetHeight;
    const end = tail.getBoundingClientRect().top + scrollY;
    const period = end - start;
    head.inert = scrollY >= start || scrollY <= 1;
    if (scrollY >= end - 1) {
      scrollTo({ top: scrollY - period + forwardOffset(), behavior: 'instant' });
    } else if (scrollY <= 1) {
      scrollTo({ top: scrollY + period, behavior: 'instant' });
    }
  }
  window.addEventListener('scroll', wrap, { passive: true });

  // Leave hash links and the browser's back/forward restoration in charge.
  const historyNavigation = performance.getEntriesByType('navigation')[0]?.type === 'back_forward';
  if (!location.hash && !historyNavigation) moveToStart();
  requestAnimationFrame(() => {
    if (!location.hash && !historyNavigation) moveToStart();
    updatePreview();
    ready = true;
  });
  window.addEventListener('resize', () => requestAnimationFrame(updatePreview), { passive: true });
  document.fonts.ready.then(updatePreview);
}
