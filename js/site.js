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

function setUpQuotes() {
  const track = document.querySelector('.track');
  if (!track) return;
  const controls = document.querySelector('.controls');
  const status = controls.querySelector('[role="status"]');
  const dotRow = controls.querySelector('.dots');
  const cards = [...track.children];
  const count = cards.length;
  let front = 0;

  const placeOf = (i) => {
    const ahead = (i - front + count) % count;
    return ahead > count / 2 ? ahead - count : ahead;
  };

  const dots = cards.map((_, i) => {
    const dot = document.createElement('button');
    dot.type = 'button';
    dot.setAttribute('aria-label', `Quote ${i + 1}`);
    dot.addEventListener('click', () => show(i));
    dotRow.append(dot);
    return dot;
  });

  function arrange() {
    cards.forEach((card, i) => {
      const at = placeOf(i);
      card.style.setProperty('--at', at);
      card.classList.toggle('front', at === 0);
      card.classList.toggle('away', Math.abs(at) > 1);
      card.setAttribute('aria-hidden', String(at !== 0));
      if (at === 0) dots[i].setAttribute('aria-current', 'true');
      else dots[i].removeAttribute('aria-current');
    });
  }

  function show(i) {
    front = (i + count) % count;
    arrange();
    status.textContent = `Quote ${front + 1} of ${count}`;
  }

  controls.querySelectorAll('[data-step]').forEach((button) => {
    button.addEventListener('click', () => show(front + Number(button.dataset.step)));
  });
  cards.forEach((card, i) => card.addEventListener('click', () => { if (i !== front) show(i); }));
  track.addEventListener('keydown', (event) => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!step) return;
    event.preventDefault();
    show(front + step);
  });

  let startX = null;
  const letGo = (event) => {
    if (startX === null) return;
    const moved = event.clientX - startX;
    startX = null;
    track.classList.remove('dragging');
    track.style.removeProperty('--drag');
    if (event.type === 'pointerup' && Math.abs(moved) > 40) show(front + (moved < 0 ? 1 : -1));
  };
  track.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'mouse' || !event.isPrimary) return;
    startX = event.clientX;
  });
  window.addEventListener('pointermove', (event) => {
    if (startX === null) return;
    track.classList.add('dragging');
    track.style.setProperty('--drag', `${event.clientX - startX}px`);
  });
  window.addEventListener('pointerup', letGo);
  window.addEventListener('pointercancel', letGo);

  track.classList.add('deck');
  controls.hidden = false;
  arrange();
}

setUpQuotes();

const EASE = 'cubic-bezier(.2, .7, .2, 1)';
const DURATION = 650;

const up = [{ opacity: 0, transform: 'translateY(28px)' }, { opacity: 1, transform: 'none' }];
const wipe = [{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }];

const movements = {
  up: (el) => [[el, up, Number(el.dataset.delay || 0)]],
  rows: (el) => [...el.children].map((row, i) => [row, wipe, i * 110]),
  days: (el) => [...el.children].map((day, i) => [day, up, i * 70]),
};

const draw = [{ strokeDasharray: '1 2', strokeDashoffset: 1.02 }, { strokeDasharray: '1 2', strokeDashoffset: 0 }];

function drawPen(line) {
  line.classList.remove('undrawn');
  line.animate(draw, { duration: 700, delay: 450, easing: 'ease-in-out', fill: 'backwards' });
}

function setUpPens() {
  const lines = all('.score path, .free path');
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      observer.unobserve(entry.target);
      drawPen(entry.target.querySelector('path'));
    });
  }, { threshold: 0.9, rootMargin: '0px 0px -5% 0px' });

  lines.forEach((line) => {
    line.classList.add('undrawn');
    observer.observe(line.ownerSVGElement);
  });
  return () => {
    observer.disconnect();
    lines.forEach((line) => line.classList.remove('undrawn'));
  };
}

function splitWords(paragraph) {
  const words = [];
  [...paragraph.childNodes].forEach((node) => {
    if (node.nodeType !== Node.TEXT_NODE) return;
    const pieces = node.textContent.split(/(\s+)/).filter(Boolean).map((piece) => {
      if (!piece.trim()) return document.createTextNode(piece);
      const word = document.createElement('span');
      word.className = 'word';
      word.textContent = piece;
      words.push(word);
      return word;
    });
    node.replaceWith(...pieces);
  });
  return words;
}

function joinWords(paragraph, words) {
  words.forEach((word) => word.replaceWith(word.textContent));
  paragraph.normalize();
}

// The phrase grows as far as the space beside its line allows, and every other word moves out of its way.
function swell(phrase) {
  const paragraph = phrase.parentElement;
  const words = splitWords(paragraph);
  const box = phrase.getBoundingClientRect();
  const middle = (box.top + box.bottom) / 2;
  const spots = words.map((word) => {
    const r = word.getBoundingClientRect();
    return { word, left: r.left, right: r.right, x: (r.left + r.right) / 2, y: (r.top + r.bottom) / 2 };
  });
  const line = spots.filter((s) => Math.abs(s.y - middle) < box.height / 2);

  const photo = document.querySelector('.portrait').getBoundingClientRect();
  const score = document.querySelector('.score').getBoundingClientRect();
  const leftEdge = photo.right < box.left && photo.bottom > box.top ? photo.right + 16 : 6;
  const rightEdge = score.left > box.right && score.bottom > box.top ? score.left - 16 : window.innerWidth - 10;
  const leftRoom = Math.max(0, Math.min(box.left, ...line.map((s) => s.left)) - leftEdge);
  const rightRoom = Math.max(0, rightEdge - Math.max(box.right, ...line.map((s) => s.right)));

  const growth = Math.min(box.width * 0.42, leftRoom + rightRoom);
  const pushLeft = Math.min(leftRoom, Math.max(growth / 2, growth - rightRoom));
  const pushRight = growth - pushLeft;
  const scale = 1 + growth / box.width;
  const lift = (box.height * (scale - 1)) / 2 + 3;
  const lineHeight = parseFloat(getComputedStyle(paragraph).lineHeight);

  const moveTo = (transform) => [
    { transform: 'none', easing: 'cubic-bezier(.3, 0, .2, 1)' },
    { transform, offset: 0.36 },
    { transform, offset: 0.56, easing: 'cubic-bezier(.4, 0, .2, 1)' },
    { transform: 'none' },
  ];
  const timing = { duration: 1500, delay: 700 };

  spots.forEach(({ word, x, y }) => {
    const rows = Math.round((y - middle) / lineHeight);
    let move;
    if (rows === 0) {
      move = `translateX(${x < box.left ? -pushLeft : pushRight}px)`;
    } else {
      const aside = Math.max(0, box.left - x, x - box.right) / box.width;
      const near = Math.exp(-aside * aside) * 0.6 ** (Math.abs(rows) - 1);
      move = `translateY(${Math.sign(rows) * lift * near}px)`;
    }
    word.animate(moveTo(move), timing);
  });

  phrase.style.transformOrigin = `${growth ? (pushLeft / growth) * 100 : 50}% 50%`;
  const swelling = phrase.animate(moveTo(`scale(${scale})`), timing);
  const settle = () => {
    joinWords(paragraph, words);
    phrase.removeAttribute('style');
  };
  swelling.finished.then(settle, settle);
}

function setUpSwell() {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      observer.unobserve(entry.target);
      swell(entry.target);
    });
  }, { threshold: 0.8, rootMargin: '0px 0px -12% 0px' });
  observer.observe(document.querySelector('.marked'));
}

function setUpReveals() {
  const still = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (still.matches || !('IntersectionObserver' in window) || !Element.prototype.animate) return;

  const waiting = new Map();
  const finishPens = setUpPens();
  setUpSwell();

  const show = (el, animate) => {
    const parts = waiting.get(el);
    if (!parts) return;
    waiting.delete(el);
    observer.unobserve(el);
    parts.forEach(([part, frames, delay]) => {
      part.classList.remove('waiting');
      if (animate) part.animate(frames, { duration: DURATION, delay, easing: EASE, fill: 'backwards' });
    });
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

  const showAll = () => { showPassed(Infinity); finishPens(); };
  window.addEventListener('beforeprint', showAll);
  still.addEventListener('change', showAll);
}

setUpReveals();
