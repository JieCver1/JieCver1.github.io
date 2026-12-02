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

export function createUI({ sections, entryLookup, onSection, onEntry, onBack, onClosePanel, onOutside }) {
  const byId = Object.fromEntries(sections.map((c) => [c.id, c]));

  /* ---------- entry panel (or open book page for Notes) ---------- */
function showPanel(p) {
    const isBookPage = p.kind === 'notes';
    const panel = $('panel');
    panel.classList.toggle('book-page', isBookPage);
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
    fill($('pStats'), p.stats, ([v, l]) => { const d = elt('div'); d.append(elt('b', v), elt('span', l)); return d; });
    $('pStats').style.display = p.stats?.length ? '' : 'none';
    $('pPointsH').textContent = p.pointsTitle || 'Highlights';
    $('pPointsH').style.display = p.points?.length ? '' : 'none';
    fill($('pPoints'), p.points, t => elt('li', t));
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