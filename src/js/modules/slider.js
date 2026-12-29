import Swiper from 'swiper';
import { A11y, FreeMode, Keyboard, Mousewheel } from 'swiper/modules';
import { reducedMotion } from '../core.js';
import 'swiper/css';

// Carousel: [data-swiper], with optional controls anywhere in the same section:
// [data-swiper-prev] / [data-swiper-next], [data-swiper-progress] (a bar), [data-swiper-video] (pause/play).
// Videos in slides play muted only while they are on screen.
export function initSlider(container) {
  const cleanups = [...container.querySelectorAll('[data-swiper]')].map((el) => {
    const scope = el.closest('section') || el;
    const prev = scope.querySelector('[data-swiper-prev]');
    const next = scope.querySelector('[data-swiper-next]');
    const bar = scope.querySelector('[data-swiper-progress]');
    const sync = (s) => {
      if (prev) prev.disabled = s.isBeginning;
      if (next) next.disabled = s.isEnd;
      if (bar) bar.style.transform = `scaleX(${Math.max(0.12, Math.min(1, s.progress || 0))})`;
    };
    const swiper = new Swiper(el, {
      modules: [A11y, FreeMode, Keyboard, Mousewheel],
      slidesPerView: 'auto',
      spaceBetween: 16,
      grabCursor: true,
      freeMode: { enabled: true, sticky: true, momentumRatio: 0.6 },
      keyboard: { enabled: true, onlyInViewport: true },
      mousewheel: { forceToAxis: true },
      a11y: { slideRole: null },
      speed: reducedMotion ? 0 : 900,
      on: { init: sync, progress: sync, resize: sync },
    });
    prev?.addEventListener('click', () => swiper.slidePrev());
    next?.addEventListener('click', () => swiper.slideNext());
    return () => swiper.destroy(true, true);
  });

  container.querySelectorAll('[data-swiper]').forEach((el) => {
    const videos = [...el.querySelectorAll('video')];
    if (!videos.length) return;
    const toggle = (el.closest('section') || el).querySelector('[data-swiper-video]');
    const visible = new Set();
    let paused = reducedMotion;
    const apply = () => {
      videos.forEach((v) => (!paused && visible.has(v) ? v.play().catch(() => {}) : v.pause()));
      if (toggle) toggle.textContent = paused ? 'Play videos' : 'Pause videos';
    };
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => (e.isIntersecting ? visible.add(e.target) : visible.delete(e.target)));
      apply();
    }, { threshold: 0.5 });
    videos.forEach((v) => io.observe(v));
    if (toggle) {
      toggle.hidden = false;
      toggle.addEventListener('click', () => { paused = !paused; apply(); });
    }
    apply();
    cleanups.push(() => io.disconnect());
  });
  return () => cleanups.forEach((fn) => fn());
}
