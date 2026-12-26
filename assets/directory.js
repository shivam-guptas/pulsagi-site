(() => {
  const directory = document.querySelector('.directory');
  const search = document.querySelector('input[type="search"]');
  const filters = directory.querySelectorAll('.filters button');
  const cards = directory.querySelectorAll('[data-category]');
  const count = directory.querySelector('.count');
  const empty = document.querySelector('#noResults');
  let category = 'All';

  function update() {
    const query = search.value.trim().toLowerCase();
    let total = 0;
    for (const card of cards) {
      const content = card.dataset.search || card.textContent;
      card.hidden = (category !== 'All' && card.dataset.category !== category)
        || !content.toLowerCase().includes(query);
      if (!card.hidden) total++;
    }
    const label = directory.dataset.label;
    count.textContent = total + ' ' + (total === 1 ? label.slice(0, -1) : label);
    empty.hidden = total !== 0;
  }

  for (const button of filters) {
    button.addEventListener('click', () => {
      category = button.textContent;
      filters.forEach(item => item.setAttribute('aria-pressed', item === button));
      update();
    });
  }
  empty.querySelector('button').addEventListener('click', () => {
    search.value = '';
    filters[0].click();
    search.focus();
  });
  document.addEventListener('keydown', event => {
    if (event.key === '/' && event.target !== search && !event.ctrlKey && !event.metaKey && !event.altKey) {
      event.preventDefault();
      search.focus();
    }
  });
  search.addEventListener('input', update);
  window.addEventListener('pageshow', update);
})();