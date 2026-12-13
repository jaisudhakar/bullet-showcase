import { TRIMS, inr } from '../data.js';
import { $, toast } from './env.js';
import { choice, onChoice } from './configurator.js';

/** EMI calculator and the test-ride form. No backend: bookings stay in this browser. */
export function initOwn() {
  const options = TRIMS.map((t) => `<option value="${t.id}">${t.name} · ${inr(t.price)}</option>`).join('');
  const emiTrim = $('[data-emi-trim]');
  const bookTrim = $('[data-book-trim]');
  emiTrim.innerHTML = options;
  bookTrim.innerHTML = options;
  emiTrim.value = bookTrim.value = choice.trim;
  onChoice((c) => { emiTrim.value = bookTrim.value = c.trim; calc(); });

  const down = $('[data-emi-down]');
  const months = $('[data-emi-months]');
  const rate = $('[data-emi-rate]');
  const fill = (el) => el.style.setProperty('--p', ((el.value - el.min) / (el.max - el.min)) * 100 + '%');

  function calc() {
    const price = TRIMS.find((t) => t.id === emiTrim.value).price;
    const d = Math.min(+down.value, price - 10000);
    const n = +months.value;
    const r = +rate.value / 1200;
    const loan = price - d;
    const emi = r === 0 ? loan / n : (loan * r * (1 + r) ** n) / ((1 + r) ** n - 1);
    $('[data-emi-down-out]').textContent = inr(d);
    $('[data-emi-months-out]').textContent = `${n}`;
    $('[data-emi-rate-out]').textContent = `${(+rate.value).toFixed(2)}%`;
    $('[data-emi-value]').textContent = inr(emi);
    $('[data-emi-fine]').textContent = `Loan ${inr(loan)} · total interest about ${inr(emi * n - loan)}. A guide, not an offer.`;
    [down, months, rate].forEach(fill);
  }
  [emiTrim, down, months, rate].forEach((el) => el.addEventListener('input', calc));
  calc();

  // Booking
  const form = $('[data-book]');
  const msg = $('[data-book-msg]');
  const date = $('[data-book-date]');
  const tomorrow = new Date(Date.now() + 864e5);
  const iso = (d) => new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
  date.min = iso(tomorrow);
  date.value = iso(tomorrow);

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    let firstBad = null;
    for (const el of form.querySelectorAll('input[required]')) {
      const bad = !el.checkValidity();
      el.setAttribute('aria-invalid', String(bad));
      if (bad && !firstBad) firstBad = el;
    }
    if (firstBad) {
      msg.textContent = firstBad.name === 'phone' ? 'Please check the phone number.' : 'Please fill in your name and day.';
      firstBad.focus();
      return;
    }
    const data = Object.fromEntries(new FormData(form));
    const trim = TRIMS.find((t) => t.id === data.trim).name;
    try {
      const all = JSON.parse(localStorage.getItem('bullet-bookings') || '[]');
      all.push({ ...data, at: new Date().toISOString() });
      localStorage.setItem('bullet-bookings', JSON.stringify(all));
    } catch { /* private mode: fine */ }
    const day = new Date(data.date).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' });
    const trade = data.trade ? ' Bring your old bike and its papers, and we will value it while you ride.' : '';
    msg.textContent = `Done, ${data.name.split(' ')[0]}. A ${trim} is yours to ride on ${day}, ${data.slot.toLowerCase()}. We will call to confirm.${trade}`;
    toast('Test ride booked');
    form.reset();
    date.value = iso(tomorrow);
    bookTrim.value = choice.trim;
  });
}
