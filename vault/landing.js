/* Public marketing page. All examples use fixed sample data. */
(() => {
  "use strict";
  // Keep the illustration mounted, switching only the visible text layers.
  const choices = Array.from(document.querySelectorAll('[data-example]'));
  const artwork = document.querySelector('#situation .now');
  const resultNames = [
    "Pulsagi Vault sample result for electricity. Electricity account, Login password, •••• •••• ••••.",
    "Pulsagi Vault sample result for insurance. Health insurance, Member ID, HLT 735 291 64.",
    "Pulsagi Vault sample result for frequent flyer. Frequent flyer number, Skyway Rewards, SW 482 916 305.",
    "Pulsagi Vault sample result for guest. Guest Wi-Fi, Network password, •••• •••• ••••."
  ];
  const layers = choices.map((_, i) => document.querySelectorAll('#situation [data-for="' + i + '"]'));
  let current = 0;
  choices.forEach((button, index) => {
    button.addEventListener('click', () => {
      if (index === current) return;
      choices[current].setAttribute('aria-pressed', 'false');
      button.setAttribute('aria-pressed', 'true');
      layers[current].forEach(node => node.setAttribute('aria-hidden', 'true'));
      layers[index].forEach(node => node.setAttribute('aria-hidden', 'false'));
      artwork.setAttribute('aria-label', resultNames[index]);
      current = index;
    });
  });

  const invite = document.querySelector('dialog');
  const statusText = document.getElementById('copy-status');
  const address = document.getElementById('address');

  document.querySelectorAll('[data-invite]').forEach(button => {
    button.addEventListener('click', () => invite.showModal());
  });
  invite.querySelector('.close').addEventListener('click', () => invite.close());
  invite.addEventListener('close', () => {
    statusText.textContent = '';
    invite.scrollTop = 0;
  });
  invite.addEventListener('click', event => {
    if (event.target !== invite) return;
    const bounds = invite.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right ||
        event.clientY < bounds.top || event.clientY > bounds.bottom) invite.close();
  });
  invite.querySelector('.copy-address').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(address.textContent);
      if (invite.open) statusText.textContent = 'Email address copied.';
    } catch {
      if (!invite.open) return;
      const range = document.createRange();
      range.selectNodeContents(address);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      statusText.textContent = 'Select the address and copy it manually.';
    }
  });
})();
