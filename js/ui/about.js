/* =====================================================================
   ABOUT ME — an explorer's profile card from J-320, drawn in the same
   pixel style as the planet: a pixel-art night sky with the asteroid and
   its rose, a framed portrait, quick coordinates, a short transmission,
   a mission log, the toolkit and a few field notes.
   The data lives in js/data/home.js (the `about` entry).
   ===================================================================== */

function elt(tag, text, cls) {
  const e = document.createElement(tag);
  if (text != null) e.textContent = text;
  if (cls) e.className = cls;
  return e;
}

// ---------- the cover: J-320 drawn as real pixel art on a tiny canvas, shown at 3x ----------
const SCALE = 3;
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

function drawSky(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  // night sky in three dithered bands
  const bands = ['#0b0f1f', '#141a33', '#221c3d'];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const t = (y / h) * (bands.length - 1);
    const i = Math.floor(t), f = t - i;
    const pick = f * 16 > BAYER[(y % 4) * 4 + (x % 4)] ? i + 1 : i;
    g.fillStyle = bands[Math.min(pick, bands.length - 1)];
    g.fillRect(x, y, 1, 1);
  }
  // stars: a fixed pattern, so the card looks the same every time
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 70; i++) {
    const x = Math.floor(rnd() * w), y = Math.floor(rnd() * h);
    g.fillStyle = rnd() > 0.8 ? '#ffe6b0' : rnd() > 0.5 ? '#c9d3f0' : '#6c7699';
    g.fillRect(x, y, 1, 1);
    if (rnd() > 0.93) { // a few cross-shaped bright stars
      g.fillStyle = 'rgba(255,230,176,.55)';
      g.fillRect(x - 1, y, 1, 1); g.fillRect(x + 1, y, 1, 1); g.fillRect(x, y - 1, 1, 1); g.fillRect(x, y + 1, 1, 1);
    }
  }

  // the asteroid, lit from the upper left, with dithered steps between four greens
  const cx = w - 34, cy = h + 6, r = 30;
  const shades = ['#2f5a3d', '#457a4c', '#6fa35a', '#a6cf7f'];
  // a faint orbit ring behind it
  g.fillStyle = 'rgba(245,200,122,.35)';
  for (let a = 0; a < Math.PI * 2; a += 0.012) {
    const x = Math.round(cx + Math.cos(a) * (r + 12)), y = Math.round(cy + Math.sin(a) * (r + 12) * 0.38 - 4);
    if (Math.sin(a) < 0 || Math.abs(x - cx) > r) g.fillRect(x, y, 1, 1);
  }
  for (let y = cy - r; y <= cy + r; y++) for (let x = cx - r; x <= cx + r; x++) {
    const dx = x - cx, dy = y - cy, d2 = dx * dx + dy * dy;
    if (d2 > r * r || y >= h || x >= w || x < 0) continue;
    const nz = Math.sqrt(1 - d2 / (r * r));
    const light = Math.max(0, (-dx * 0.55 - dy * 0.6) / r + nz * 0.7); // 0..~1.2
    const t = Math.min(0.999, light / 1.15) * (shades.length - 1);
    const i = Math.floor(t), f = t - i;
    g.fillStyle = shades[f * 16 > BAYER[((y + 64) % 4) * 4 + ((x + 64) % 4)] ? i + 1 : i];
    g.fillRect(x, y, 1, 1);
  }
  // a crater or two
  g.fillStyle = '#3c6a45';
  [[cx - 10, cy - 14], [cx + 9, cy - 8], [cx - 2, cy - 4]].forEach(([x, y], k) => {
    g.fillRect(x, y, k === 2 ? 2 : 3, 1); g.fillRect(x + 1, y + 1, k === 2 ? 1 : 2, 1);
  });
  // the rose on top
  const rx = cx - 4, ry = cy - r;
  g.fillStyle = '#3f7a3a'; g.fillRect(rx, ry - 6, 1, 6); g.fillRect(rx + 1, ry - 3, 2, 1);
  g.fillStyle = '#c8343a'; g.fillRect(rx - 2, ry - 10, 5, 3); g.fillRect(rx - 1, ry - 11, 3, 1); g.fillRect(rx - 1, ry - 7, 3, 1);
  g.fillStyle = '#ff7a72'; g.fillRect(rx - 1, ry - 10, 2, 1);
  g.fillStyle = '#7a1f2a'; g.fillRect(rx + 2, ry - 8, 1, 1);
  // and the little lamp post
  g.fillStyle = '#d9c39a'; g.fillRect(cx + 12, ry + 5 - 8, 1, 8);
  g.fillStyle = '#ffe6b0'; g.fillRect(cx + 11, ry + 5 - 10, 3, 2);
  return c;
}

function cover() {
  const wrap = elt('div', null, 'ab-sky');
  const w = Math.ceil(460 / SCALE), h = Math.ceil(170 / SCALE);
  const cv = drawSky(w, h);
  cv.className = 'ab-sky-px';
  cv.setAttribute('aria-hidden', 'true');
  wrap.appendChild(cv);
  // a few bigger stars that twinkle over the canvas
  for (let i = 0; i < 6; i++) {
    const s = elt('i', null, 'ab-twinkle');
    s.style.cssText = `left:${8 + i * 13}%;top:${12 + ((i * 37) % 60)}%;animation-delay:${i * 0.55}s`;
    wrap.appendChild(s);
  }
  wrap.appendChild(elt('i', null, 'ab-comet'));
  return wrap;
}

// ---------- small builders ----------
function heading(text) {
  const h = elt('h4', null, 'ab-h');
  h.append(elt('span', text));
  return h;
}

// "Chinese (Native)" → name, a ten-segment pixel bar and the level
const LEVELS = { native: 10, 'near-native': 9, fluent: 8, proficient: 7, advanced: 7, intermediate: 5, elementary: 3, beginner: 2 };
function languageRow(text) {
  const m = /^(.*)\s+\((.+)\)$/.exec(text);
  const level = m ? LEVELS[m[2].toLowerCase()] : null;
  const row = elt('div', null, 'ab-lang');
  if (!level) { row.append(elt('span', text)); return row; }
  const bar = elt('i', null, 'ab-bar');
  for (let k = 0; k < 10; k++) bar.appendChild(elt('b', null, k < level ? 'on' : ''));
  row.append(elt('span', m[1]), bar, elt('small', m[2]));
  row.title = `${m[1]}: ${m[2]}`;
  return row;
}

/**
 * Build the About me view.
 * @param p        the `about` entry from js/data/home.js
 * @param makeLink (link) => <a>, shared with the other panels (handles e-mail copy and downloads)
 * @param countUp  (el, text, delay) => void, the number animation used by every panel
 */
export function aboutView(p, { makeLink, countUp }) {
  const pr = p.profile || {};
  const root = elt('div', null, 'about-view');
  let step = 0;
  const section = (cls) => { const s = elt('section', null, `ab-sec ${cls}`); s.style.setProperty('--i', step++); root.appendChild(s); return s; };

  // identity: portrait, name, role, status, actions
  const id = section('ab-id');
  const frame = elt('div', null, 'ab-portrait');
  if (pr.photo) {
    const im = new Image(84, 104); im.src = pr.photo; im.alt = pr.photoAlt || ''; im.decoding = 'async';
    frame.appendChild(im);
  } else frame.appendChild(elt('b', pr.monogram || ''));
  const who = elt('div', null, 'ab-who');
  who.append(elt('div', p.meta || '', 'ab-hello'), elt('h2', p.title, 'ab-name'), elt('div', pr.role || '', 'ab-role'));
  if (pr.status) {
    const st = elt('div', null, 'ab-status');
    st.append(elt('i'), elt('span', pr.status));
    who.appendChild(st);
  }
  id.append(frame, who);
  const actions = elt('div', null, 'ab-actions');
  (p.links || []).forEach((l) => actions.appendChild(makeLink(l)));
  section('ab-act').appendChild(actions);

  // coordinates: the quick facts in a 2x2 grid
  if (pr.coords?.length) {
    const s = section('ab-coords');
    const grid = elt('dl', null, 'ab-grid');
    pr.coords.forEach(([k, v]) => { const d = elt('div'); d.append(elt('dt', k), elt('dd', v)); grid.appendChild(d); });
    s.append(grid);
  }

  // transmission: the introduction, in J's own words
  if (p.desc?.length) {
    const s = section('ab-msg');
    const card = elt('div', null, 'ab-card');
    const bar = elt('div', null, 'ab-titlebar');
    bar.append(elt('span', '▸ transmission from J-320'), elt('span', '● ● ●', 'ab-dots'));
    card.appendChild(bar);
    const txt = elt('div', null, 'ab-text');
    p.desc.forEach((t) => txt.appendChild(elt('p', t)));
    if (p.signature) txt.appendChild(elt('p', p.signature, 'ab-sign'));
    card.appendChild(txt);
    s.append(card);
  }

  // mission log: the three numbers
  if (p.stats?.length) {
    const s = section('ab-stats');
    s.append(heading('Mission log'));
    const row = elt('div', null, 'ab-log');
    p.stats.forEach(([v, l], i) => {
      const d = elt('div'), b = elt('b');
      countUp(b, v, 420 + i * 120);
      d.append(b, elt('span', l));
      row.appendChild(d);
    });
    s.append(row);
  }

  // currently exploring
  if (pr.exploring?.length) {
    const s = section('ab-explore');
    s.append(heading('Currently exploring'));
    const row = elt('div', null, 'ab-tags');
    pr.exploring.forEach((t) => row.appendChild(elt('span', t)));
    s.append(row);
  }

  // toolkit: "Group — a, b, c" rows; the languages row gets level bars
  if (p.points?.length) {
    const s = section('ab-kit');
    s.append(heading(p.pointsTitle || 'Toolkit'));
    p.points.forEach((t) => {
      const m = /^(.+?)\s+—\s+(.+)$/.exec(t);
      const group = m ? m[1] : '', items = (m ? m[2] : t).split(/,\s*/);
      const row = elt('div', null, 'ab-kit-row');
      row.append(elt('div', group, 'ab-kit-label'));
      const body = elt('div', null, /language/i.test(group) ? 'ab-langs' : 'ab-tags small');
      items.forEach((x) => body.appendChild(/language/i.test(group) ? languageRow(x) : elt('span', x)));
      row.append(body);
      s.append(row);
    });
  }

  // field notes: the fun facts, then the closing quote with the little prince
  if (p.facts?.length) {
    const s = section('ab-notes');
    s.append(heading(p.factsTitle || 'Field notes'));
    const list = elt('ol', null, 'ab-facts');
    let n = 0, quote = null;
    p.facts.forEach((f) => {
      if (f.fancy) { quote = f; return; }
      const li = elt('li');
      li.append(elt('span', String(++n).padStart(2, '0'), 'ab-num'), elt('p', f.text ?? f));
      list.appendChild(li);
    });
    s.append(list);
    if (quote) {
      const q = elt('figure', null, 'ab-quote');
      if (quote.art === 'prince') {
        const img = new Image(46, 82); img.src = 'img/prince.png'; img.alt = ''; img.decoding = 'async';
        q.appendChild(img);
      }
      const bq = elt('blockquote', quote.text);
      q.append(bq);
      if (quote.cite) q.append(elt('figcaption', `— ${quote.cite}`));
      s.append(q);
    }
  }
  return root;
}

export const aboutCover = cover;
