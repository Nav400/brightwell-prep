function choose(buttons, notes, onChange) {
  buttons.forEach((button) => {
    button.addEventListener('click', () => {
      const key = button.dataset.answer || button.dataset.skill;
      buttons.forEach((b) => b.setAttribute('aria-pressed', String(b === button)));
      notes.forEach((n) => n.classList.toggle('on', n.dataset.note === key));
      if (onChange) onChange(key);
    });
  });
}

const all = (selector) => [...document.querySelectorAll(selector)];
const map = document.querySelector('.map');

choose(all('.answers button'), all('#answer-notes .note'));
choose(all('.skills button'), all('#skill-notes .note'), (skill) => { map.dataset.skill = skill; });

const EASE = 'cubic-bezier(.2, .7, .2, 1)';
const DURATION = 650;

const up = [{ opacity: 0, transform: 'translateY(28px)' }, { opacity: 1, transform: 'none' }];
const fromX = (x) => [{ opacity: 0, transform: `translateX(${x}px)` }, { opacity: 1, transform: 'none' }];
const wipe = [{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }];

const movements = {
  up: (el) => [[el, up, Number(el.dataset.delay || 0)]],
  left: (el) => [[el, fromX(-36), 0]],
  right: (el) => [[el, fromX(36), 250]],
  rows: (el) => [...el.children].map((row, i) => [row, wipe, i * 110]),
  days: (el) => [...el.children].map((day, i) => [day, up, i * 70]),
};

// The pen loop runs 410 degrees, so its overshoot is a second path wiped after the first 360.
const PEN_START = -132;
const PEN_LOOP = 360;
const PEN_TOTAL = 414;

function sweep(from, to) {
  const steps = 36;
  const corners = 24;
  return Array.from({ length: steps + 1 }, (_, step) => {
    const reached = Math.min(Math.max((step / steps) * PEN_TOTAL, from), to);
    const points = ['50% 50%'];
    for (let i = 0; i <= corners; i += 1) {
      const turn = Math.min(from + ((to - from) * i) / corners, reached);
      const angle = ((PEN_START + turn) * Math.PI) / 180;
      points.push(`${(50 + 90 * Math.cos(angle)).toFixed(2)}% ${(50 + 90 * Math.sin(angle)).toFixed(2)}%`);
    }
    return { clipPath: `polygon(${points.join(',')})` };
  });
}

function drawPen(statement) {
  const [loop, tail] = statement.querySelectorAll('.pen');
  if (!loop) return;
  const timing = { duration: DURATION, delay: 450, easing: EASE, fill: 'backwards' };
  loop.animate(sweep(0, PEN_LOOP), timing);
  tail.animate(sweep(PEN_LOOP, PEN_TOTAL), timing);
}

function setUpReveals() {
  const still = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (still.matches || !('IntersectionObserver' in window) || !Element.prototype.animate) return;

  const waiting = new Map();

  const show = (el, animate) => {
    const parts = waiting.get(el);
    if (!parts) return;
    waiting.delete(el);
    observer.unobserve(el);
    parts.forEach(([part, frames, delay]) => {
      part.classList.remove('waiting');
      if (animate) part.animate(frames, { duration: DURATION, delay, easing: EASE, fill: 'backwards' });
    });
    if (animate) drawPen(el);
  };

  const showPassed = (limit) => {
    [...waiting.keys()].forEach((el) => {
      if (el.getBoundingClientRect().top < limit) show(el, false);
    });
  };

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => { if (entry.isIntersecting) show(entry.target, true); });
    [...waiting.keys()].forEach((el) => {
      if (el.getBoundingClientRect().bottom < 0) show(el, false);
    });
  }, { rootMargin: '0px 0px -10% 0px' });

  all('[data-reveal]').forEach((el) => {
    if (el.getBoundingClientRect().top <= window.innerHeight) return;
    const parts = movements[el.dataset.reveal](el);
    parts.forEach(([part]) => part.classList.add('waiting'));
    waiting.set(el, parts);
    observer.observe(el);
  });

  const showTarget = (hash) => {
    const target = hash.length > 1 && document.getElementById(hash.slice(1));
    if (target) showPassed(target.getBoundingClientRect().top + window.innerHeight);
  };

  showTarget(window.location.hash);
  window.addEventListener('hashchange', () => showTarget(window.location.hash));
  all('a[href^="#"]').forEach((link) => link.addEventListener('click', () => showTarget(link.hash)));

  document.addEventListener('focusin', (event) => {
    const el = event.target.closest('[data-reveal]');
    if (el) show(el, false);
  });

  const showAll = () => showPassed(Infinity);
  window.addEventListener('beforeprint', showAll);
  still.addEventListener('change', showAll);
}

setUpReveals();
