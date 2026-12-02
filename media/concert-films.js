(() => {
  const stage = document.querySelector('.film-stage');
  const slides = [...stage.querySelectorAll('.film-slide')];
  const count = document.querySelector('.film-count');
  const phone = matchMedia('(max-width: 760px), (pointer: coarse) and (max-height: 520px)');
  let current = 0;
  let visible = false;
  let blocked = false;
  let preferMuted = false;
  let revision = 0;
  let preferredVolume = 1;
  let fadeFrame = 0;
  const appliedVolume = new WeakMap();

  function setVolume(video, value) {
    video.volume = value;
    appliedVolume.set(video, video.volume);
  }

  function fadeIn(video, token) {
    const start = performance.now();
    function advance(now) {
      if (token !== revision || video.paused || video.muted) return;
      const fraction = Math.max(0.001, Math.min(1, (now - start) / 2000));
      setVolume(video, preferredVolume * fraction);
      if (fraction < 1) fadeFrame = requestAnimationFrame(advance);
    }
    fadeFrame = requestAnimationFrame(advance);
  }

  const active = () => slides[current].querySelector('video');

  async function play(gesture = false) {
    cancelAnimationFrame(fadeFrame);
    const token = ++revision;
    if (!visible || document.hidden) return;
    const video = active();
    const src = phone.matches ? video.dataset.mobile : video.dataset.src;
    if (video.getAttribute('src') !== src) video.setAttribute('src', src);
    // WebKit can pause a silent autoplay as soon as its volume rises.
    // Start muted until an interaction permits audible playback.
    blocked = !preferMuted && !gesture && !navigator.userActivation?.hasBeenActive;
    video.muted = preferMuted || blocked;
    setVolume(video, video.muted ? preferredVolume : Math.min(0.001, preferredVolume));
    try {
      await video.play();
      if (token === revision && !video.muted) fadeIn(video, token);
    } catch (error) {
      if (revision !== token || error.name !== 'NotAllowedError') return;
      blocked = true;
      video.muted = true;
      try { await video.play(); } catch { /* The native play control remains available. */ }
    }
  }

  function render() {
    slides.forEach((slide, i) => {
      const offset = (i - current + slides.length) % slides.length;
      const side = ['active', 'next'][offset] || (offset === slides.length - 1 ? 'prev' : 'hidden');
      slide.dataset.side = side;
      slide.inert = side === 'hidden';
      const video = slide.querySelector('video');
      video.controls = i === current;
      video.tabIndex = i === current ? 0 : -1;
      if (i !== current) video.pause();
      if (visible && side !== 'hidden' && !video.poster) video.poster = video.dataset.poster;
      const button = slide.querySelector('button');
      if (visible && (side === 'prev' || side === 'next') && !button.style.backgroundImage) {
        button.style.backgroundImage = 'url("' + video.dataset.poster + '")';
      }
      button.tabIndex = side === 'prev' || side === 'next' ? 0 : -1;
      button.setAttribute('aria-label', video.getAttribute('aria-label'));
    });
    count.textContent = String(current + 1).padStart(2, '0') + ' / ' + String(slides.length).padStart(2, '0');
    play();
  }

  function select(index) {
    current = (index + slides.length) % slides.length;
    render();
  }

  document.querySelectorAll('[data-film-step]').forEach(button => {
    button.addEventListener('click', () => select(current + Number(button.dataset.filmStep)));
  });

  function unlock(event) {
    if (!event.isTrusted || !blocked || !visible || document.hidden) return;
    play(true);
  }
  document.addEventListener('click', unlock, true);
  document.addEventListener('keydown', unlock, true);
  stage.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      select(current + (event.key === 'ArrowLeft' ? -1 : 1));
      active().focus({preventScroll:true});
    }
  });
  slides.forEach((slide, index) => {
    const video = slide.querySelector('video');
    slide.querySelector('button').addEventListener('click', () => select(index));
    video.addEventListener('volumechange', () => {
      if (video !== active() || blocked) return;
      preferMuted = video.muted;
      if (appliedVolume.has(video) && video.volume !== appliedVolume.get(video)) {
        cancelAnimationFrame(fadeFrame);
        preferredVolume = video.volume;
        appliedVolume.set(video, video.volume);
      }
    });
    video.addEventListener('ended', () => {
      if (visible && video === active()) select(current + 1);
    });
  });
  function sync() {
    if (visible && !document.hidden) render();
    else { revision++; cancelAnimationFrame(fadeFrame); active().pause(); }
  }
  new IntersectionObserver(([entry]) => {
    const shouldPlay = entry.intersectionRatio >= (visible ? 0.05 : 0.4);
    if (visible === shouldPlay) return;
    visible = shouldPlay;
    document.body.classList.toggle('films-in-view', visible);
    sync();
  }, {threshold:[0, 0.05, 0.4], rootMargin:'-60px 0px 0px'}).observe(stage);
  const previews = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    slides.forEach(slide => {
      const video = slide.querySelector('video');
      video.poster = video.dataset.poster;
    });
    previews.disconnect();
  }, {rootMargin:'200px'});
  previews.observe(stage);
  document.addEventListener('visibilitychange', sync);
  phone.addEventListener('change', sync);
  render();
})();
