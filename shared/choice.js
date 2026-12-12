export const GLOW_AFTER_MS = 3000;

let glowTimer = null;

// Two cards: the right one glows after GLOW_AFTER_MS, a wrong tap only wiggles (no sound), a right tap calls onRight once.
export function showChoices(box, cards, { onRight, glowAfterMs = GLOW_AFTER_MS }) {
  clearTimeout(glowTimer);
  box.innerHTML = cards.map((c, i) => `<button class="ch" data-i="${i}" data-right="${c.right ? 1 : 0}" aria-label="${c.aria || c.label}">${c.label}</button>`).join('');
  const right = box.querySelector('[data-right="1"]');
  let done = false;
  glowTimer = setTimeout(() => { if (!done) right.classList.add('glow'); }, glowAfterMs);
  box.onclick = (e) => {
    const b = e.target.closest('.ch');
    if (!b || done) return;
    if (b === right) {
      done = true;
      clearTimeout(glowTimer);
      b.classList.remove('glow');
      b.classList.add('right');
      celebrate();
      onRight();
    } else {
      b.classList.remove('wig');
      void b.offsetWidth;
      b.classList.add('wig');
    }
  };
}

export function stopChoices() { clearTimeout(glowTimer); }

export function celebrate() {
  let c = document.querySelector('.cele');
  if (!c) { c = document.createElement('div'); c.className = 'cele'; c.setAttribute('aria-hidden', 'true'); document.body.appendChild(c); }
  c.innerHTML = '';
  for (let i = 0; i < 12; i++) {
    const x = document.createElement('i');
    x.textContent = ['🌼', '🌸', '⭐'][i % 3];
    x.style.left = `${5 + ((i * 37) % 88)}%`;
    x.style.animationDelay = `${(i % 4) * 0.1}s`;
    c.appendChild(x);
  }
  setTimeout(() => { c.innerHTML = ''; }, 2200);
}
