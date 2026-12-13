export const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
export const isTouch = window.matchMedia('(hover: none), (pointer: coarse)').matches;

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;

let toastTimer;
export function toast(msg) {
  const el = $('[data-toast]');
  el.textContent = msg;
  el.classList.add('is-on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('is-on'), 3800);
}

/** Arrow-key navigation for a group of role="radio" buttons. */
export function radioGroup(container, items, onPick, initial) {
  container.innerHTML = '';
  const buttons = items.map((item, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('role', 'radio');
    b.dataset.id = item.id;
    b.addEventListener('click', () => pick(item.id, true));
    container.appendChild(b);
    return b;
  });
  function pick(id, user) {
    buttons.forEach((b) => {
      const on = b.dataset.id === id;
      b.setAttribute('aria-checked', String(on));
      b.tabIndex = on ? 0 : -1;
    });
    onPick(id, user);
  }
  container.addEventListener('keydown', (e) => {
    const keys = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
    if (!(e.key in keys)) return;
    e.preventDefault();
    const cur = buttons.findIndex((b) => b.getAttribute('aria-checked') === 'true');
    const next = (cur + keys[e.key] + buttons.length) % buttons.length;
    buttons[next].focus();
    pick(buttons[next].dataset.id, true);
  });
  pick(initial ?? items[0].id, false);
  return { buttons, pick };
}
