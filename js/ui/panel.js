import { sortEntries } from '../world/miniPlanet.js';

const $ = (id) => document.getElementById(id);

function fill(el, items, make) {
  el.innerHTML = '';
  (items || []).forEach(i => el.appendChild(make(i)));
}

function elt(tag, text, cls) {
  const e = document.createElement(tag);
  if (text != null) e.textContent = text;
  if (cls) e.className = cls;
  return e;
}

const SUB_LIMIT = 12;
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// "13", "Top 3", "96.8%", "4.7 s", "27/30L": count the first number up from 0, keep the rest
function countUp(el, text, delay) {
  const m = /^(\D*?)(\d+(?:\.\d+)?)(.*)$/.exec(text);
  // leave "F1 0.96" alone: a number glued to letters is a name, not a quantity
  if (!m || calm() || /[A-Za-z]$/.test(m[1])) { el.textContent = text; return; }
  const [, pre, num, post] = m, target = parseFloat(num), dec = (num.split('.')[1] || '').length;
  const dur = 900, t0 = performance.now() + delay;
  el.textContent = pre + (0).toFixed(dec) + post;
  const step = (now) => {
    const k = Math.min(1, Math.max(0, (now - t0) / dur)), e = 1 - Math.pow(1 - k, 3);
    el.textContent = k >= 1 ? text : pre + (target * e).toFixed(dec) + post;
    if (k < 1 && el.isConnected) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

// "Group — a, b, c" points become a label with a row of chips
const CHIP_RE = /^(.+?)\s+—\s+(.+,.+)$/;

/* ---------- About me as a traveller's passport from J-320 ---------- */
// the cover: a little night sky with J-320, its rose, an orbiting star and a shooting star
function aboutCover() {
  const sky = elt('div', null, 'about-sky');
  for (let i = 0; i < 26; i++) {
    const st = elt('i', null, 'st');
    st.style.cssText = `left:${(i * 37) % 100}%;top:${(i * 53) % 78}%;animation-delay:${(i % 7) * 0.4}s;` +
      `transform:scale(${0.6 + (i % 3) * 0.35})`;
    sky.appendChild(st);
  }
  const planet = elt('div', null, 'mini-planet');
  planet.append(elt('span', '🌹', 'rose'));
  const orbit = elt('div', null, 'mini-orbit');
  orbit.append(elt('span', '✦'));
  sky.append(planet, orbit, elt('div', null, 'shoot'));
  return sky;
}

// the ID card: monogram photo, fields, a status light, a stamp and the machine-readable lines
function passportCard(pp) {
  const card = elt('div', null, 'passport');
  const head = elt('div', null, 'pp-head');
  head.append(elt('span', '✦ Asteroid J-320'), elt('span', 'Traveller passport'));
  const photo = elt('div', null, 'pp-photo');
  if (pp.photo) {
    const im = elt('img'); im.src = pp.photo; im.alt = pp.photoAlt || ''; im.width = 88; im.height = 108;
    photo.appendChild(im);
    photo.classList.add('has-img');
  } else photo.appendChild(elt('b', pp.monogram || ''));
  const fields = elt('dl', null, 'pp-fields');
  pp.fields.forEach(([k, v], i) => {
    const row = elt('div', null, i === 0 ? 'pp-name' : '');
    const dd = elt('dd', v);
    if (i === 0) dd.classList.add('shimmer-text');
    row.append(elt('dt', k), dd);
    fields.appendChild(row);
  });
  const grid = elt('div', null, 'pp-grid');
  grid.append(photo, fields);
  card.append(head, grid);
  if (pp.status) {
    const st = elt('div', null, 'pp-status');
    st.append(elt('i'), elt('span', pp.status));
    card.appendChild(st);
  }
  card.appendChild(elt('div', 'Welcome · J-320', 'pp-stamp'));
  if (pp.mrz) {
    const mrz = elt('div', null, 'pp-mrz');
    pp.mrz.forEach((l) => mrz.appendChild(elt('div', l)));
    card.appendChild(mrz);
  }
  return card;
}

// the little prince on his asteroid, for the closing quote: img/prince.png is rendered from the
// same 3D model that sits on the planet (js/world/prince.js), at 1 px per pixel, shown at 2x
function princeArt() {
  const wrap = elt('span', null, 'art prince');
  const img = new Image(46, 82);
  img.src = 'img/prince.png'; img.alt = ''; img.decoding = 'async';
  wrap.append(img);
  return wrap;
}

// "Chinese (Native)" → the language with five pips for the level
const LEVELS = { native: 5, 'near-native': 5, fluent: 4, proficient: 4, advanced: 4, intermediate: 3, elementary: 2, beginner: 1 };
function languageChip(text) {
  const m = /^(.*)\s+\((.+)\)$/.exec(text);
  const level = m ? LEVELS[m[2].toLowerCase()] : null;
  if (!level) return elt('span', text);
  const chip = elt('span', null, 'lang');
  const pips = elt('i', null, 'pips');
  for (let k = 0; k < 5; k++) pips.appendChild(elt('b', null, k < level ? 'on' : ''));
  chip.append(elt('em', m[1]), pips, elt('small', m[2]));
  chip.title = `${m[1]}: ${m[2]}`;
  return chip;
}

export function createUI({ sections, entryLookup, onSection, onEntry, onBack, onClosePanel, onOutside }) {
  const byId = Object.fromEntries(sections.map((c) => [c.id, c]));

  /* ---------- entry panel (or open book page for Notes) ---------- */
function showPanel(p) {
    const isBookPage = p.kind === 'notes';
    const isAbout = !isBookPage && p.layout === 'passport';
    const panel = $('panel');
    panel.classList.toggle('book-page', isBookPage);
    panel.classList.toggle('about-page', isAbout);
    panel.querySelector('.passport')?.remove();
    document.body.classList.toggle('book-open', isBookPage);

    const cover = $('cover');
    cover.innerHTML = '';

    if (isBookPage) {
      cover.style.background = '';
      const notesSec = byId.notes;
      const noteEntries = notesSec ? sortEntries(notesSec.entries).filter(e => e.kind === 'notes') : [];
      const pageIdx = Math.max(0, noteEntries.findIndex(e => e.id === p.id));
      const numerals = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];

      const receiptHead = elt('div', null, 'receipt-head');
      receiptHead.append(
        elt('div', `✦ J-320 GRIMOIRE · FOLIO ${numerals[pageIdx] || pageIdx + 1} ✦`, 'receipt-brand'),
        elt('div', `${p.icon || '📜'} ${p.short}`, 'receipt-stamp')
      );
      cover.appendChild(receiptHead);
    } else if (isAbout) {
      cover.style.background = '';
      cover.appendChild(aboutCover());
    } else {
      cover.style.background = `radial-gradient(circle at 30% 20%, ${p.color}, ${p.color}55 45%, #0e1220 100%)`;
      if (p.img) {
        const im = elt('img');
        im.src = p.img;
        im.alt = p.imgAlt || '';
        cover.appendChild(im);
      } else {
        cover.appendChild(elt('span', p.icon || '', 'big'));
      }
    }

    $('pMeta').textContent = isBookPage ? (p.meta || 'ARCANE ARCHIVE') : (p.meta || '');
    $('pTitle').textContent = p.title;
    fill($('pDesc'), p.desc, t => elt('p', t));
    if (isAbout) { // the introduction is a postcard: a rose stamp, a postmark and a signature
      const stamp = elt('div', null, 'pc-stamp');
      stamp.append(elt('span', '🌹'), elt('small', 'J-320'));
      $('pDesc').prepend(stamp, elt('div', null, 'pc-postmark'));
      if (p.signature) $('pDesc').appendChild(elt('p', p.signature, 'pc-sign'));
      $('pTitle').after(passportCard(p.passport));
    }
    let si = 0;
    fill($('pStats'), p.stats, ([v, l]) => {
      const d = elt('div'), b = elt('b');
      if (isBookPage) b.textContent = v; else countUp(b, v, 420 + si * 120);
      d.style.setProperty('--tw', `${(si++ * 0.7).toFixed(1)}s`);
      d.append(b, elt('span', l));
      return d;
    });
    $('pStats').style.display = p.stats?.length ? '' : 'none';
    $('pPointsH').textContent = p.pointsTitle || 'Highlights';
    $('pPointsH').style.display = p.points?.length ? '' : 'none';
    const asChips = !isBookPage && p.points?.length && p.points.every(t => CHIP_RE.test(t));
    $('pPoints').classList.toggle('as-chips', !!asChips);
    fill($('pPoints'), p.points, t => {
      if (!asChips) return elt('li', t);
      const [, group, items] = CHIP_RE.exec(t);
      const li = elt('li'), row = elt('div', null, 'chips');
      const langs = isAbout && /language/i.test(group);
      items.split(/,\s*/).forEach(x => row.appendChild(langs ? languageChip(x) : elt('span', x)));
      const label = elt('small', group, 'chip-label');
      if (p.pointIcons?.[group]) label.dataset.icon = p.pointIcons[group];
      li.append(label, row);
      return li;
    });
    const hasFacts = !isBookPage && p.facts?.length;
    $('pFactsH').textContent = p.factsTitle || 'Fun facts';
    $('pFactsH').style.display = hasFacts ? '' : 'none';
    $('pFacts').style.display = hasFacts ? '' : 'none';
    // a fact is a string, or { text, fancy, cite } for the highlighted closing line
    fill($('pFacts'), hasFacts ? p.facts : [], f => {
      const li = elt('li', f.text ?? f, f.fancy ? 'fancy' : '');
      if (f.icon) { li.dataset.icon = f.icon; li.classList.add('has-icon'); }
      if (f.art === 'prince') { li.prepend(princeArt()); li.classList.add('has-art'); }
      if (f.cite) li.appendChild(elt('cite', `— ${f.cite}`));
      return li;
    });
    $('pTechH').textContent = isBookPage ? 'STACK & TOOLS' : 'Built with';
    $('pTechH').style.display = p.tech?.length ? '' : 'none';
    fill($('pTech'), p.tech, t => elt('span', t));
    $('pNote').textContent = p.note || '';
    $('pNote').style.display = p.note ? '' : 'none';

    const related = (p.related || []).map((r) => entryLookup(r)).filter(Boolean)
      .map((r) => ({ label: `Related: ${r.short}`, related: r.id }));
    const linksEl = $('pLinks');
    fill(linksEl, [...(p.links || []), ...related], l => {
      const a = elt('a', l.label, l.ghost || l.related ? 'ghost' : '');
      if (l.related) { a.href = '#'; a.addEventListener('click', (ev) => { ev.preventDefault(); onEntry(l.related); }); }
      else {
        a.href = l.url;
        if (/^https?:/.test(l.url)) { a.target = '_blank'; a.rel = 'noopener'; }
        if (l.download) { a.download = typeof l.download === 'string' ? l.download : ''; a.classList.add('download'); }
        // email: also copy the address, for visitors with no mail app set up
        const addr = l.email || (l.url.startsWith('mailto:') ? l.url.slice(7) : '');
        if (addr) {
          a.classList.add('mail');
          a.title = `Write to ${addr} (the address is also copied)`;
          a.addEventListener('click', () => {
            navigator.clipboard?.writeText(addr).then(() => {
              a.textContent = 'Copied ✓';
              a.classList.add('copied');
              setTimeout(() => { a.textContent = l.label; a.classList.remove('copied'); }, 1800);
            }).catch(() => {});
          });
        }
      }
      return a;
    });

    if (isBookPage && byId.notes) {
      const bookEntries = sortEntries(byId.notes.entries).filter(e => e.kind === 'notes');
      const idx = bookEntries.findIndex(e => e.id === p.id);
      if (bookEntries.length > 1 && idx !== -1) {
        const navRow = elt('div', null, 'book-turn');
        const prevBtn = elt('button', '← Prev', 'page-btn');
        prevBtn.disabled = idx === 0;
        prevBtn.addEventListener('click', () => onEntry(bookEntries[idx - 1].id));

        const counter = elt('span', `${idx + 1} / ${bookEntries.length}`, 'page-num');

        const nextBtn = elt('button', 'Next →', 'page-btn');
        nextBtn.disabled = idx === bookEntries.length - 1;
        nextBtn.addEventListener('click', () => onEntry(bookEntries[idx + 1].id));

        navRow.append(prevBtn, counter, nextBtn);
        linksEl.appendChild(navRow);
      }
    }

    // entries with linksFirst (About me) show their buttons right under the description
    const body = panel.querySelector('.body');
    if (p.linksFirst && !isBookPage) $('pDesc').after(linksEl); else body.appendChild(linksEl);
    linksEl.classList.toggle('first', !!(p.linksFirst && !isBookPage));

    // gold shimmer on the name in About me; staggered fade-up for every regular panel
    $('pTitle').classList.toggle('shimmer', p.id === 'about');
    body.classList.remove('reveal');
    if (!isBookPage) {
      let i = 0;
      for (const k of body.children) if (k.style.display !== 'none') k.style.setProperty('--i', i++);
      void body.offsetWidth; // restart the animation on every open
      body.classList.add('reveal');
    }

    panel.scrollTop = 0;
    panel.classList.add('open');
    document.body.classList.add('panel-open');
    panel.setAttribute('aria-hidden', 'false');
  }
  
  function hidePanel() {
    const panel = $('panel');
    panel.classList.remove('open', 'book-page');
    document.body.classList.remove('panel-open', 'book-open');
    panel.setAttribute('aria-hidden', 'true');
  }

  $('close').addEventListener('click', () => onClosePanel());
  addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (listOpen()) closeList(); else onBack();
  });
  $('outsideBtn').addEventListener('click', () => onOutside());

  /* ---------- bottom bar: sections, then the current section's entries ---------- */
  const nav = $('nav');
  const catsRow = elt('div', null, 'row cats');
  const subRow = elt('div', null, 'row subs');
  nav.append(subRow, catsRow);

  for (const c of sections) {
    const b = elt('button');
    b.dataset.cat = c.id;
    b.append(elt('span', c.icon, 'ico'), c.nav);
    if (!c.entries.length) b.append(elt('span', 'soon', 'soon'));
    b.addEventListener('click', () => onSection(c.id));
    catsRow.appendChild(b);
  }

  let activeEntry = null;
  function setSection(catId) {
    nav.dataset.cat = catId;
    const c = byId[catId];
    subRow.innerHTML = '';
    if (c && !(c.id === 'home' && c.entries.length < 2)) {
      const entries = sortEntries(c.entries);
      for (const e of entries.slice(0, SUB_LIMIT)) {
        const b = elt('button', null, e.featured ? '' : 'minor');
        b.dataset.id = e.id;
        const dot = elt('span', null, 'dot');
        dot.style.background = e.color || 'var(--accent)';
        b.append(dot, e.short);
        b.addEventListener('click', () => onEntry(e.id));
        subRow.appendChild(b);
      }
      if (entries.length > SUB_LIMIT) {
        const more = elt('button', `+ ${entries.length - SUB_LIMIT} more`, 'more');
        more.addEventListener('click', () => openList(catId));
        subRow.appendChild(more);
      }
    }
    markActive();
  }
  function setActiveEntry(id) { activeEntry = id; markActive(); }
  function markActive() {
    const cat = nav.dataset.cat;
    catsRow.querySelectorAll('button').forEach((b) => b.classList.toggle('active', b.dataset.cat === cat));
    subRow.querySelectorAll('button[data-id]').forEach((b) => b.classList.toggle('active', b.dataset.id === activeEntry));
  }

  function setInside(inside, name = '') {
    $('outsideBtn').hidden = !inside;
    $('outsideBtn').title = inside ? `Back outside · ${name}` : '';
    $('roomName').textContent = inside ? name : '';
    document.body.classList.toggle('inside', inside);
  }

  let hintTimer = null;
  function hint(text, ms = 4000) {
    const h = $('hint');
    h.textContent = text;
    h.classList.add('show');
    clearTimeout(hintTimer);
    hintTimer = setTimeout(() => h.classList.remove('show'), ms);
  }

  /* ---------- list view: everything, grouped and dated ---------- */
  const list = $('list');
  const listOpen = () => list.classList.contains('open');
  function openList(scrollToCat) {
    const body = $('listBody');
    body.innerHTML = '';
    for (const c of sections) {
      const sec = elt('section');
      sec.id = `list-${c.id}`;
      // the section title takes you there (into its building, the sky, or Everlight)
      const h = elt('h3', null, 'sec-head');
      h.tabIndex = 0;
      h.title = `Go to ${c.nav}`;
      h.append(elt('span', `${c.icon} ${c.nav}`), elt('small', c.entries.length ? `${c.entries.length}` : 'coming soon'));
      const go = () => { closeList(); onSection(c.id); };
      h.addEventListener('click', go);
      h.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') go(); });
      sec.appendChild(h);
      for (const e of sortEntries(c.entries)) {
        const b = elt('button', null, 'item');
        const dot = elt('span', null, 'dot');
        dot.style.background = e.color || 'var(--accent)';
        const txt = elt('span', null, 'txt');
        txt.append(elt('b', e.title), elt('small', e.meta || ''));
        b.append(dot, txt);
        b.addEventListener('click', () => { closeList(); onEntry(e.id); });
        sec.appendChild(b);
      }
      body.appendChild(sec);
    }
    list.classList.add('open');
    list.setAttribute('aria-hidden', 'false');
    if (scrollToCat) $(`list-${scrollToCat}`)?.scrollIntoView();
  }
  function closeList() {
    list.classList.remove('open');
    list.setAttribute('aria-hidden', 'true');
  }
  $('listBtn').addEventListener('click', () => (listOpen() ? closeList() : openList()));
  $('listClose').addEventListener('click', closeList);

  // moving the mouse to the left edge of the page slides the list out; leaving it slides it back
  if (matchMedia('(hover: hover)').matches) {
    const edge = elt('div', null, 'edge-hot');
    document.body.appendChild(edge);
    let byHover = false, leaveTimer = null;
    edge.addEventListener('mouseenter', () => {
      if (listOpen()) return;
      byHover = true;
      openList();
    });
    // close only once the pointer is clearly to the right of the list (robust to flickery enter/leave events)
    addEventListener('mousemove', (ev) => {
      if (!byHover || !listOpen()) return;
      const outside = ev.clientX > list.getBoundingClientRect().right + 30;
      if (outside && !leaveTimer) leaveTimer = setTimeout(() => { closeList(); byHover = false; leaveTimer = null; }, 300);
      if (!outside && leaveTimer) { clearTimeout(leaveTimer); leaveTimer = null; }
    });
    $('listBtn').addEventListener('click', () => { byHover = false; });
  }

  setSection('home');

  return { showPanel, hidePanel, setSection, setActiveEntry, setInside, hint, openList, closeList, listOpen };
}