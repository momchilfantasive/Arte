import { ScrollTrigger } from '../core.js';

// Journal listing: topic filter + "show more". Without JS every article is simply listed.
const STEP = 12;
export function initJournal(container) {
  const grid = container.querySelector('[data-journal]');
  if (!grid) return;
  const cards = [...grid.children];
  const filter = container.querySelector('[data-journal-filter]');
  const more = container.querySelector('[data-journal-more]');
  const count = container.querySelector('[data-journal-count]');
  const chips = [...filter.querySelectorAll('[data-topic]')];
  let topic = '';
  let shown = STEP + 1; // one lead article + a full grid
  const render = () => {
    const match = cards.filter((c) => !topic || c.dataset.topic === topic);
    cards.forEach((c) => (c.hidden = !match.slice(0, shown).includes(c)));
    chips.forEach((b) => b.setAttribute('aria-pressed', b.dataset.topic === topic));
    more.hidden = match.length <= shown;
    count.textContent = `${Math.min(shown, match.length)} of ${match.length} articles`;
    ScrollTrigger.refresh();
  };
  chips.forEach((b) => b.addEventListener('click', () => { topic = b.dataset.topic; shown = STEP + 1; render(); }));
  more.addEventListener('click', () => {
    const first = cards.filter((c) => !topic || c.dataset.topic === topic)[shown];
    shown += STEP;
    render();
    first?.focus({ preventScroll: true });
  });
  filter.hidden = false;
  render();
}
