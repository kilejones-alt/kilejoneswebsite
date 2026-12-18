// Gallery motion: a deep-space field behind the pages, a light that follows the
// pointer, artworks that lift toward the viewer, parallax depth, and titles that
// rise out of the dark. Everything here is decoration: the pages read the same
// without it, and it stays off for readers who ask their device for less motion.
(() => {
  'use strict';

  const doc = document;
  const root = doc.documentElement;
  const body = doc.body;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const hebrew = root.lang.startsWith('he');
  if (reduced) { root.classList.add('az-still'); return; }
  root.classList.add('az-motion');

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  let scrollY = window.scrollY;
  let viewH = innerHeight;
  let viewW = innerWidth;
  const pointer = { x: viewW / 2, y: viewH * .4, tx: viewW / 2, ty: viewH * .4, active: false };

  /* ---------- Deep-space field ---------- */
  const canvas = doc.createElement('canvas');
  canvas.className = 'az-space';
  canvas.setAttribute('aria-hidden', 'true');
  body.prepend(canvas);
  const ctx = canvas.getContext('2d', { alpha: true });
  let stars = [];
  let dpr = 1;

  function seedStars() {
    dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(viewW * dpr);
    canvas.height = Math.round(viewH * dpr);
    const count = Math.round(clamp(viewW * viewH / (finePointer ? 5200 : 9000), 70, 420));
    stars = Array.from({ length: count }, () => {
      const depth = Math.random() ** 2.2;            // most specks are far away and faint
      return {
        x: Math.random() * viewW, y: Math.random() * viewH,
        z: depth, r: .35 + depth * 1.25,
        a: .2 + depth * .7, tw: Math.random() * Math.PI * 2, ts: .4 + Math.random() * 1.4,
        vx: (Math.random() - .5) * .02 * (.3 + depth), vy: -.012 * (.2 + depth),
      };
    });
  }

  function drawStars(time) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, viewW, viewH);
    const t = time / 1000;
    for (const s of stars) {
      s.x += s.vx; s.y += s.vy;
      // Nearer specks shift more with scrolling and with the pointer: depth.
      const px = (pointer.x - viewW / 2) * s.z * .018;
      const py = -scrollY * (.03 + s.z * .12) + (pointer.y - viewH / 2) * s.z * .012;
      let x = (s.x + px) % viewW; if (x < 0) x += viewW;
      let y = (s.y + py) % viewH; if (y < 0) y += viewH;
      const twinkle = .65 + .35 * Math.sin(t * s.ts + s.tw);
      ctx.globalAlpha = s.a * twinkle;
      ctx.beginPath();
      ctx.arc(x, y, s.r, 0, Math.PI * 2);
      ctx.fillStyle = s.z > .7 ? '#f4f1ea' : '#cfd6e4';
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  /* ---------- Gallery light that follows the pointer ---------- */
  if (finePointer) {
    const light = doc.createElement('div');
    light.className = 'az-light';
    light.setAttribute('aria-hidden', 'true');
    body.append(light);
    addEventListener('pointermove', event => {
      pointer.tx = event.clientX; pointer.ty = event.clientY;
      if (!pointer.active) { pointer.active = true; root.classList.add('az-light-on'); }
    }, { passive: true });
    doc.addEventListener('pointerleave', () => { pointer.active = false; root.classList.remove('az-light-on'); });
  }

  /* ---------- Artworks lift toward the viewer ---------- */
  const artworks = [
    ...doc.querySelectorAll('figure.entry-image, .related-card .related-media, .az-about-photo, .globe-wrap'),
  ];
  for (const art of artworks) {
    art.classList.add('az-artwork');
    if (art.classList.contains('globe-wrap')) continue;
    const host = art.querySelector('picture') || (art.tagName === 'FIGURE' ? art : art.matches('.az-about-photo') ? null : art);
    if (host && !host.querySelector('.az-glare')) {
      const glare = doc.createElement('span');
      glare.className = 'az-glare';
      glare.setAttribute('aria-hidden', 'true');
      host.append(glare);
    }
  }
  // Arriving through a page transition: the title is already in place.
  addEventListener('pagereveal', event => { if (event.viewTransition) root.classList.add('az-arrived'); });

  // A museum label for each entry image, written from its title and description.
  const entryFigure = doc.querySelector('figure.entry-image');
  const entryTitle = doc.querySelector('.entry-opening h1');
  if (entryFigure && entryTitle && !entryFigure.querySelector('.az-placard')) {
    const img = entryFigure.querySelector('img');
    const placard = doc.createElement('div');
    placard.className = 'az-placard';
    placard.setAttribute('aria-hidden', 'true');
    const name = doc.createElement('span');
    name.className = 'az-placard-title';
    name.textContent = entryTitle.textContent.trim();
    const note = doc.createElement('span');
    note.className = 'az-placard-note';
    note.textContent = img?.alt || '';
    placard.append(name, note);
    entryFigure.append(placard);
  }

  if (finePointer) {
    for (const art of artworks) {
      if (art.classList.contains('globe-wrap')) continue;
      let frame;
      art.addEventListener('pointermove', event => {
        const box = art.getBoundingClientRect();
        const x = (event.clientX - box.left) / box.width - .5;
        const y = (event.clientY - box.top) / box.height - .5;
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(() => {
          art.style.setProperty('--rx', `${(-y * 7).toFixed(2)}deg`);
          art.style.setProperty('--ry', `${(x * 9).toFixed(2)}deg`);
          art.style.setProperty('--gx', `${((x + .5) * 100).toFixed(1)}%`);
          art.style.setProperty('--gy', `${((y + .5) * 100).toFixed(1)}%`);
        });
      });
      art.addEventListener('pointerenter', () => art.classList.add('is-raised'));
      art.addEventListener('pointerleave', () => {
        art.classList.remove('is-raised');
        art.style.setProperty('--rx', '0deg');
        art.style.setProperty('--ry', '0deg');
      });
    }
  }

  /* ---------- Titles rise out of the dark ---------- */
  const titles = doc.querySelectorAll('.entry-opening h1, .gallery-main h1, .home-title, h1.az-about-name');
  for (const title of titles) {
    if (title.dataset.azSplit) continue;
    title.dataset.azSplit = '1';
    const text = title.textContent.replace(/\s+/g, ' ').trim();
    const label = doc.createElement('span');
    label.className = 'sr-only az-sr';
    label.textContent = text;
    const visual = doc.createElement('span');
    visual.className = 'az-rise';
    visual.setAttribute('aria-hidden', 'true');
    let index = 0;
    // Keep the title's own line breaks (the home title has two lines).
    const lines = title.querySelectorAll('.title-line').length
      ? [...title.querySelectorAll('.title-line')].map(l => l.textContent.trim())
      : [text];
    lines.forEach((line, li) => {
      const lineEl = doc.createElement('span');
      lineEl.className = 'az-rise-line';
      line.split(' ').forEach((word, wi) => {
        const wordEl = doc.createElement('span');
        wordEl.className = 'az-rise-word';
        const parts = hebrew ? [word] : [...word];
        for (const part of parts) {
          const ch = doc.createElement('span');
          ch.className = 'az-rise-char';
          ch.textContent = part;
          ch.style.setProperty('--i', index++);
          wordEl.append(ch);
        }
        lineEl.append(wordEl);
        if (wi < line.split(' ').length - 1) lineEl.append(doc.createTextNode(' '));
      });
      visual.append(lineEl);
      if (li < lines.length - 1) visual.append(doc.createElement('br'));
    });
    title.replaceChildren(label, visual);
  }

  /* ---------- Reveal as the reader arrives ---------- */
  const revealables = doc.querySelectorAll([
    '.entry-kicker', '.entry-meta', '.eyebrow', '.glossary-meta', '.glossary-quick-links',
    'figure.entry-image', '.entry-main > p', '.entry-side', '.related-list li', '.cite-box',
    '.letter-block', '.gallery-main.narrow > p', '.az-about-text > p', '.home-subtitle', '.home-author',
    '.home-quote', '.home-enter', '.resource-grid > div',
  ].join(','));
  const io = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('is-seen');
      io.unobserve(entry.target);
    }
  }, { rootMargin: '0px 0px -8% 0px', threshold: .08 });
  let order = 0;
  for (const el of revealables) {
    el.classList.add('az-reveal');
    // Elements already on screen at load arrive in a short sequence.
    const box = el.getBoundingClientRect();
    if (box.top < viewH) el.style.setProperty('--delay', `${.35 + (order++) * .08}s`);
    io.observe(el);
  }

  /* ---------- Parallax depth ---------- */
  const layers = [];
  const add = (selector, speed, extra) => doc.querySelectorAll(selector).forEach(el => layers.push({ el, speed, extra }));
  add('.entry-opening', .22, 'fade');
  add('figure.entry-image', -.04, 'zoom');
  add('.globe-wrap', .3);
  add('.home-copy', .12, 'fade');
  add('.intro-logo-blend', .18);
  add('.az-about-photo', .05);

  // Layers drift at their own speed as the page scrolls; at rest nothing moves.
  function updateParallax() {
    for (const layer of layers) {
      const box = layer.el.getBoundingClientRect();
      if (box.bottom < -200 || box.top > viewH + 200) continue;
      layer.el.style.setProperty('--py', `${(scrollY * layer.speed).toFixed(1)}px`);
      if (layer.extra === 'fade') {
        layer.el.style.setProperty('--fade', (1 - clamp((scrollY - 40) / (viewH * .6), 0, .85)).toFixed(3));
      }
      if (layer.extra === 'zoom') {
        const progress = clamp(1 - (box.top / viewH), 0, 1);
        layer.el.style.setProperty('--zoom', (1.06 - progress * .06).toFixed(4));
      }
    }
  }

  /* ---------- Smooth, weighted scrolling (desktop) ---------- */
  let smooth = null;
  for (const panel of doc.querySelectorAll('.side-scroll, .nav-links')) panel.setAttribute('data-lenis-prevent', '');
  if (finePointer) {
    const script = doc.createElement('script');
    script.src = 'vendor/lenis-1.3.4.min.js';
    script.onload = () => {
      if (typeof window.Lenis !== 'function') return;
      smooth = new window.Lenis({ lerp: .085, wheelMultiplier: .95, anchors: { offset: -80 }, autoRaf: false });
      root.classList.add('az-smooth');
      smooth.on('scroll', () => { scrollY = smooth.scroll; });
    };
    doc.head.append(script);
  }

  /* ---------- Home: the globe turns and follows the light ---------- */
  const globe = doc.querySelector('.home .globe-wrap');
  if (globe && !globe.querySelector('.az-glint')) {
    const glint = doc.createElement('span');
    glint.className = 'az-glint';
    glint.setAttribute('aria-hidden', 'true');
    globe.append(glint);
  }
  function updateGlobe() {
    if (!globe) return;
    const nx = (pointer.x / viewW - .5), ny = (pointer.y / viewH - .5);
    globe.style.setProperty('--tilt-x', `${(-ny * 14).toFixed(2)}deg`);
    globe.style.setProperty('--tilt-y', `${(nx * 18).toFixed(2)}deg`);
    globe.style.setProperty('--glint-x', `${(50 - nx * 60).toFixed(1)}%`);
    globe.style.setProperty('--glint-y', `${(40 - ny * 50).toFixed(1)}%`);
  }

  /* ---------- A–Z gallery corridor ---------- */
  const corridor = doc.querySelector('.az-corridor');
  const toggle = doc.querySelector('.az-view-toggle');
  const list = doc.querySelector('.az-list');
  const alphabet = doc.querySelector('.alphabet');
  const rtl = getComputedStyle(root).direction === 'rtl';
  let corridorVelocity = 0, corridorSkew = 0, lastScrollLeft = 0;
  if (corridor && toggle && list) {
    toggle.hidden = false;
    const setView = (view, remember = true) => {
      const gallery = view === 'gallery';
      corridor.hidden = !gallery;
      list.hidden = gallery;
      if (alphabet) alphabet.hidden = gallery;
      for (const b of toggle.querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.view === view));
      root.classList.toggle('az-gallery-view', gallery);
      if (gallery) {
        corridor.querySelectorAll('li').forEach((li, i) => { li.style.setProperty('--d', `${i * 45}ms`); });
        requestAnimationFrame(() => corridor.classList.add('is-open'));
      } else corridor.classList.remove('is-open');
      if (remember) try { localStorage.setItem('azGlossaryView', view); } catch {}
    };
    toggle.addEventListener('click', event => {
      const button = event.target.closest('button[data-view]');
      if (!button) return;
      setView(button.dataset.view);
      // Bring the chosen view into frame.
      const target = button.dataset.view === 'gallery' ? toggle : null;
      if (target) {
        if (smooth) smooth.scrollTo(target, { offset: -90, duration: 1.4 });
        else target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
    // Typing a search returns to the index, where results are listed.
    doc.querySelector('[data-term-search]')?.addEventListener('input', () => { if (!corridor.hidden) setView('index'); });
    try { if (localStorage.getItem('azGlossaryView') === 'gallery') setView('gallery', false); } catch {}

    // The wheel moves along the corridor; dragging pulls it with weight.
    corridor.addEventListener('wheel', event => {
      if (Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;
      const max = corridor.scrollWidth - corridor.clientWidth;
      const pos = Math.abs(corridor.scrollLeft);
      const forward = event.deltaY > 0;
      if ((forward && pos >= max - 1) || (!forward && pos <= 0)) return;
      event.preventDefault();
      corridor.scrollLeft += rtl ? -event.deltaY : event.deltaY;
    }, { passive: false });
    let dragging = false, startX = 0, startLeft = 0, moved = 0, lastX = 0, lastT = 0, fling = 0;
    corridor.addEventListener('pointerdown', event => {
      if (event.pointerType !== 'mouse' || event.button !== 0) return;
      dragging = true; moved = 0; fling = 0;
      startX = lastX = event.clientX; startLeft = corridor.scrollLeft; lastT = performance.now();
      corridor.classList.add('is-dragging');
    });
    addEventListener('pointermove', event => {
      if (!dragging) return;
      const dx = event.clientX - startX;
      moved = Math.max(moved, Math.abs(dx));
      corridor.scrollLeft = startLeft - dx;
      const now = performance.now();
      fling = (event.clientX - lastX) / Math.max(1, now - lastT) * 16;
      lastX = event.clientX; lastT = now;
    });
    addEventListener('pointerup', () => {
      if (!dragging) return;
      dragging = false;
      corridor.classList.remove('is-dragging');
      const glide = () => {
        if (Math.abs(fling) < .4) return;
        corridor.scrollLeft -= fling;
        fling *= .94;
        requestAnimationFrame(glide);
      };
      requestAnimationFrame(glide);
    });
    // A drag is not a click.
    corridor.addEventListener('click', event => { if (moved > 6) { event.preventDefault(); event.stopPropagation(); } }, true);
  }
  function updateCorridor() {
    if (!corridor || corridor.hidden) return;
    const left = corridor.scrollLeft;
    corridorVelocity = lerp(corridorVelocity, left - lastScrollLeft, .2);
    lastScrollLeft = left;
    corridorSkew = lerp(corridorSkew, clamp(corridorVelocity * -.12, -7, 7), .15);
    corridor.style.setProperty('--skew', `${corridorSkew.toFixed(2)}deg`);
    // Each picture drifts inside its frame as it travels past: depth.
    const mid = viewW / 2;
    for (const frame of corridor.querySelectorAll('.az-corridor-frame')) {
      const box = frame.getBoundingClientRect();
      if (box.right < -200 || box.left > viewW + 200) continue;
      const offset = clamp((box.left + box.width / 2 - mid) / viewW, -1, 1);
      frame.style.setProperty('--shift', `${(offset * -12).toFixed(2)}%`);
    }
  }

  /* ---------- Seamless page changes ---------- */
  // Browsers that animate between pages themselves do it with view transitions
  // (see the stylesheet). Elsewhere the page dims into space before leaving.
  const nativeTransitions = 'onpagereveal' in window;
  if (!nativeTransitions) {
    doc.addEventListener('click', event => {
      const link = event.target.closest('a[href]');
      if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      if (link.target && link.target !== '_self') return;
      if (link.hasAttribute('download')) return;
      const url = new URL(link.href, location.href);
      if (url.origin !== location.origin || (url.pathname === location.pathname && url.hash)) return;
      if (!/\.html$|\/$/.test(url.pathname)) return;
      event.preventDefault();
      root.classList.add('az-leaving');
      setTimeout(() => { location.href = url.href; }, 380);
    });
    addEventListener('pageshow', event => { if (event.persisted) root.classList.remove('az-leaving'); });
  }

  /* ---------- One animation loop for everything ---------- */
  let running = true;
  function tick(time) {
    if (!running) return;
    pointer.x = lerp(pointer.x, pointer.tx, .12);
    pointer.y = lerp(pointer.y, pointer.ty, .12);
    root.style.setProperty('--mx', `${pointer.x.toFixed(1)}px`);
    root.style.setProperty('--my', `${pointer.y.toFixed(1)}px`);
    smooth?.raf(time);
    drawStars(time);
    updateParallax();
    updateGlobe();
    updateCorridor();
    requestAnimationFrame(tick);
  }

  addEventListener('scroll', () => { if (!smooth) scrollY = window.scrollY; }, { passive: true });
  addEventListener('resize', () => { viewH = innerHeight; viewW = innerWidth; seedStars(); }, { passive: true });
  doc.addEventListener('visibilitychange', () => {
    running = !doc.hidden;
    if (running) requestAnimationFrame(tick);
  });

  /* ---------- The headword carries over from the index to its entry ---------- */
  for (const link of doc.querySelectorAll('.term-list a, .related-card, .az-corridor-card')) {
    link.addEventListener('click', () => {
      const target = link.querySelector('.related-name, .az-corridor-name') || link;
      target.style.viewTransitionName = 'az-headword';
    });
  }

  seedStars();
  requestAnimationFrame(() => root.classList.add('az-ready'));
  requestAnimationFrame(tick);
})();
