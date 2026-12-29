(() => {
  const carousel = document.querySelector('.product-showcase');
  if (!carousel) return;

  const slides = Array.from(carousel.querySelectorAll('.product-showcase-slide'));
  const controls = carousel.querySelector('.product-showcase-controls');
  const buttons = Array.from(carousel.querySelectorAll('[data-preview]'));
  const rotation = carousel.querySelector('.showcase-rotation-button');
  const status = carousel.querySelector('.showcase-sr-status');
  if (slides.length < 2 || buttons.length !== slides.length || !controls || !rotation || !status) return;

  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const hover = matchMedia('(hover: hover) and (pointer: fine)');
  let active = 0;
  let playing = !motion.matches;
  let inView = !('IntersectionObserver' in window);
  let hovered = false;
  let timer = null;

  function show(index, announce = false) {
    active = index;
    slides.forEach((slide, i) => {
      const selected = i === index;
      slide.classList.toggle('is-active', selected);
      slide.setAttribute('aria-hidden', String(!selected));
      slide.inert = !selected;
    });
    buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
    if (announce) status.textContent = slides[index].getAttribute('aria-label');
  }

  function schedule() {
    clearTimeout(timer);
    timer = null;
    if (!playing || !inView || document.hidden || hovered) return;
    const duration = Number(slides[active].dataset.duration) || 8000;
    timer = setTimeout(() => {
      show((active + 1) % slides.length);
      schedule();
    }, duration);
  }

  function setPlaying(value) {
    playing = value;
    rotation.dataset.playing = String(value);
    rotation.title = value ? 'Pause rotation' : 'Start rotation';
    rotation.setAttribute('aria-label', value ? 'Pause product preview rotation' : 'Start product preview rotation');
    schedule();
  }

  // Reveal the interactive controls only once JavaScript has initialized.
  carousel.classList.add('is-enhanced');
  slides.forEach(slide => { slide.hidden = false; });
  show(0);
  setPlaying(playing);
  controls.hidden = false;

  buttons.forEach((button, i) => button.addEventListener('click', () => {
    setPlaying(false);
    show(i, true);
  }));
  rotation.addEventListener('click', () => setPlaying(!playing));

  // A manual choice or keyboard focus pauses rotation; Play explicitly resumes it.
  carousel.addEventListener('focusin', event => {
    if (event.relatedTarget && carousel.contains(event.relatedTarget)) return;
    // Pointer focus on the rotation control must not invert the requested action.
    if (event.target === rotation && !rotation.matches(':focus-visible')) return;
    setPlaying(false);
  });
  carousel.addEventListener('pointerenter', () => {
    if (!hover.matches) return;
    hovered = true;
    schedule();
  });
  carousel.addEventListener('pointerleave', () => {
    hovered = false;
    schedule();
  });
  document.addEventListener('visibilitychange', schedule);
  motion.addEventListener('change', event => {
    if (event.matches) setPlaying(false);
  });
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      inView = entries.some(entry => entry.isIntersecting);
      schedule();
    }, { threshold: 0.15 });
    observer.observe(carousel);
  }
})();
