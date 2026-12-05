import { sortEntries } from '../world/miniPlanet.js';

/* =====================================================================
   THE BOOK OF NOTES — a magic spellbook that opens and turns page by page.
   Inside the Notes landmark the 3D room is the desk with its turning magic circle;
   the book itself is HTML, so its text stays crisp, selectable and accessible.

   Rose-pink cloth, gold tooling, butterflies and magic items (wands, stars, crescents, sigils).
   Pages, in order (on wide screens they pair up into spreads):
     cover · bookplate | contents · for each note: its magic card | its text · the seal | the end · back cover
   Turn with the arrows, the dots, ← →, a click on a page, or a swipe.
   All drawings here are original SVG.
   ===================================================================== */

const NUMERALS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}
function svg(markup) {
  const t = document.createElement('template');
  t.innerHTML = markup.trim();
  return t.content.firstChild;
}

// { start: '2026-10', end: '2026-12' } → 'Oct – Dec 2026'
function when(d) {
  if (!d) return '';
  const ym = (s) => { const [y, m] = String(s).split('-'); return { y, m: m ? MONTHS[+m - 1] : '' }; };
  if (d.ongoing && !d.start) return 'ongoing';
  const a = ym(d.start), b = d.end ? ym(d.end) : null;
  if (d.ongoing || !b) return `${a.m} ${a.y} · ongoing`.trim();
  if (a.y === b.y) return `${a.m === b.m ? a.m : `${a.m} – ${b.m}`} ${a.y}`.trim();
  return `${a.m} ${a.y} – ${b.m} ${b.y}`;
}

/* ---------- the drawings ---------- */
const star = (cx, cy, r, inner = 0.42) => {
  let d = '';
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2, rr = i % 2 ? r * inner : r;
    d += `${i ? 'L' : 'M'}${(cx + Math.cos(a) * rr).toFixed(1)} ${(cy + Math.sin(a) * rr).toFixed(1)}`;
  }
  return `${d}Z`;
};

// a sigil: rings, an eight-pointed star woven from two squares, tick runes, a crescent and a star at the heart
function sigil(cls = 'nb-sigil') {
  const ticks = Array.from({ length: 48 }, (_, i) => {
    const a = (i / 48) * Math.PI * 2, r1 = 86, r2 = i % 4 ? 90 : 94;
    return `<line x1="${(100 + Math.cos(a) * r1).toFixed(1)}" y1="${(100 + Math.sin(a) * r1).toFixed(1)}" x2="${(100 + Math.cos(a) * r2).toFixed(1)}" y2="${(100 + Math.sin(a) * r2).toFixed(1)}"/>`;
  }).join('');
  const dots = Array.from({ length: 8 }, (_, i) => {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    return `<circle cx="${(100 + Math.cos(a) * 64).toFixed(1)}" cy="${(100 + Math.sin(a) * 64).toFixed(1)}" r="3"/>`;
  }).join('');
  return svg(`
    <svg class="${cls}" viewBox="0 0 200 200" aria-hidden="true">
      <g fill="none" stroke="currentColor" stroke-width="1.6">
        <circle cx="100" cy="100" r="96"/><circle cx="100" cy="100" r="84"/><circle cx="100" cy="100" r="56"/>
        ${ticks}
        <rect x="52" y="52" width="96" height="96"/>
        <rect x="52" y="52" width="96" height="96" transform="rotate(45 100 100)"/>
      </g>
      <g fill="currentColor">${dots}
        <path d="M100 18a16 16 0 1 0 14 24 13 13 0 1 1 -14 -24z"/>
        <path d="${star(100, 100, 22)}"/>
      </g>
    </svg>`);
}

// a butterfly: two pairs of wings that flutter, in pink with gold edges
function butterfly(x, y, size, delay = 0, tilt = -12) {
  const b = svg(`
    <svg class="nb-fly" viewBox="0 0 60 50" aria-hidden="true">
      <g class="w l"><path d="M30 24C22 4 4 2 3 12c-1 9 12 14 27 12z"/><path d="M30 26C18 28 8 38 14 44c6 5 14-6 16-18z"/></g>
      <g class="w r"><path d="M30 24C38 4 56 2 57 12c1 9-12 14-27 12z"/><path d="M30 26c12 2 22 12 16 18-6 5-14-6-16-18z"/></g>
      <path class="body" d="M30 16c2 0 2 20 0 22-2-2-2-22 0-22z"/>
      <path class="ant" d="M30 17c-1-5-4-8-6-9M30 17c1-5 4-8 6-9" fill="none"/>
    </svg>`);
  b.style.cssText = `left:${x}%;top:${y}%;width:${size}%;--d:${delay}s;--tilt:${tilt}deg`;
  return b;
}

// a few twinkling four-point sparkles
function sparkles(n, seed) {
  const wrap = el('div', 'nb-sparkles');
  for (let i = 0; i < n; i++) {
    const s = el('i', null, '✦');
    s.style.cssText = `left:${(i * 37 + seed * 13) % 94 + 3}%;top:${(i * 53 + seed * 29) % 90 + 4}%;` +
      `animation-delay:${((i * 0.37) % 2.6).toFixed(2)}s;font-size:${(0.55 + (i % 3) * 0.3).toFixed(2)}em`;
    wrap.append(s);
  }
  return wrap;
}

// a magic card: rose with gold borders, a sigil behind the note's icon, its numeral and name
function magicCard(numeral, icon, name) {
  const c = el('div', 'nb-card');
  c.append(el('span', 'nb-card-num', numeral), sigil('nb-card-sigil'), el('span', 'nb-card-icon', icon),
    el('span', 'nb-card-name', name));
  return c;
}

// a wand: a gold star on a slim rod with a little pink bow
function wand() {
  return svg(`
    <svg class="nb-wand" viewBox="0 0 60 200" aria-hidden="true">
      <rect x="27.5" y="58" width="5" height="138" rx="2.5" fill="currentColor"/>
      <path d="M30 70c-10-6-16 2-12 6 4 4 10-2 12-6zm0 0c10-6 16 2 12 6-4 4-10-2-12-6z" class="bow"/>
      <circle cx="30" cy="34" r="25" fill="none" stroke="currentColor" stroke-width="2.5"/>
      <path d="${star(30, 34, 18)}" fill="currentColor"/>
    </svg>`);
}

export function createNotebook({ entries, onOutside }) {
  const notes = sortEntries(entries || []);
  const root = el('div', 'nb');
  root.id = 'notebook';
  root.setAttribute('aria-hidden', 'true');
  root.setAttribute('role', 'region');
  root.setAttribute('aria-label', 'Book of notes');
  const dapple = el('div', 'nb-dapple');
  const stage = el('div', 'nb-stage');
  const prev = el('button', 'nb-arrow prev');
  prev.setAttribute('aria-label', 'Previous page');
  prev.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>';
  const next = el('button', 'nb-arrow next');
  next.setAttribute('aria-label', 'Next page');
  next.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>';
  const book = el('div', 'nb-book');
  const dots = el('div', 'nb-dots');
  dots.setAttribute('role', 'tablist');
  dots.setAttribute('aria-label', 'Pages');
  const status = el('p', 'sr-only');
  status.setAttribute('aria-live', 'polite');
  stage.append(prev, book, next);
  root.append(dapple, stage, dots, status);
  document.body.appendChild(root);

  /* ---------- the pages ---------- */
  const pages = [];
  const noteStart = 3; // index of the first note's card page
  const spreadOfNote = (k) => 2 + k;
  const page = (cls, title) => {
    const p = el('section', `nb-page ${cls}`);
    p.dataset.title = title;
    pages.push(p);
    return p;
  };
  const folio = (p, n) => p.append(el('footer', 'nb-folio', `${n}`));

  // cover: rose cloth, gold frame, a big sigil, butterflies
  const cover = page('nb-cover', 'Cover');
  cover.append(
    el('i', 'nb-corner tl'), el('i', 'nb-corner tr'), el('i', 'nb-corner bl'), el('i', 'nb-corner br'),
    sparkles(14, 2),
    el('div', 'nb-cover-top', '✦ Codex J-320 ✦'),
    sigil('nb-sigil nb-cover-sigil'),
    el('h2', 'nb-cover-title', 'The Book of Notes'),
    el('p', 'nb-cover-sub', 'spells I learned, written down'),
    el('div', 'nb-cover-foot', 'Jie Chen'),
    el('span', 'nb-cover-open', 'Open the book →'),
    butterfly(9, 18, 17, 0, -18), butterfly(74, 62, 14, 0.7, 14), butterfly(16, 70, 10, 1.3, -6)
  );

  // the bookplate
  const intro = page('nb-left nb-intro', 'Bookplate');
  const plate = el('div', 'nb-plate');
  plate.append(sigil('nb-sigil nb-plate-sigil'), el('small', null, 'This book belongs to'), el('b', null, 'Jie Chen'),
    el('span', null, 'keeper of the notes · J-320'), butterfly(76, -14, 22, 0.4, 16));
  intro.append(
    plate,
    el('p', 'nb-lede', 'Course notes, study guides and roadmaps, gathered like spells. Each one is sealed in its own card.'),
    el('p', 'nb-howto', 'Turn the pages with the arrows, ← →, a click on a page, or a swipe.'),
    wand()
  );
  folio(intro, 1);

  // contents: a row of little cards on a dotted gold thread
  const toc = page('nb-right nb-toc', 'Contents');
  toc.append(el('p', 'nb-kicker', '✦ Contents ✦'), el('h2', 'nb-title', 'Cards in this book'));
  const tocList = el('ol', 'nb-route');
  const stop = (k, name, sub, icon, pageNo) => {
    const li = el('li');
    const b = el('button', 'nb-stop');
    b.dataset.goto = spreadOfNote(k);
    const mini = el('span', 'nb-mini', icon);
    const txt = el('span', 'nb-stop-txt');
    txt.append(el('b', null, name), el('small', null, sub));
    b.append(mini, txt, el('span', 'nb-stop-page', `${pageNo}`));
    li.append(b);
    return li;
  };
  notes.forEach((e, k) => tocList.append(stop(k, e.title || e.short, `Card ${NUMERALS[k] || k + 1} · ${when(e.date) || e.meta || ''}`,
    e.icon || '📒', noteStart + 2 * k)));
  if (!notes.length) tocList.append(el('li', 'nb-empty', 'The first cards are still being written. Come back soon.'));
  tocList.append(stop(notes.length, 'The end', 'the seal of the book', '✨', noteStart + 2 * notes.length));
  toc.append(tocList);
  folio(toc, 2);

  // the notes: a card page and a text page each
  notes.forEach((e, k) => {
    const n = NUMERALS[k] || `${k + 1}`;
    const pic = page('nb-left nb-picture', e.short || e.title);
    pic.append(sparkles(12, k + 3), sigil('nb-sigil nb-bg-sigil'), el('p', 'nb-card-when', when(e.date)),
      magicCard(n, e.icon || '📒', e.short || e.title), butterfly(68, 18, 13, 0.3 + k * 0.2, 14), butterfly(12, 66, 10, 1.1, -10));
    folio(pic, noteStart + 2 * k);

    const txt = page('nb-right nb-text', e.short || e.title);
    const kick = el('p', 'nb-kicker');
    kick.append(el('span', null, `✦ Card ${n}`), el('span', null, e.meta || ''));
    const prose = el('div', 'nb-prose');
    (e.desc || []).forEach((t) => prose.append(el('p', null, t)));
    txt.append(kick, el('h2', 'nb-title', e.title || e.short), prose);
    if (e.points?.length) {
      txt.append(el('h3', 'nb-sub', e.pointsTitle || 'Highlights'));
      const ul = el('ul', 'nb-points');
      e.points.forEach((t) => ul.append(el('li', null, t)));
      txt.append(ul);
    }
    if (e.tech?.length) {
      txt.append(el('h3', 'nb-sub', 'Ingredients'));
      const chips = el('div', 'nb-chips');
      e.tech.forEach((t) => chips.append(el('span', null, t)));
      txt.append(chips);
    }
    if (e.note) txt.append(el('p', 'nb-aside', e.note));
    if (e.links?.length) {
      const links = el('div', 'nb-links');
      e.links.forEach((l) => {
        const a = el('a', null, l.label);
        a.href = l.url;
        if (/^https?:/.test(l.url)) { a.target = '_blank'; a.rel = 'noopener'; a.append(el('span', 'nb-ext', ' ↗')); }
        links.append(a);
      });
      txt.append(links);
    }
    folio(txt, noteStart + 2 * k + 1);
  });

  // the end: the book's seal, a big gold sigil with the wand across it
  const seal = page('nb-left nb-picture nb-seal', 'The end');
  const sealArt = el('div', 'nb-seal-art');
  sealArt.append(sigil('nb-sigil nb-seal-sigil'), wand());
  seal.append(sparkles(16, 9), sealArt, el('p', 'nb-seal-line', 'All cards sealed'),
    el('p', 'nb-seal-sub', 'until the next one is written'), butterfly(66, 16, 14, 0.2, 12), butterfly(14, 70, 10, 0.9, -14));
  folio(seal, noteStart + 2 * notes.length);

  const fin = page('nb-right nb-fin', 'The end');
  fin.append(
    el('p', 'nb-kicker', '✦ The end ✦'),
    el('p', 'nb-fin-mark', 'Fin.'),
    el('p', 'nb-fin-line', 'Thanks for turning these pages with me.'),
    el('p', 'nb-fin-sub', 'New cards are added as I study, so this book keeps growing.')
  );
  const finBtns = el('div', 'nb-links nb-fin-btns');
  const again = el('button', null, '↺ Read again');
  again.dataset.goto = 1;
  const toCover = el('button', 'ghost', 'Back to the cover');
  toCover.dataset.goto = 0;
  const out = el('button', 'ghost', 'Back outside');
  out.addEventListener('click', () => onOutside?.());
  finBtns.append(again, toCover, out);
  fin.append(finBtns);
  folio(fin, noteStart + 2 * notes.length + 1);

  const back = page('nb-backcover', 'Back cover');
  back.append(el('i', 'nb-corner tl'), el('i', 'nb-corner tr'), el('i', 'nb-corner bl'), el('i', 'nb-corner br'),
    sparkles(10, 6), sigil('nb-sigil nb-back-sigil'), el('p', null, 'until the next spell'));

  /* ---------- layout: leaves of two pages (wide), or one page per leaf (narrow) ---------- */
  let single = false, leaves = [], state = 0, maxState = 0, busy = Promise.resolve();
  const spreadsCount = pages.length / 2; // wide: states 0..spreadsCount

  function layout() {
    single = innerWidth < 760;
    book.innerHTML = '';
    leaves = [];
    root.classList.toggle('single', single);
    const per = single ? 1 : 2;
    const list = single ? pages.slice(0, -1) : pages; // the back cover only makes sense on a closing book
    for (let i = 0; i < list.length; i += per) {
      const leaf = el('div', 'nb-leaf');
      const front = el('div', 'nb-face nb-front'), backFace = el('div', 'nb-face nb-back');
      front.append(list[i]);
      if (!single && list[i + 1]) backFace.append(list[i + 1]);
      leaf.append(front, backFace);
      book.append(leaf);
      leaves.push(leaf);
    }
    maxState = single ? leaves.length - 1 : leaves.length;
    size();
  }

  function size() {
    const headerRoom = innerWidth < 640 ? 300 : 190;
    const availH = Math.max(320, innerHeight - headerRoom);
    const availW = single ? innerWidth - 28 : (innerWidth - 200) / 2;
    const pw = Math.floor(Math.min(availW, availH * 0.7, 560));
    root.style.setProperty('--pw', `${pw}px`);
    root.style.setProperty('--ph', `${Math.floor(pw / 0.7)}px`);
  }

  // which spread (wide) a state shows, so the dots stay the same in both layouts
  const spreadOfState = (s) => (single ? Math.ceil(s / 2) : s);
  const stateOfSpread = (sp) => (single ? Math.max(0, 2 * sp - 1) : sp);

  function visiblePages(s) {
    if (single) return [pages[s]];
    return [pages[2 * s - 1], pages[2 * s]].filter(Boolean);
  }

  function paint(s, turning = -1) {
    leaves.forEach((leaf, i) => {
      const flipped = single ? i < s : i < s;
      leaf.classList.toggle('flipped', flipped);
      leaf.style.zIndex = i === turning ? leaves.length + 2 : flipped ? i + 1 : leaves.length - i;
    });
    const sp = spreadOfState(s);
    root.dataset.at = s === 0 ? 'cover' : !single && s === maxState ? 'back' : 'open';
    prev.disabled = s === 0;
    next.disabled = s === maxState;
    const vis = new Set(visiblePages(s));
    pages.forEach((p) => { const on = vis.has(p); p.inert = !on; p.setAttribute('aria-hidden', String(!on)); });
    dots.querySelectorAll('button').forEach((d, i) => {
      d.classList.toggle('on', i === sp);
      d.setAttribute('aria-selected', String(i === sp));
    });
    const titles = [...vis].map((p) => p.dataset.title).filter((t, i, a) => a.indexOf(t) === i);
    status.textContent = titles.join(', ');
  }

  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const TURN = 900;

  // turn one leaf at a time towards the target state, faster when going far
  function turnTo(target) {
    target = Math.max(0, Math.min(maxState, target));
    busy = busy.then(async () => {
      const steps = Math.abs(target - state);
      if (!steps) return;
      if (calm() || root.getAttribute('aria-hidden') === 'true') { state = target; paint(state); return; }
      const dir = Math.sign(target - state);
      const gap = steps > 1 ? Math.max(110, 420 / steps) : 0;
      for (let k = 0; k < steps; k++) {
        const leafIdx = dir > 0 ? state : state - 1;
        state += dir;
        root.style.setProperty('--turn', `${steps > 1 ? 620 : TURN}ms`);
        paint(state, leafIdx);
        leaves[leafIdx]?.classList.add('turning');
        const done = leaves[leafIdx];
        setTimeout(() => done?.classList.remove('turning'), steps > 1 ? 620 : TURN);
        if (k < steps - 1) await wait(gap);
      }
      await wait(steps > 1 ? 620 : 420);
      paint(state);
    });
    return busy;
  }

  // dots: one per spread
  for (let sp = 0; sp < spreadsCount; sp++) {
    const d = el('button');
    d.setAttribute('role', 'tab');
    const right = pages[2 * sp] , left = pages[2 * sp - 1];
    const label = sp === 0 ? 'Cover' : (right?.dataset.title || left?.dataset.title);
    d.setAttribute('aria-label', label);
    d.title = label;
    const k = sp - 2;
    if (k >= 0 && k < notes.length) d.style.setProperty('--dot', '#f0a3bd');
    d.addEventListener('click', () => turnTo(stateOfSpread(sp)));
    dots.append(d);
  }

  prev.addEventListener('click', () => turnTo(state - 1));
  next.addEventListener('click', () => turnTo(state + 1));

  // a click on a page turns it (the left page back, the right page forward); links and buttons work as usual
  book.addEventListener('click', (ev) => {
    const go = ev.target.closest('[data-goto]');
    if (go) { turnTo(stateOfSpread(+go.dataset.goto)); return; }
    if (ev.target.closest('a, button') || getSelection()?.toString()) return;
    const p = ev.target.closest('.nb-page');
    if (!p) return;
    if (single) { const r = book.getBoundingClientRect(); turnTo(state + (ev.clientX < r.left + r.width * 0.3 ? -1 : 1)); return; }
    turnTo(p.classList.contains('nb-left') || p.classList.contains('nb-backcover') ? state - 1 : state + 1);
  });

  // swipe
  let sx = null, sy = null;
  book.addEventListener('pointerdown', (e) => { sx = e.clientX; sy = e.clientY; });
  book.addEventListener('pointerup', (e) => {
    if (sx == null) return;
    const dx = e.clientX - sx, dy = e.clientY - sy;
    sx = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) { e.preventDefault(); turnTo(state + (dx < 0 ? 1 : -1)); }
  });

  addEventListener('keydown', (e) => {
    if (root.getAttribute('aria-hidden') === 'true' || e.target.closest?.('input, textarea')) return;
    if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); turnTo(state + 1); }
    else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); turnTo(state - 1); }
    else if (e.key === 'Home') turnTo(0);
    else if (e.key === 'End') turnTo(stateOfSpread(spreadOfNote(notes.length)));
  });

  let wasSingle = null;
  addEventListener('resize', () => {
    const nowSingle = innerWidth < 760;
    if (nowSingle !== wasSingle) {
      const sp = spreadOfState(state);
      layout();
      state = stateOfSpread(Math.min(sp, single ? Math.ceil(maxState / 2) : maxState));
      state = Math.min(state, maxState);
      paint(state);
      wasSingle = nowSingle;
    } else size();
  });

  layout();
  wasSingle = single;
  paint(0);

  return {
    open(atId) {
      root.setAttribute('aria-hidden', 'false');
      root.classList.add('open');
      document.body.classList.add('notebook-open');
      if (atId) return this.goTo(atId);
    },
    close() {
      root.setAttribute('aria-hidden', 'true');
      root.classList.remove('open');
      document.body.classList.remove('notebook-open');
      state = 0; paint(0);
    },
    goTo(id) {
      const k = notes.findIndex((e) => e.id === id);
      if (k < 0) return;
      return turnTo(stateOfSpread(spreadOfNote(k)));
    }
  };
}
