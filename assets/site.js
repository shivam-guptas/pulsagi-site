(() => {
  // Web servers resolve directory links automatically. Open the file explicitly on disk.
  if (location.protocol === 'file:') {
    for (const link of document.querySelectorAll('a[href]')) {
      if (link.protocol === 'file:' && link.pathname.endsWith('/')) {
        link.pathname += 'index.html';
      }
    }
  }

  // Keep a local cover available when a remote photo cannot load.
  const cover = document.querySelector('.article-hero-media img[src^="https://"]');
  if (cover) {
    const fallback = () => {
      if (cover.naturalWidth) return;
      const art = document.createElement('img');
      art.alt = '';
      art.src = '../assets/images/orbit.webp';
      cover.closest('a').replaceWith(art);
    };
    if (cover.complete) fallback();
    else cover.addEventListener('error', fallback, { once: true });
  }

  const nav = document.querySelector('.site-nav');
  const toggle = nav.querySelector('.menu-button');
  const closeMenu = () => toggle.setAttribute('aria-expanded', 'false');
  toggle.addEventListener('click', () => {
    toggle.setAttribute('aria-expanded', toggle.getAttribute('aria-expanded') !== 'true');
  });
  document.addEventListener('click', event => {
    if (!toggle.contains(event.target)) closeMenu();
  });
  nav.addEventListener('focusout', event => {
    if (!nav.contains(event.relatedTarget)) closeMenu();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
      closeMenu();
      toggle.focus();
    }
  });
  document.querySelectorAll('[data-chat-link]').forEach(link => {
    link.addEventListener('click', () => {
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({
        event: 'chat_link_click',
        destination_url: link.href,
        link_source: link.dataset.chatLink,
        link_text: link.textContent.trim(),
        page_location: location.href
      });
    });
  });
})();
const showcase = document.querySelector('.showcase');
if (showcase) {
  const slides = showcase.querySelectorAll('img');
  const controls = showcase.querySelectorAll('.slides button');
  controls.forEach((button, index) => {
    button.addEventListener('click', () => {
      slides.forEach((slide, i) => { slide.hidden = i !== index; });
      controls.forEach(item => item.setAttribute('aria-pressed', item === button));
    });
  });
}
