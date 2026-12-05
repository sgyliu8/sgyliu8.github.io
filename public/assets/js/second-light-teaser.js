// Homepage teaser for Second Light: ten real photographs of one part, one per lighting setup.
// The light sweeps on its own while visible; moving the pointer across the photo takes over.
(() => {
  const root = document.querySelector('[data-sl-teaser]');
  if (!root) return;
  const canvas = root.querySelector('canvas');
  const sun = root.querySelector('.sl-teaser-sun');
  const base = root.dataset.base;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const g = canvas.getContext('2d');
  let images = null;
  let visible = false;
  let manualUntil = 0;
  let light = 5;
  let started = 0;
  let loading = false;
  let pending = false;

  function run() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(tick);
  }

  function draw() {
    const a = Math.min(9, Math.floor(light) - 1);
    const t = a === 9 ? 0 : light - 1 - a;
    g.globalAlpha = 1;
    g.drawImage(images[a], 0, 0, canvas.width, canvas.height);
    if (t > 0.01) {
      g.globalAlpha = t;
      g.drawImage(images[a + 1], 0, 0, canvas.width, canvas.height);
    }
    sun.style.left = `${((light - 1) / 9) * 100}%`;
  }

  function tick(now) {
    pending = false;
    if (!visible || document.hidden) return;
    if (!reduce.matches && now > manualUntil) {
      if (!started) {
        // Resume the sweep from wherever the pointer left the light.
        const phase = Math.acos(Math.max(-1, Math.min(1, (5.5 - light) / 4.5)));
        started = now - (phase / (2 * Math.PI)) * 9000;
      }
      light = 5.5 - 4.5 * Math.cos(((now - started) / 9000) * 2 * Math.PI);
    }
    draw();
    run();
  }

  function load() {
    if (loading) return;
    loading = true;
    const jobs = Array.from({ length: 10 }, (_, i) => new Promise((resolve, reject) => {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = `${base}${i + 1}.webp`;
    }));
    Promise.all(jobs).then((loaded) => {
      images = loaded;
      canvas.width = canvas.height = loaded[0].naturalWidth;
      root.classList.add('is-live');
      if (visible) run();
    }).catch(() => {
      loading = false;
    });
  }

  new IntersectionObserver((entries) => {
    const wasVisible = visible;
    visible = entries[0].isIntersecting;
    if (visible && !images) load();
    if (visible && !wasVisible && images) run();
  }, { rootMargin: '200px 0px' }).observe(root);

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && visible && images) run();
  });

  root.addEventListener('pointermove', (event) => {
    if (!images) return;
    const box = root.getBoundingClientRect();
    light = Math.max(1, Math.min(10, 1 + ((event.clientX - box.left) / box.width) * 9));
    manualUntil = performance.now() + 2500;
    started = 0;
    if (reduce.matches) draw();
  });
})();
