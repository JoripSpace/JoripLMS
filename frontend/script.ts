// Progressive enhancement only: every control below also works as a link, scroll area or form without JavaScript.
export const script = `(() => {
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const carouselDelay = 5000;

  for (const carousel of document.querySelectorAll('[data-carousel]')) {
    const track = carousel.querySelector('[data-carousel-track]');
    const controls = carousel.querySelector('[data-carousel-controls]');
    const slides = track ? [...track.children] : [];
    if (!track || !controls || slides.length < 2) continue;
    controls.hidden = false;
    const indexLabel = controls.querySelector('[data-carousel-index]');
    const toggle = controls.querySelector('[data-carousel-toggle]');
    let index = 0;
    let playing = !reduceMotion;
    let timer = 0;
    const show = next => {
      index = (next + slides.length) % slides.length;
      track.scrollTo({ left: index * track.clientWidth, behavior: reduceMotion ? 'auto' : 'smooth' });
    };
    const schedule = () => {
      clearTimeout(timer);
      if (playing) timer = setTimeout(() => { show(index + 1); schedule(); }, carouselDelay);
    };
    const setPlaying = value => {
      playing = value;
      toggle.setAttribute('aria-label', playing ? '자동 넘김 멈춤' : '자동 넘김 시작');
      toggle.firstElementChild.textContent = playing ? '❚❚' : '▶';
      schedule();
    };
    track.addEventListener('scroll', () => {
      const current = Math.round(track.scrollLeft / Math.max(1, track.clientWidth));
      if (current !== index) index = Math.min(slides.length - 1, Math.max(0, current));
      indexLabel.textContent = String(index + 1);
    }, { passive: true });
    controls.querySelector('[data-carousel-prev]').addEventListener('click', () => { show(index - 1); schedule(); });
    controls.querySelector('[data-carousel-next]').addEventListener('click', () => { show(index + 1); schedule(); });
    toggle.addEventListener('click', () => setPlaying(!playing));
    carousel.addEventListener('pointerenter', () => clearTimeout(timer));
    carousel.addEventListener('pointerleave', schedule);
    carousel.addEventListener('focusin', () => clearTimeout(timer));
    carousel.addEventListener('focusout', schedule);
    setPlaying(playing);
  }

  for (const rail of document.querySelectorAll('[data-rail]')) {
    const tools = rail.parentElement.querySelector('.rail-tools');
    const previous = tools && tools.querySelector('[data-rail-prev]');
    const next = tools && tools.querySelector('[data-rail-next]');
    if (!previous || !next) continue;
    const update = () => {
      const scrollable = rail.scrollWidth > rail.clientWidth + 4;
      previous.hidden = next.hidden = !scrollable;
      previous.disabled = rail.scrollLeft <= 4;
      next.disabled = rail.scrollLeft + rail.clientWidth >= rail.scrollWidth - 4;
    };
    const step = direction => rail.scrollBy({ left: direction * rail.clientWidth * .9, behavior: reduceMotion ? 'auto' : 'smooth' });
    previous.addEventListener('click', () => step(-1));
    next.addEventListener('click', () => step(1));
    rail.addEventListener('scroll', update, { passive: true });
    addEventListener('resize', update);
    update();
  }

  document.addEventListener('submit', async event => {
    const form = event.target;
    if (!(form instanceof HTMLFormElement) || !form.matches('[data-wishlist]')) return;
    event.preventDefault();
    const button = form.querySelector('button');
    const field = form.querySelector('input[name="wishlisted"]');
    button.disabled = true;
    try {
      const response = await fetch(form.action, { method: 'POST', body: new URLSearchParams(new FormData(form)), headers: { Accept: 'application/json' } });
      const result = await response.json().catch(() => ({}));
      if (response.status === 401 && result.login) { location.href = result.login; return; }
      if (!response.ok || !result.data) throw new Error('wishlist');
      const on = result.data.wishlisted;
      const slug = form.action;
      for (const other of document.querySelectorAll('form[data-wishlist]')) {
        if (other.action !== slug) continue;
        other.querySelector('input[name="wishlisted"]').value = on ? '0' : '1';
        const otherButton = other.querySelector('button');
        otherButton.setAttribute('aria-pressed', String(on));
        otherButton.setAttribute('aria-label', on ? '찜 해제' : '찜하기');
        const text = other.querySelector('.wish-text');
        if (text) text.textContent = on ? '찜한 강의' : '찜하기';
        const count = other.querySelector('[data-wish-count]');
        if (count) count.textContent = String(result.data.count);
      }
    } catch {
      field.form.submit();
    } finally {
      button.disabled = false;
    }
  });
})();
`;
