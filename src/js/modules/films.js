// YouTube films: nothing is requested from YouTube until the visitor presses play.
// Without JS (or with a modifier key) the poster is a normal link to YouTube.
const stop = (film) => {
  film.querySelector('iframe')?.remove();
  film.querySelector('.film_play').hidden = false;
};

export function initFilms(container) {
  const films = [...container.querySelectorAll('[data-film]')];
  films.forEach((film) => {
    film.querySelector('.film_play').addEventListener('click', (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      films.filter((f) => f !== film).forEach(stop); // one film at a time
      const frame = document.createElement('iframe');
      frame.src = `https://www.youtube-nocookie.com/embed/${film.dataset.film}?autoplay=1&rel=0&playsinline=1`;
      frame.title = film.dataset.filmTitle;
      frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
      frame.allowFullscreen = true;
      frame.referrerPolicy = 'strict-origin-when-cross-origin'; // YouTube refuses to play without a referrer
      e.currentTarget.hidden = true;
      film.querySelector('.film_frame').append(frame);
      frame.focus();
    });
  });
}
