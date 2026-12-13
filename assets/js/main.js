(() => {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- slideshows ---------- */
  document.querySelectorAll('.ss').forEach((ss) => {
    const opts = JSON.parse(ss.dataset.ss || '{}');
    const track = ss.querySelector('.ss-track');
    const slides = [...track.children];
    if (slides.length < 2) return;

    ss.dataset.mode = opts.mode === 'crossfade' ? 'crossfade' : 'slider';
    ss.style.setProperty('--speed', `${opts.speed || 0.5}s`);
    let index = 0;
    let timer = null;

    const show = (i) => {
      index = (i + slides.length) % slides.length;
      if (ss.dataset.mode === 'crossfade') {
        slides.forEach((s, k) => s.classList.toggle('on', k === index));
      } else {
        track.style.transform = `translateX(${-index * 100}%)`;
      }
      // load the next image ahead of time
      const next = slides[(index + 1) % slides.length];
      if (next.loading === 'lazy') next.loading = 'eager';
    };

    const delay = Math.max(1.2, (opts.delay || 2) + (opts.speed || 0.5)) * 1000;
    const start = () => {
      if (opts.play !== 'autoplay' || reduceMotion || timer) return;
      timer = setInterval(() => show(index + 1), delay);
    };
    const stop = () => { clearInterval(timer); timer = null; };

    ss.querySelector('.ss-prev')?.addEventListener('click', (e) => { e.stopPropagation(); stop(); show(index - 1); start(); });
    ss.querySelector('.ss-next')?.addEventListener('click', (e) => { e.stopPropagation(); stop(); show(index + 1); start(); });
    if (opts.play !== 'autoplay') ss.addEventListener('click', () => show(index + 1));

    // swipe
    let x0 = null;
    ss.addEventListener('pointerdown', (e) => { x0 = e.clientX; });
    ss.addEventListener('pointerup', (e) => {
      if (x0 === null) return;
      const dx = e.clientX - x0;
      x0 = null;
      if (Math.abs(dx) > 30) { stop(); show(index + (dx < 0 ? 1 : -1)); start(); }
    });

    show(0);
    // only run while visible
    new IntersectionObserver((entries) => {
      entries.forEach((en) => (en.isIntersecting ? start() : stop()));
    }).observe(ss);
  });

  /* ---------- lightbox ---------- */
  const lb = document.querySelector('.lightbox');
  const all = [...document.querySelectorAll('[data-lightbox]')];
  if (lb && all.length) {
    const img = lb.querySelector('img');
    let items = all;
    let current = 0;
    let opener = null;
    const open = (i) => {
      // only browse the images that exist in the current layout (desktop or phone)
      items = all.filter((el) => getComputedStyle(el).display !== 'none');
      lb.classList.toggle('single', items.length === 1);
      current = (i + items.length) % items.length;
      // the visible <img> of the item (items can hold a desktop and a phone version)
      const source = [...items[current].querySelectorAll('img')].find((im) => im.offsetParent !== null) ||
        items[current].querySelector('img');
      img.src = source.currentSrc || source.src;
      img.alt = source.alt;
      lb.hidden = false;
      document.body.style.overflow = 'hidden';
      lb.querySelector('.lb-close').focus();
    };
    const close = () => {
      lb.hidden = true;
      document.body.style.overflow = '';
      opener?.focus();
    };
    const openFrom = (el) => {
      opener = el;
      open(all.filter((x) => getComputedStyle(x).display !== 'none').indexOf(el));
    };
    all.forEach((el) => {
      el.addEventListener('click', () => openFrom(el));
      el.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openFrom(el); }
      });
    });
    lb.querySelector('.lb-close').addEventListener('click', close);
    lb.querySelector('.lb-prev').addEventListener('click', () => open(current - 1));
    lb.querySelector('.lb-next').addEventListener('click', () => open(current + 1));
    lb.addEventListener('click', (e) => { if (e.target === lb) close(); });
    document.addEventListener('keydown', (e) => {
      if (lb.hidden) return;
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowLeft') open(current - 1);
      if (e.key === 'ArrowRight') open(current + 1);
    });
  }

  /* ---------- phone menu ---------- */
  document.querySelectorAll('.menu-pin').forEach((pin) => {
    const tip = document.getElementById(pin.getAttribute('aria-controls'));
    const set = (openState) => {
      tip.hidden = !openState;
      pin.setAttribute('aria-expanded', String(openState));
    };
    pin.addEventListener('click', (e) => { e.stopPropagation(); set(tip.hidden); });
    document.addEventListener('click', (e) => { if (!tip.contains(e.target)) set(false); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') set(false); });
  });

  /* ---------- scroll-linked movement ---------- */
  const movers = [...document.querySelectorAll('[data-scroll]')].map((el) => ({
    el,
    o: JSON.parse(el.dataset.scroll),
    dy: 0,
  }));
  if (movers.length && !reduceMotion) {
    const tick = () => {
      const vh = window.innerHeight;
      const unit = window.innerWidth >= 768 ? window.innerWidth / 1092 : window.innerWidth / 320;
      movers.forEach((m) => {
        if (getComputedStyle(m.el).display === 'none') return;
        // distance scrolled since the element's top crossed its start line
        const top = m.el.getBoundingClientRect().top - m.dy;
        const startLine = m.o.start === 'bottom' ? vh : 0;
        const travelled = Math.max(0, startLine - top);
        m.dy = Math.min(Math.abs(m.o.dy) * unit, travelled * m.o.speed) * Math.sign(m.o.dy || 1);
        // `translate` composes with the box rotation, so this always moves down the page
        m.el.style.translate = `0 ${m.dy}px`;
      });
    };
    let raf = 0;
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; tick(); }); };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    tick();
  }

  /* ---------- videos: retry autoplay when the browser blocked it ---------- */
  // Safari refuses autoplay in Low Power Mode or with "Never Auto-Play";
  // a play() call inside the first user gesture is still allowed.
  const blocked = new Set();
  const gestures = ['pointerdown', 'touchend', 'keydown', 'click'];
  // a video with data-fallback swaps itself for that animated image when the
  // browser refuses to autoplay it, so it moves without a tap
  const fallback = (v) => {
    if (!v.dataset.fallback || !v.isConnected) return false;
    const img = document.createElement('img');
    img.src = v.dataset.fallback;
    img.alt = v.getAttribute('aria-label') || '';
    img.className = 'vid-fallback';
    v.replaceWith(img);
    blocked.delete(v);
    return true;
  };
  const tryPlay = (v) => {
    v.muted = true;
    const p = v.play();
    if (p && p.then) {
      p.then(() => blocked.delete(v), () => {
        if (fallback(v)) return;
        blocked.add(v);
        gestures.forEach((e) => document.addEventListener(e, retry, { passive: true }));
      });
    }
    // some browsers neither play nor reject: give it a moment, then fall back
    if (v.dataset.fallback) setTimeout(() => { if (v.paused && v.readyState >= 2) fallback(v); }, 2500);
  };
  const retry = () => {
    blocked.forEach(tryPlay);
    if (!blocked.size) gestures.forEach((e) => document.removeEventListener(e, retry));
  };
  const videos = document.querySelectorAll('video[autoplay]');
  videos.forEach(tryPlay);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) videos.forEach((v) => { if (v.paused) tryPlay(v); });
  });
})();
