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

  function updatePreview() {
    const list = root.querySelector('.project-gallery');
    const cards = [...list.querySelectorAll('.project-gallery__card')];
    const preview = document.createElement('div');
    preview.className = 'loop-project-preview';
    const bounds = list.getBoundingClientRect();
    preview.style.left = `${bounds.left}px`;
    preview.style.top = `${bounds.top - root.getBoundingClientRect().top}px`;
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
    const sidebar = document.createElement('div');
    sidebar.className = 'loop-preview-sidebar';
    sidebar.innerHTML = `<div class="loop-preview-nav"><span>Projects</span> About &nbsp; Contact</div>
      <p>I’m Alejandro Arab and I design digital things.</p>
      <img src="/assets/portfolio-footer/cat-sidebar-source.png" alt="">`;
    tail.replaceChildren(sidebar, preview);
    paintLoopBuffer(duplicate.querySelector('.portfolio-footer__edge'));
  }

  function moveToStart() {
    const y = root.getBoundingClientRect().top + scrollY;
    scrollTo({ top: y, behavior: 'instant' });
  }

  let ready = false;
  function wrap() {
    if (!ready) return;
    const start = head.offsetHeight;
    const end = tail.getBoundingClientRect().top + scrollY;
    const period = end - start;
    head.inert = scrollY >= start || scrollY <= 1;
    if (scrollY >= end - 1) {
      scrollTo({ top: scrollY - period, behavior: 'instant' });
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
