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
    // Infinite loop: one hidden copy of the set on each side; after scrolling settles
    // into a copy, jump without animation to the same slide in the real set.
    const count = slides.length;
    const copy = slide => {
      const clone = slide.cloneNode(true);
      clone.setAttribute('aria-hidden', 'true');
      clone.removeAttribute('aria-roledescription');
      clone.removeAttribute('aria-label');
      for (const node of clone.querySelectorAll('a, button')) node.tabIndex = -1;
      for (const node of clone.querySelectorAll('[fetchpriority]')) node.removeAttribute('fetchpriority');
      for (const node of clone.querySelectorAll('img')) node.loading = 'lazy';
      return clone;
    };
    track.prepend(...slides.map(copy));
    track.append(...slides.map(copy));
    const all = [...track.children];
    let position = count;
    let playing = !reduceMotion;
    let timer = 0;
    let settleTimer = 0;
    const leftOf = at => all[at].offsetLeft - (track.clientWidth - all[at].offsetWidth) / 2;
    const mark = () => {
      all.forEach((slide, at) => slide.classList.toggle('is-current', at === position));
      indexLabel.textContent = String((position % count) + 1);
    };
    const go = (at, smooth) => {
      position = at;
      track.scrollTo({ left: leftOf(at), behavior: smooth && !reduceMotion ? 'smooth' : 'auto' });
      mark();
    };
    const nearest = () => {
      const center = track.scrollLeft + track.clientWidth / 2;
      let best = position;
      let distance = Infinity;
      all.forEach((slide, at) => {
        const gap = Math.abs(slide.offsetLeft + slide.offsetWidth / 2 - center);
        if (gap < distance) { distance = gap; best = at; }
      });
      return best;
    };
    const settle = () => {
      const at = nearest();
      if (at < count) go(at + count, false);
      else if (at >= count * 2) go(at - count, false);
      else if (at !== position) { position = at; mark(); }
    };
    const show = at => go(at, true);
    const schedule = () => {
      clearTimeout(timer);
      if (playing) timer = setTimeout(() => { show(position + 1); schedule(); }, carouselDelay);
    };
    const setPlaying = value => {
      playing = value;
      toggle.setAttribute('aria-label', playing ? '자동 넘김 멈춤' : '자동 넘김 시작');
      toggle.firstElementChild.textContent = playing ? '❚❚' : '▶';
      schedule();
    };
    track.addEventListener('scroll', () => {
      clearTimeout(settleTimer);
      settleTimer = setTimeout(settle, 140);
    }, { passive: true });
    // A click on a side banner brings it to the centre instead of following its link.
    track.addEventListener('click', event => {
      const slide = event.target.closest('.hero-slide');
      const at = all.indexOf(slide);
      if (at < 0 || at === position) return;
      event.preventDefault();
      show(at);
      schedule();
    });
    addEventListener('resize', () => go(position, false));
    controls.querySelector('[data-carousel-prev]').addEventListener('click', () => { show(position - 1); schedule(); });
    controls.querySelector('[data-carousel-next]').addEventListener('click', () => { show(position + 1); schedule(); });
    carousel.classList.add('is-looping');
    go(position, false);
    toggle.addEventListener('click', () => setPlaying(!playing));
    carousel.addEventListener('pointerenter', () => clearTimeout(timer));
    carousel.addEventListener('pointerleave', schedule);
    carousel.addEventListener('focusin', () => clearTimeout(timer));
    carousel.addEventListener('focusout', schedule);
    setPlaying(playing);
  }

  // Keep the review loop at a steady reading speed whatever the number of cards.
  const marqueeSpeed = 40;
  for (const marquee of document.querySelectorAll('[data-marquee]')) {
    const track = marquee.firstElementChild;
    const set = track && track.firstElementChild;
    if (!set) continue;
    const pace = () => { track.style.animationDuration = Math.max(20, set.offsetWidth / marqueeSpeed) + 's'; };
    pace();
    addEventListener('resize', pace);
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
