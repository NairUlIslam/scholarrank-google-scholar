/* Scholar Lens content script: scrapes the profile, renders the analytics UI. */
(() => {
  'use strict';
  if (window.__scholarLens) return;
  window.__scholarLens = true;
  const SL = globalThis.SL;
  const api = SL.api;
  const url = new URL(location.href);
  const viewOp = url.searchParams.get('view_op');
  if (!url.searchParams.get('user') || (viewOp && viewOp !== 'list_works')) return;
  if (!document.querySelector('#gsc_a_b')) return;

  const esc = SL.escape;

  /* ---------------- icons ---------------- */
  const I = {
    logo: '<svg viewBox="0 0 24 24" fill="none"><polygon points="12,3.5 21,7.6 12,11.7 3,7.6" fill="#fff"/><path d="M6.8,9.8v2.6c0,1.2,2.3,2.2,5.2,2.2s5.2-1,5.2-2.2V9.8L12,12.2Z" fill="#e0e7ff"/><rect x="5" y="16.5" width="3.5" height="4" rx="1" fill="#c7d2fe"/><rect x="10.25" y="14.5" width="3.5" height="6" rx="1" fill="#fbbf24"/><rect x="15.5" y="12.5" width="3.5" height="8" rx="1" fill="#34d399"/></svg>',
    expand: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg>',
    refresh: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-2.64-6.36"/><path d="M21 3v6h-6"/></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>',
    gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>',
    copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>',
    download: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/></svg>',
    ext: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17 17 7M8 7h9v9"/></svg>',
    report: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 5-6"/></svg>',
    dots: '<svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>',
    journal: '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5z"/></svg>',
    conference: '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
    preprint: '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/></svg>',
    book: '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2zM22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>',
    other: '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="9"/></svg>'
  };

  const KIND_LABEL = {
    journal: 'Journal', 'journal-unverified': 'Journal', conference: 'Conference', preprint: 'Preprint',
    book: 'Book / chapter', thesis: 'Thesis', patent: 'Patent', other: 'Other'
  };
  const KIND_ICON = { journal: 'journal', 'journal-unverified': 'journal', conference: 'conference', preprint: 'preprint', book: 'book', thesis: 'book', patent: 'other', other: 'other' };
  const SJR_WHY = {
    conference: ['conference/challenge proceedings', 'conference/challenge proceedings'],
    preprint: ['preprint', 'preprints'],
    pending: ['awaiting Scopus indexing', 'awaiting Scopus indexing'],
    'not-in-scopus': ['not in Scopus', 'not in Scopus'],
    'no-quartile': ['Scopus source without a quartile', 'Scopus sources without a quartile'],
    book: ['book/chapter', 'books/chapters'],
    manual: ['set as unranked', 'set as unranked'],
    'no-data': ['SCImago data not loaded', 'SCImago data not loaded'],
    '': ['other', 'other']
  };
  const JCR_WHY = {
    'scopus-only': ['Scopus-only journal', 'Scopus-only journals'],
    conference: ['conference/challenge paper', 'conference/challenge papers'],
    preprint: ['preprint', 'preprints'],
    'not-indexed': ['not indexed in WoS', 'not indexed in WoS'],
    'no-jif': ['WoS journal without a JIF quartile', 'WoS journals without a JIF quartile'],
    'no-jcr-data': ['WoS journal (no JCR file imported)', 'WoS journals (no JCR file imported)'],
    manual: ['set as unranked', 'set as unranked'],
    'no-data': ['WoS data not loaded', 'WoS data not loaded'],
    '': ['other', 'other']
  };
  const EDITION_PRI = ['SCIE', 'SSCI', 'AHCI', 'ESCI'];

  /* ---------------- state ---------------- */
  const state = {
    papers: new Map(),
    order: [],
    results: new Map(),
    errors: new Map(),
    overrides: {},
    settings: Object.assign({}, SL.DEFAULT_SETTINGS),
    sources: { sjr: { loaded: false }, wos: { loaded: false } },
    autoDup: new Map(),
    running: false,
    runId: 0,
    fetchingAll: false,
    captcha: false,
    tab: 'overview',
    filter: 'all',
    query: '',
    editing: null,
    drawerOpen: false
  };

  /* ---------------- scraping ---------------- */
  function parseRow(tr) {
    const a = tr.querySelector('a.gsc_a_at');
    if (!a) return null;
    const href = a.getAttribute('data-href') || a.getAttribute('href') || '';
    const title = a.textContent.trim();
    const m = href.match(/citation_for_view=([^&]+)/);
    const id = m ? decodeURIComponent(m[1]) : 't:' + SL.normText(title).slice(0, 80);
    const grays = tr.querySelectorAll('td.gsc_a_t .gs_gray');
    const authors = grays[0] ? grays[0].textContent.trim() : '';
    let venue = '';
    let yearFromVenue = null;
    if (grays[1]) {
      const clone = grays[1].cloneNode(true);
      clone.querySelectorAll('.gs_oph').forEach((n) => {
        const y = n.textContent.match(/(19|20)\d{2}/);
        if (y) yearFromVenue = +y[0];
        n.remove();
      });
      venue = clone.textContent.trim();
    }
    const yEl = tr.querySelector('td.gsc_a_y .gsc_a_h, td.gsc_a_y span');
    const year = (yEl && parseInt(yEl.textContent, 10)) || yearFromVenue || null;
    const cEl = tr.querySelector('a.gsc_a_ac');
    const citations = (cEl && parseInt(cEl.textContent.replace(/\D/g, ''), 10)) || 0;
    const link = href && !href.startsWith('javascript') ? new URL(href, location.origin).href : '';
    return { id, title, authors, venue, year, citations, link };
  }

  function addPaper(p) {
    if (!p) return false;
    if (state.papers.has(p.id)) return false;
    state.papers.set(p.id, p);
    state.order.push(p.id);
    return true;
  }

  function scrapeVisible() {
    const fresh = [];
    document.querySelectorAll('#gsc_a_b tr.gsc_a_tr').forEach((tr) => {
      const p = parseRow(tr);
      if (p && addPaper(p)) fresh.push(p);
      if (p) tr.dataset.slId = p.id;
    });
    return fresh;
  }

  async function fetchAllPapers() {
    const user = url.searchParams.get('user');
    const hl = url.searchParams.get('hl') || 'en';
    const moreBtn = document.querySelector('#gsc_bpf_more');
    if (!moreBtn || moreBtn.disabled) return [];
    state.fetchingAll = true;
    const fresh = [];
    try {
      for (let cstart = 0; cstart < 2000; cstart += 100) {
        const u = `/citations?user=${encodeURIComponent(user)}&hl=${encodeURIComponent(hl)}&cstart=${cstart}&pagesize=100`;
        const r = await fetch(location.origin + u, { credentials: 'include' });
        if (!r.ok) { state.captcha = r.status === 429; break; }
        const html = await r.text();
        const doc = new DOMParser().parseFromString(html, 'text/html');
        const body = doc.querySelector('#gsc_a_b');
        if (!body) { state.captcha = true; break; }
        const rows = body.querySelectorAll('tr.gsc_a_tr');
        rows.forEach((tr) => { const p = parseRow(tr); if (p && addPaper(p)) fresh.push(p); });
        if (rows.length < 100 || (rows.length === 1 && rows[0].querySelector('.gsc_a_e'))) break;
        await new Promise((res) => setTimeout(res, 150));
      }
    } catch (_) { /* keep what we have */ }
    state.fetchingAll = false;
    return fresh;
  }

  /* ---------------- background connection ---------------- */
  let port = null;
  let pingTimer = null;
  function connect() {
    try {
      port = api.runtime.connect({ name: 'scholar-lens' });
    } catch (_) { port = null; return null; }
    port.onMessage.addListener(onPortMessage);
    port.onDisconnect.addListener(() => {
      port = null;
      if (state.running) setTimeout(() => analyze(pendingIds(), false), 500);
    });
    clearInterval(pingTimer);
    pingTimer = setInterval(() => { if (port && state.running) try { port.postMessage({ type: 'ping' }); } catch (_) {} }, 15000);
    return port;
  }

  function pendingIds() { return state.order.filter((id) => !state.results.has(id)); }

  function analyze(ids, force) {
    ids = ids || state.order;
    if (!ids.length) { state.running = false; scheduleRender(); return; }
    if (!port && !connect()) return;
    state.running = true;
    state.runId++;
    const papers = ids.map((id) => state.papers.get(id)).filter(Boolean);
    try {
      port.postMessage({ type: 'analyze', papers, force: !!force, runId: state.runId });
    } catch (_) {
      port = null;
      if (connect()) port.postMessage({ type: 'analyze', papers, force: !!force, runId: state.runId });
    }
    scheduleRender();
  }

  function onPortMessage(msg) {
    if (msg.runId && msg.runId !== state.runId) {
      if (msg.type === 'batch' && Array.isArray(msg.items)) {
        msg.items.forEach((it) => { if (it.data) state.results.set(it.id, it.data); });
      } else if (msg.type === 'result' && msg.data) state.results.set(msg.id, msg.data);
      return;
    }
    if (msg.type === 'meta' || msg.type === 'done') state.sources = msg.sources;
    if (msg.type === 'batch' && Array.isArray(msg.items)) {
      msg.items.forEach((it) => {
        if (it.data) { state.results.set(it.id, it.data); state.errors.delete(it.id); }
      });
    }
    if (msg.type === 'result') {
      if (msg.data) { state.results.set(msg.id, msg.data); state.errors.delete(msg.id); }
      else state.errors.set(msg.id, msg.error || 'error');
    }
    if (msg.type === 'done') {
      state.running = false;
      const missing = pendingIds().filter((id) => !state.errors.has(id));
      if (missing.length) analyze(missing, false);
    }
    scheduleRender();
  }

  function viewMode() {
    return state.settings.rankingView || 'both';
  }
  async function setViewMode(mode) {
    if (!['both', 'sjr', 'jcr'].includes(mode) || viewMode() === mode) return;
    state.settings.rankingView = mode;
    render();
    if (state.drawerOpen) renderDrawer(true);
    try { await api.storage.local.set({ settings: state.settings }); } catch (_) {}
  }
  function segHtml(extraCls = '') {
    const m = viewMode();
    return `<div class="seg${extraCls ? ' ' + extraCls : ''}" role="tablist" aria-label="Ranking system">
      <button data-view="both" class="${m === 'both' ? 'on' : ''}">Both</button>
      <button data-view="sjr" class="${m === 'sjr' ? 'on' : ''}">SCImago</button>
      <button data-view="jcr" class="${m === 'jcr' ? 'on' : ''}">WoS · JCR</button>
    </div>`;
  }

  /* ---------------- effective classification ---------------- */
  function computeDuplicates() {
    const groups = new Map();
    state.results.forEach((d, id) => {
      if (!d.doi || !state.papers.has(id)) return;
      if (!groups.has(d.doi)) groups.set(d.doi, []);
      groups.get(d.doi).push(id);
    });
    state.autoDup = new Map();
    groups.forEach((ids) => {
      if (ids.length < 2) return;
      const ranked = ids.slice().sort((a, b) => {
        const pa = state.papers.get(a), pb = state.papers.get(b);
        const ppa = SL.venueHints(pa.venue).preprint ? 1 : 0, ppb = SL.venueHints(pb.venue).preprint ? 1 : 0;
        return ppa - ppb || pb.citations - pa.citations;
      });
      ranked.slice(1).forEach((id) => state.autoDup.set(id, ranked[0]));
    });
  }

  function primaryEdition(eds) {
    return EDITION_PRI.find((e) => eds.includes(e)) || null;
  }

  function effective(id) {
    const d = state.results.get(id);
    if (!d) return null;
    const o = state.overrides[id] || {};
    const s = state.settings;
    const e = Object.assign({}, d);
    e.ovr = o;
    e.edited = Object.keys(o).some((k) => o[k] !== '' && o[k] != null && o[k] !== false);
    e.kind = o.kind || d.kind;
    if (o.scopus) { e.scopus = o.scopus; e.scopusWhy = 'Set manually'; }
    const journalLike = e.kind === 'journal' || e.kind === 'journal-unverified';
    e.editions = o.wosEd ? (o.wosEd === 'none' ? [] : [o.wosEd]) : (d.wos ? d.wos.editions.slice() : []);
    e.edition = primaryEdition(e.editions);

    if (o.sjrQ) { e.sjrQ = o.sjrQ === 'none' ? null : o.sjrQ; e.sjrWhy = e.sjrQ ? '' : 'manual'; }
    else if (o.kind || o.scopus) {
      const rankable = journalLike || (s.rankProceedings && ['conference', 'book'].includes(e.kind));
      if (rankable && d.sjr && d.sjr.q && e.scopus !== 'no') { e.sjrQ = d.sjr.q; e.sjrWhy = ''; }
      else {
        e.sjrQ = null;
        e.sjrWhy = !state.sources.sjr.loaded && !d.sjr ? 'no-data' : e.kind === 'conference' ? 'conference' : e.kind === 'preprint' ? 'preprint'
          : e.scopus === 'pending' ? 'pending' : !d.sjr || e.scopus === 'no' ? 'not-in-scopus' : !d.sjr.q ? 'no-quartile' : 'book';
      }
    }

    if (o.jcrQ) { e.jcrQ = o.jcrQ === 'none' ? null : o.jcrQ; e.jcrWhy = e.jcrQ ? '' : 'manual'; }
    else if (o.kind || o.wosEd || o.scopus) {
      const inWos = e.editions.length > 0;
      if (!state.sources.wos.loaded && !o.wosEd) { e.jcrQ = null; e.jcrWhy = 'no-data'; }
      else if (journalLike && inWos && d.wos && d.wos.q) { e.jcrQ = d.wos.q; e.jcrWhy = ''; }
      else {
        e.jcrQ = null;
        e.jcrWhy = e.kind === 'conference' ? 'conference' : e.kind === 'preprint' ? 'preprint' : inWos ? 'no-jif'
          : (e.scopus === 'indexed' || e.scopus === 'likely') && journalLike ? 'scopus-only' : 'not-indexed';
      }
    }
    e.jif = d.wos && d.wos.jif != null && e.editions.length ? d.wos.jif : null;
    e.dupOf = state.autoDup.get(id) || null;
    e.excluded = o.exclude != null ? !!o.exclude : !!e.dupOf;
    return e;
  }

  function formatVenueName(name) {
    const s = String(name || '').trim();
    if (!s) return '';
    if (s !== s.toLowerCase() && s !== s.toUpperCase()) return s;
    const SMALL = new Set(['a', 'an', 'and', 'as', 'at', 'but', 'by', 'for', 'from', 'in', 'into', 'nor', 'of', 'on', 'or', 'over', 'per', 'the', 'to', 'via', 'with']);
    const ACR = new Set(['ieee', 'acm', 'lncs', 'ai', 'ml', 'dna', 'mri', 'ct', 'eeg', 'ecg', 'emg', 'nlp', 'cv', 'iot', 'vlsi', 'fpga', 'gpu', 'cpu', 'bmj', 'jama', 'pnas', 'plos', 'mdpi', 'spie', 'aaai', 'ijcai', 'miccai', 'cvpr', 'iccv', 'eccv', 'neurips', 'icml', 'iclr', 'emnlp', 'acl', 'kdd', 'sigir', 'usa', 'uk', 'eu']);
    return s.toLowerCase().split(/(\s+|-|\/|:)/).map((tok, idx, arr) => {
      if (/^(\s+|-|\/|:)$/.test(tok) || !tok) return tok;
      const clean = tok.replace(/[^a-z0-9]/g, '');
      if (ACR.has(clean)) return tok.toUpperCase();
      const isEdge = idx === 0 || idx === arr.length - 1 || arr[idx - 1] === ':';
      if (!isEdge && SMALL.has(tok)) return tok;
      return tok.charAt(0).toUpperCase() + tok.slice(1);
    }).join('');
  }

  function venueLabel(p, e) {
    return formatVenueName((e && e.venue && e.venue.name) || SL.cleanScholarVenue(p.venue)) || 'Unknown venue';
  }

  function summarize() {
    const rows = state.order.map((id) => ({ p: state.papers.get(id), e: effective(id) }));
    const list = rows.filter((x) => x.e && !x.e.excluded);
    const S = {
      total: rows.length,
      analysed: rows.filter((x) => x.e).length,
      excluded: rows.filter((x) => x.e && x.e.excluded).length,
      counted: list.length,
      list,
      rows,
      kinds: {},
      editions: { SCIE: [], SSCI: [], AHCI: [], ESCI: [] },
      wosAny: [],
      wosJif: [],
      scopus: { indexed: [], likely: [], pending: [], no: [], unknown: [] },
      sjr: { Q1: [], Q2: [], Q3: [], Q4: [], QN: [] },
      sjrWhy: {},
      jcr: { Q1: [], Q2: [], Q3: [], Q4: [], QN: [] },
      jcrWhy: {},
      citations: { total: 0, wos: 0, scopus: 0, other: 0 },
      oa: 0,
      years: new Map(),
      unmatched: rows.filter((x) => x.e && !x.e.via && !x.e.sjr && !x.e.wos).length
    };
    for (const x of list) {
      const e = x.e;
      const k = e.kind === 'journal-unverified' ? 'journal' : e.kind;
      S.kinds[k] = (S.kinds[k] || 0) + 1;
      e.editions.forEach((ed) => S.editions[ed] && S.editions[ed].push(x));
      if (e.editions.length) {
        S.wosAny.push(x);
        const hasJif = e.ovr.jcrQ ? e.ovr.jcrQ !== 'none' : (e.jif != null || !!e.jcrQ);
        if (hasJif) S.wosJif.push(x);
      }
      (S.scopus[e.scopus] || S.scopus.unknown).push(x);
      if (e.sjrQ) S.sjr[e.sjrQ].push(x); else { S.sjr.QN.push(x); S.sjrWhy[e.sjrWhy || ''] = (S.sjrWhy[e.sjrWhy || ''] || 0) + 1; }
      if (e.jcrQ) S.jcr[e.jcrQ].push(x); else { S.jcr.QN.push(x); S.jcrWhy[e.jcrWhy || ''] = (S.jcrWhy[e.jcrWhy || ''] || 0) + 1; }
      S.citations.total += x.p.citations;
      if (e.editions.length) S.citations.wos += x.p.citations;
      else if (e.scopus === 'indexed' || e.scopus === 'likely') S.citations.scopus += x.p.citations;
      else S.citations.other += x.p.citations;
      if (e.venue && e.venue.doaj) S.oa++;
      const y = x.p.year || e.year;
      if (y) {
        if (!S.years.has(y)) S.years.set(y, { wos: 0, scopus: 0, other: 0 });
        const b = S.years.get(y);
        if (e.editions.length) b.wos++;
        else if (e.scopus === 'indexed' || e.scopus === 'likely') b.scopus++;
        else b.other++;
      }
    }
    return S;
  }

  /* ---------------- text summary ---------------- */
  function plural(n, one, many) { return n + ' ' + (n === 1 ? one : many || one + 's'); }
  function venueYearList(xs) {
    return xs.map((x) => venueLabel(x.p, x.e) + ', ' + (x.p.year || x.e.year || 'n.d.')).join('; ');
  }
  function whyText(map, dict) {
    const parts = Object.entries(map).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]);
    if (!parts.length) return '';
    if (parts.length === 1) return dict[parts[0][0]] ? dict[parts[0][0]][1] : parts[0][0];
    return parts.map(([k, n]) => n + ' ' + (dict[k] ? dict[k][n === 1 ? 0 : 1] : k)).join(' + ');
  }
  function editionNote(xs) {
    const c = {};
    xs.forEach((x) => { const ed = x.e.edition || 'WoS'; c[ed] = (c[ed] || 0) + 1; });
    const keys = Object.keys(c);
    if (!keys.length) return '';
    if (keys.length === 1) return ' (' + keys[0] + ')';
    return ' (' + keys.map((k) => c[k] + ' ' + k).join(', ') + ')';
  }
  function scopusParts(S) {
    const xs = S.scopus.indexed.concat(S.scopus.likely);
    const journals = xs.filter((x) => x.e.kind === 'journal' || x.e.kind === 'journal-unverified').length;
    const confs = xs.filter((x) => x.e.kind === 'conference');
    const others = xs.length - journals - confs.length;
    const parts = [];
    if (journals) parts.push(plural(journals, 'journal'));
    const byPub = {};
    confs.forEach((x) => { const k = x.e.venue.publisherShort || ''; byPub[k] = (byPub[k] || 0) + 1; });
    Object.entries(byPub).forEach(([pub, n]) => parts.push(n + ' ' + (pub ? pub + ' ' : '') + (n === 1 ? 'conference paper' : 'conference papers')));
    if (others) parts.push(plural(others, 'other document'));
    return parts.join(' + ');
  }

  function textSummary(S) {
    const src = state.sources;
    const mode = viewMode();
    const showWos = mode !== 'sjr';
    const showSjr = mode !== 'jcr';
    const L = ['Summary Counts', ''];
    if (showWos) {
      if (!src.wos.loaded) {
        L.push('SCI / SCIE (Web of Science): not available — import a Web of Science journal list in ScholarRank settings.', '');
      } else {
        L.push('SCI / SCIE (Web of Science): ' + S.editions.SCIE.length + (S.editions.SCIE.length ? ' (' + venueYearList(S.editions.SCIE) + ')' : '') + '.', '');
        if (S.editions.SSCI.length) L.push('SSCI (Web of Science): ' + S.editions.SSCI.length + ' (' + venueYearList(S.editions.SSCI) + ').', '');
        if (S.editions.AHCI.length) L.push('AHCI (Web of Science): ' + S.editions.AHCI.length + ' (' + venueYearList(S.editions.AHCI) + ').', '');
        L.push('ESCI (Web of Science Core Collection, JCR-ranked): ' + S.editions.ESCI.length + (S.editions.ESCI.length ? ' (' + venueYearList(S.editions.ESCI) + ')' : '') +
          '. Strict SCIE-only checks count ' + S.editions.SCIE.length + '; checks counting all WoS Core Collection journals with a Journal Impact Factor count ' + S.wosJif.length + '.', '');
      }
    }
    if (showSjr) {
      if (!src.sjr.loaded && !src.scopusKey) {
        L.push('Scopus: not available — load the SCImago data or add a Scopus API key in settings.', '');
      } else {
        const idx = S.scopus.indexed.length + S.scopus.likely.length;
        let line = 'Scopus: ' + idx + ' currently indexed' + (idx ? ' (' + scopusParts(S) + ')' : '');
        if (S.scopus.likely.length) line += ', of which ' + S.scopus.likely.length + ' inferred from publisher proceedings';
        if (S.scopus.pending.length) {
          const names = [...new Set(S.scopus.pending.map((x) => SL.cleanScholarVenue(x.p.venue) || venueLabel(x.p, x.e)))].join(' and ');
          const hasProc = /proceedings\b/i.test(names);
          line += ', rising to ' + (idx + S.scopus.pending.length) + ' once the ' + names + (hasProc ? '' : ' proceedings') + ' are indexed';
        }
        L.push(line + '.', '');
        const sw = whyText(S.sjrWhy, SJR_WHY);
        L.push('Quartiles under Scopus / SCImago (SJR Best Quartile): ' + S.sjr.Q1.length + ' Q1, ' + S.sjr.Q2.length + ' Q2, ' + S.sjr.Q3.length + ' Q3, ' + S.sjr.Q4.length + ' Q4, and ' +
          S.sjr.QN.length + ' unranked' + (S.sjr.QN.length && sw ? ' (' + sw + ')' : '') + '.', '');
      }
    }
    if (showWos && src.wos.loaded) {
      const jw = whyText(S.jcrWhy, JCR_WHY);
      L.push('Quartiles under Web of Science / Clarivate JCR: ' +
        SL.QUARTILES.map((q) => S.jcr[q].length + ' ' + q + (S.jcr[q].length ? editionNote(S.jcr[q]) : '')).join(', ') +
        ', and ' + S.jcr.QN.length + ' unranked' + (S.jcr.QN.length && jw ? ' (' + jw + ')' : '') + '.', '');
    }
    const foot = [];
    if (showSjr && src.sjr.loaded) foot.push('SCImago SJR ' + (src.sjr.year || ''));
    if (showWos && src.wos.loaded) foot.push('Clarivate ' + (src.wos.hasJcr ? 'JCR ' : 'MJL ') + (src.wos.year || ''));
    L.push('Based on ' + S.counted + ' of ' + S.total + ' papers' + (S.excluded ? ' (' + S.excluded + ' excluded)' : '') + (foot.length ? '; data: ' + foot.join(', ') : '') + '.');
    return L.join('\n').trim();
  }

  /* ---------------- UI scaffolding ---------------- */
  function appendHtml(root, html) {
    const tpl = document.createElement('template');
    tpl.innerHTML = html;
    root.appendChild(tpl.content);
  }

  function makeHost(tag, cls, css) {
    const host = document.createElement(tag);
    host.className = cls;
    const root = host.attachShadow({ mode: 'open' });
    const st = document.createElement('style');
    st.textContent = css;
    root.appendChild(st);
    return { host, root };
  }

  // Overlay (popover, drawer, toast, fab)
  const overlay = makeHost('div', 'sl-overlay', SL.MAIN_CSS);
  appendHtml(overlay.root, `
    <div class="pop" role="tooltip"></div>
    <div class="scrim"></div>
    <aside class="drawer" aria-label="ScholarRank report">
      <div class="d-head"></div>
      <div class="d-body"></div>
      <div class="d-foot"></div>
    </aside>
    <button class="fab" title="Open ScholarRank report"><span class="logo">${I.logo}</span><span class="fab-t">Indexing insights</span></button>
    <div class="toast"></div>`);
  document.documentElement.appendChild(overlay.host);
  const $o = (sel) => overlay.root.querySelector(sel);
  const pop = $o('.pop'), scrim = $o('.scrim'), drawer = $o('.drawer'), fab = $o('.fab'), toastEl = $o('.toast');

  // Sidebar card
  const cardHost = makeHost('div', 'sl-card-host', SL.MAIN_CSS);
  appendHtml(cardHost.root, '<section class="card"></section>');
  const cardEl = cardHost.root.querySelector('.card');
  (function mountCard() {
    const rsb = document.querySelector('.gsc_rsb');
    const cit = document.querySelector('#gsc_rsb_cit');
    if (rsb && cit && cit.parentNode === rsb) rsb.insertBefore(cardHost.host, cit);
    else if (rsb) rsb.insertBefore(cardHost.host, rsb.firstChild);
    else {
      const art = document.querySelector('#gsc_art');
      art.parentNode.insertBefore(cardHost.host, art);
      cardHost.host.style.cssText = 'display:block;max-width:420px;margin:12px 16px 0';
    }
  })();
  new IntersectionObserver((entries) => {
    const vis = entries[0].isIntersecting;
    fab.classList.toggle('show', !vis && !state.drawerOpen);
  }).observe(cardHost.host);

  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toast.t);
    toast.t = setTimeout(() => toastEl.classList.remove('show'), 1800);
  }

  async function copyText(text) {
    try { await navigator.clipboard.writeText(text); }
    catch (_) {
      const ta = document.createElement('textarea');
      ta.value = text; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove();
    }
    toast('Summary copied to clipboard');
  }

  function openOptions() {
    try { api.runtime.sendMessage({ type: 'openOptions' }); } catch (_) { toast('Extension was reloaded — refresh the page'); }
  }

  /* ---------------- pills ---------------- */
  const fmt = (n, d = 2) => (n == null ? '' : Number(n).toFixed(d).replace(/\.?0+$/, (m) => (m.startsWith('.') && d > 1 ? '' : m)));
  function fmtSjr(v) { return v == null ? '' : v >= 10 ? v.toFixed(1) : v.toFixed(2); }
  function fmtJif(v) { return v == null ? '' : v >= 100 ? v.toFixed(0) : v.toFixed(1); }

  function pillsHtml(p, e, opts = {}) {
    if (!e) {
      if (state.errors.has(p.id)) return '<span class="pill muted"><span>Lookup failed</span></span>';
      return '<span class="skel" style="width:58px"></span><span class="skel" style="width:86px"></span><span class="skel" style="width:66px"></span>';
    }
    const s = state.settings;
    const mode = opts.forceBoth ? 'both' : viewMode();
    const showWos = mode !== 'sjr';
    const showSjr = mode !== 'jcr';
    const out = [];
    if (e.excluded) out.push(`<span class="pill muted"><span>${e.dupOf ? 'Duplicate' : 'Excluded'}</span></span>`);
    if (showWos) {
      e.editions.slice().sort((a, b) => EDITION_PRI.indexOf(a) - EDITION_PRI.indexOf(b)).forEach((ed, i) => {
        let h = `<span class="pill ${ed.toLowerCase()}"><span>${ed}</span>`;
        if (i === 0 && e.jcrQ) h += `<span class="q ${e.jcrQ}">${e.jcrQ}</span>`;
        if (i === 0 && s.showJif && e.jif != null) h += `<span class="sub">IF ${fmtJif(e.jif)}</span>`;
        out.push(h + '</span>');
      });
    }
    if (showSjr) {
      if (e.scopus === 'indexed') {
        let h = '<span class="pill scopus"><span>Scopus</span>';
        if (e.sjrQ) h += `<span class="q ${e.sjrQ}">${e.sjrQ}</span>`;
        if (s.showCiteScore && e.sjr && e.sjr.citeScore != null) h += `<span class="sub">CS ${fmtJif(e.sjr.citeScore)}</span>`;
        if (s.showSjrValue && e.sjrQ && e.sjr && e.sjr.sjr != null) h += `<span class="sub">SJR ${fmtSjr(e.sjr.sjr)}</span>`;
        out.push(h + '</span>');
      } else if (e.scopus === 'likely') out.push('<span class="pill scopus dotted"><span>Scopus</span><span class="sub">likely</span></span>');
      else if (e.scopus === 'pending') out.push('<span class="pill scopus dashed ghost"><span>Scopus</span><span class="sub">pending</span></span>');
    }
    const kind = e.kind || 'other';
    let kl = KIND_LABEL[kind] || 'Other';
    if (kind === 'conference' && e.venue.publisherShort && e.venue.publisherShort.length < 14) kl += ' · ' + e.venue.publisherShort;
    out.push(`<span class="pill kind"><span>${I[KIND_ICON[kind]] || ''}${esc(kl)}</span></span>`);
    if (e.venue && e.venue.doaj) out.push('<span class="pill oa"><span>OA</span></span>');
    if (kind !== 'preprint') {
      if (mode === 'both' && !e.editions.length && e.scopus === 'no') out.push('<span class="pill muted"><span>Not indexed</span></span>');
      else if (mode === 'jcr' && !e.editions.length) out.push('<span class="pill muted"><span>Not in WoS</span></span>');
      else if (mode === 'sjr' && e.scopus === 'no') out.push('<span class="pill muted"><span>Not in Scopus</span></span>');
    }
    if (!e.via && !e.sjr && !e.wos && !e.edited) out.push('<span class="pill warn"><span>Unverified</span></span>');
    else if (e.warnings && e.warnings.length && !opts.noWarn && !e.edited) out.push('<span class="pill warn" title="See details"><span>!</span></span>');
    if (e.edited) out.push('<span class="pill muted"><span>Edited</span></span>');
    return out.join('');
  }

  /* ---------------- row badges ---------------- */
  const rowHosts = new Map();
  function decorateRows() {
    if (!state.settings.showRowBadges) {
      rowHosts.forEach((h) => h.host.remove());
      rowHosts.clear();
      return;
    }
    document.querySelectorAll('#gsc_a_b tr.gsc_a_tr').forEach((tr) => {
      let id = tr.dataset.slId;
      if (!id) {
        const p = parseRow(tr);
        if (!p) return;
        if (addPaper(p)) analyze([p.id]);
        id = tr.dataset.slId = p.id;
      }
      const td = tr.querySelector('td.gsc_a_t');
      let h = rowHosts.get(id);
      if (!h || !td.contains(h.host)) {
        h = makeHost('div', 'sl-row-host', SL.ROW_CSS);
        appendHtml(h.root, '<div class="row"></div>');
        h.rowEl = h.root.querySelector('.row');
        h.rowEl.addEventListener('mouseenter', () => showPop(id, h.rowEl, false));
        h.rowEl.addEventListener('mouseleave', hidePopSoon);
        h.rowEl.addEventListener('click', (ev) => {
          if (ev.target.closest('.more')) { openDrawer('papers'); state.editing = id; state.query = ''; renderDrawer(); scrollToPaper(id); return; }
          ev.stopPropagation();
          if (popFor === id && pop.classList.contains('show')) { pop.classList.remove('show'); popFor = null; }
          else showPop(id, h.rowEl, true);
        });
        td.appendChild(h.host);
        rowHosts.set(id, h);
      }
      const p = state.papers.get(id);
      const e = effective(id);
      const html = pillsHtml(p, e) + (e ? `<button class="more" title="Edit / details">${I.dots}</button>` : '');
      if (h.last !== html) { h.rowEl.innerHTML = html; h.last = html; }
      h.rowEl.classList.toggle('excluded', !!(e && e.excluded));
    });
  }

  /* ---------------- popover ---------------- */
  let popTimer = null, popFor = null;
  function hidePopSoon() {
    clearTimeout(popTimer);
    popTimer = setTimeout(() => { pop.classList.remove('show'); popFor = null; }, 220);
  }
  pop.addEventListener('mouseenter', () => clearTimeout(popTimer));
  pop.addEventListener('mouseleave', hidePopSoon);
  pop.addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-act]');
    if (!b) return;
    if (b.dataset.act === 'edit') { const id = b.dataset.id; pop.classList.remove('show'); popFor = null; openDrawer('papers'); state.editing = id; renderDrawer(); scrollToPaper(id); }
    else if (b.dataset.act === 'opt') { pop.classList.remove('show'); popFor = null; openOptions(); }
    else if (b.dataset.act === 'closepop') { pop.classList.remove('show'); popFor = null; }
  });
  document.addEventListener('click', (ev) => {
    if (!pop.classList.contains('show')) return;
    const path = ev.composedPath ? ev.composedPath() : [];
    if (path.includes(pop) || path.some((n) => n && n.classList && n.classList.contains('sl-row-host'))) return;
    pop.classList.remove('show');
    popFor = null;
  });

  function catsHtml(str) {
    if (!str) return '';
    const items = String(str).split(/;\s*/).filter(Boolean).slice(0, 8);
    return '<div class="cats">' + items.map((c) => {
      const m = c.match(/^(.*?)\s*\((Q[1-4])\)\s*$/);
      return m ? `<span class="cat">${esc(m[1])}<span class="q ${m[2]}">${m[2]}</span></span>` : `<span class="cat">${esc(c)}</span>`;
    }).join('') + '</div>';
  }

  function popHtml(p, e) {
    if (!e) return `<div class="kicker">Analysing…</div><h4>${esc(p.title)}</h4><div class="meta">Looking up venue metadata and rankings.</div>`;
    const v = e.venue || {};
    const kind = KIND_LABEL[e.kind] || 'Other';
    const issns = (v.issns || []).map(SL.fmtIssn).join(' · ');
    const metaBits = [v.publisher ? esc(v.publisher) : '', issns ? 'ISSN ' + esc(issns) : '', v.doaj ? 'DOAJ open access' : ''].filter(Boolean).join(' · ');
    let h = `<div class="kicker">${I[KIND_ICON[e.kind]] || ''} ${esc(kind)}${e.year ? ' · ' + e.year : ''}${e.edited ? ' · edited' : ''}<span class="sp"></span><button class="pop-x" data-act="closepop" aria-label="Close">${I.close}</button></div>
      <h4>${esc(venueLabel(p, e))}</h4>`;
    if (v.series && v.series !== v.name) h += `<div class="meta">${esc(v.series)}</div>`;
    if (metaBits) h += `<div class="meta">${metaBits}</div>`;

    const wosSec = (() => {
      let sHtml = '<div class="sec"><div class="sec-h"><span class="t">Web of Science · JCR</span>';
      if (e.editions.length) sHtml += e.editions.map((ed) => `<span class="pill ${ed.toLowerCase()}"><span>${ed}</span></span>`).join('') + (e.jcrQ ? `<span class="pill"><span class="q ${e.jcrQ}">${e.jcrQ}</span></span>` : '');
      sHtml += '</div>';
      if (!state.sources.wos.loaded && !e.ovr.wosEd) sHtml += '<div class="why">Web of Science lists not imported. <span class="link" data-act="opt">Import in settings</span>.</div>';
      else if (e.editions.length) {
        const w = e.wos || {};
        sHtml += '<dl class="kv">';
        if (e.jif != null) sHtml += `<dt>JIF${w.year ? ' ' + w.year : ''}</dt><dd><b>${fmtJif(e.jif)}</b></dd>`;
        sHtml += `<dt>JIF quartile</dt><dd>${e.jcrQ || '—'}</dd>`;
        if (w.by) sHtml += `<dt>Matched by</dt><dd>${esc(w.by)}</dd>`;
        sHtml += '</dl>';
        if (w.cats && w.cats.length) {
          sHtml += '<div class="cats">' + w.cats.slice(0, 6).map((c) => {
            const meta = c[1] ? (/^\d+\/\d+$/.test(c[1]) ? ' #' + c[1] : ' · ' + c[1]) : '';
            return `<span class="cat">${esc(c[0])}${meta ? `<span class="sub">${esc(meta)}</span>` : ''}${c[2] ? `<span class="q ${c[2]}">${c[2]}</span>` : ''}</span>`;
          }).join('') + '</div>';
        }
      } else sHtml += `<div class="why">Not in imported WoS Core Collection lists${e.jcrWhy && JCR_WHY[e.jcrWhy] ? ' — ' + JCR_WHY[e.jcrWhy][0] : ''}.</div>`;
      return sHtml + '</div>';
    })();

    const scopusSec = (() => {
      const scopusLabel = { indexed: 'Indexed', likely: 'Likely indexed', pending: 'Pending', no: 'Not indexed', unknown: 'Unknown' }[e.scopus] || 'Unknown';
      let sHtml = `<div class="sec"><div class="sec-h"><span class="t">Scopus · SCImago</span><span class="pill scopus ${e.scopus === 'pending' ? 'dashed' : e.scopus === 'likely' ? 'dotted' : ''}"><span>${scopusLabel}</span></span>${e.sjrQ ? `<span class="pill"><span class="q ${e.sjrQ}">${e.sjrQ}</span></span>` : ''}</div>`;
      if (e.sjr) {
        const j = e.sjr;
        sHtml += '<dl class="kv">';
        if (j.citeScore != null) sHtml += `<dt>CiteScore</dt><dd><b>${fmtJif(j.citeScore)}</b></dd>`;
        if (j.sjr != null) sHtml += `<dt>SJR${j.year ? ' ' + j.year : ''}</dt><dd><b>${fmtSjr(j.sjr)}</b>${j.q ? ' · best quartile ' + j.q : ''}</dd>`;
        if (j.h != null) sHtml += `<dt>H-index</dt><dd>${j.h}</dd>`;
        if (j.type) sHtml += `<dt>Source type</dt><dd>${esc(j.type)}</dd>`;
        if (j.coverage) sHtml += `<dt>Coverage</dt><dd>${esc(j.coverage)}</dd>`;
        if (j.country) sHtml += `<dt>Country</dt><dd>${esc(j.country)}</dd>`;
        sHtml += '</dl>' + catsHtml(j.categories);
        if (!e.sjrQ && e.sjrWhy) sHtml += `<div class="why">Counted as unranked: ${esc((SJR_WHY[e.sjrWhy] || ['other'])[0])}${e.sjrWhy === 'conference' && j.q ? ' (series quartile ' + j.q + ' ignored — change in settings)' : ''}.</div>`;
      }
      if (e.scopusWhy) sHtml += `<div class="why">${esc(e.scopusWhy)}</div>`;
      if (e.scopusApi) sHtml += `<div class="why">Scopus API: ${esc(e.scopusApi)}</div>`;
      return sHtml + '</div>';
    })();

    h += viewMode() === 'sjr' ? scopusSec + wosSec : wosSec + scopusSec;

    if (e.warnings && e.warnings.length) h += '<div class="warn-box">' + e.warnings.map(esc).join('<br>') + '</div>';
    if (e.dupOf) h += `<div class="warn-box">Same DOI as “${esc((state.papers.get(e.dupOf) || {}).title || '')}” — excluded as a duplicate.</div>`;

    h += `<div class="sec why">Matched via ${esc(e.via || 'Scholar venue only')}${e.via ? ' · title match ' + Math.round((e.sim || 0) * 100) + '%' : ''}${e.doi ? ' · ' + esc(e.doi) : ''}</div>`;
    h += '<div class="links">';
    h += `<button class="chip-link" data-act="edit" data-id="${esc(e.id)}">Edit classification</button>`;
    if (e.doi) h += `<a class="chip-link" target="_blank" rel="noopener" href="https://doi.org/${esc(e.doi)}">DOI ${I.ext}</a>`;
    if (e.sjr && e.sjr.sid) h += `<a class="chip-link" target="_blank" rel="noopener" href="https://www.scimagojr.com/journalsearch.php?q=${encodeURIComponent(e.sjr.sid)}&tip=sid">SCImago ${I.ext}</a>`;
    const issn1 = (v.issns || [])[0];
    if (issn1) h += `<a class="chip-link" target="_blank" rel="noopener" href="https://mjl.clarivate.com/search-results?issn=${SL.fmtIssn(issn1)}">MJL ${I.ext}</a>`;
    if (issn1) h += `<a class="chip-link" target="_blank" rel="noopener" href="https://www.scopus.com/sources?query=${SL.fmtIssn(issn1)}">Scopus ${I.ext}</a>`;
    h += '</div>';
    return h;
  }

  function showPop(id, anchor, immediate) {
    clearTimeout(popTimer);
    const open = () => {
      const p = state.papers.get(id);
      if (!p) return;
      popFor = id;
      pop.innerHTML = popHtml(p, effective(id));
      const r = anchor.getBoundingClientRect();
      const pw = Math.min(375, window.innerWidth - 24);
      let left = Math.min(Math.max(12, r.left), window.innerWidth - pw - 12);
      pop.style.left = left + 'px';
      pop.style.top = '0px';
      pop.classList.add('show');
      const ph = pop.offsetHeight;
      let top = r.bottom + 8;
      if (top + ph > window.innerHeight - 12) top = Math.max(12, r.top - ph - 8);
      pop.style.top = top + 'px';
    };
    if (immediate) open(); else popTimer = setTimeout(open, 160);
  }

  /* ---------------- sidebar card ---------------- */
  function barHtml(S, key, interactive = false) {
    const b = S[key];
    const total = S.counted || 1;
    const segs = ['Q1', 'Q2', 'Q3', 'Q4', 'QN'].map((q) => {
      if (!b[q].length) return '';
      const f = interactive ? ` data-filter="${q === 'QN' ? 'unranked' : q}"` : '';
      return `<i class="${q}"${f} style="flex-grow:${b[q].length / total}" title="${q === 'QN' ? 'Unranked' : q}: ${b[q].length}${interactive ? ' — click to view' : ''}"></i>`;
    }).join('');
    return `<div class="bar">${segs}</div>`;
  }
  function legendHtml(S, key) {
    const b = S[key];
    return '<div class="legend num">' + ['Q1', 'Q2', 'Q3', 'Q4'].map((q) => `<span data-filter="${q}" title="Filter ${q} papers"><i class="dot ${q}"></i>${q} <b>${b[q].length}</b></span>`).join('') +
      `<span data-filter="unranked" title="Filter unranked papers"><i class="dot QN"></i>Unranked <b>${b.QN.length}</b></span></div>`;
  }

  function renderCard(S) {
    const src = state.sources;
    const mode = viewMode();
    const showWos = mode !== 'sjr';
    const showSjr = mode !== 'jcr';
    const total = S.total || 0;
    const done = S.analysed;
    const pct = total ? Math.round((done / total) * 100) : 0;
    const running = state.running || state.fetchingAll;
    const wosOn = src.wos.loaded || S.wosAny.length;
    const scopusOn = src.sjr.loaded || src.scopusKey || S.scopus.indexed.length;
    const scopusN = S.scopus.indexed.length + S.scopus.likely.length;
    const dash = '<span style="opacity:.35">—</span>';
    const dsBits = [];
    if (showSjr && src.sjr.loaded) dsBits.push('SJR ' + (src.sjr.year || ''));
    if (showWos && src.wos.loaded) dsBits.push((src.wos.hasJcr ? 'JCR ' : 'WoS ') + (src.wos.year || ''));
    const subtitle = dsBits.length ? dsBits.join(' · ') : 'Indexing insights';

    let h = `<div class="hdr">
        <span class="logo">${I.logo}</span>
        <div class="brand"><b>ScholarRank</b><small>${esc(subtitle.trim())}</small></div>
        <span class="sp"></span>
        <button class="icon-btn ${running ? 'spin' : ''}" data-act="refresh" title="Re-analyse">${I.refresh}</button>
        <button class="icon-btn" data-act="open" title="Open full report">${I.expand}</button>
      </div>` + segHtml();
    if (running || pct < 100) {
      h += `<div class="progress"><i style="width:${Math.max(4, pct)}%"></i></div>
        <div class="status num"><span>${state.fetchingAll ? 'Collecting all papers…' : running ? 'Enriching venues…' : 'Waiting…'}</span><span>${done}/${total}</span></div>`;
    }
    if (mode === 'sjr') {
      h += `<div class="tiles num">
          <div class="tile scopus" data-filter="scopus" title="Scopus-indexed papers${S.scopus.pending.length ? ' (+ pending)' : ''}"><div class="v">${scopusOn ? scopusN : dash}${S.scopus.pending.length ? `<sup>+${S.scopus.pending.length}</sup>` : ''}</div><div class="l">Scopus</div></div>
          <div class="tile q1" data-filter="Q1" title="SJR Q1 journals"><div class="v">${scopusOn ? S.sjr.Q1.length : dash}</div><div class="l">SJR Q1</div></div>
          <div class="tile q2" data-filter="Q2" title="SJR Q2 journals"><div class="v">${scopusOn ? S.sjr.Q2.length : dash}</div><div class="l">SJR Q2</div></div>
          <div class="tile qn" data-filter="unranked" title="Unranked papers under SJR"><div class="v">${scopusOn ? S.sjr.QN.length : dash}</div><div class="l">Unranked</div></div>
        </div>`;
    } else if (mode === 'jcr') {
      h += `<div class="tiles num">
          <div class="tile scie" data-filter="SCIE" title="Papers in SCIE (Science Citation Index Expanded) journals"><div class="v">${wosOn ? S.editions.SCIE.length : dash}</div><div class="l">SCIE</div></div>
          <div class="tile esci" data-filter="ESCI" title="Papers in ESCI (Emerging Sources Citation Index) journals"><div class="v">${wosOn ? S.editions.ESCI.length : dash}</div><div class="l">ESCI</div></div>
          <div class="tile jif" data-filter="wos" title="All WoS Core Collection journals with a Journal Impact Factor"><div class="v">${wosOn ? S.wosJif.length : dash}</div><div class="l">WoS · JIF</div></div>
          <div class="tile q1" data-filter="Q1" title="JCR Q1 journals"><div class="v">${wosOn ? S.jcr.Q1.length : dash}</div><div class="l">JCR Q1</div></div>
        </div>`;
    } else {
      h += `<div class="tiles num">
          <div class="tile scie" data-filter="SCIE" title="Papers in SCIE (Science Citation Index Expanded) journals"><div class="v">${wosOn ? S.editions.SCIE.length : dash}</div><div class="l">SCIE</div></div>
          <div class="tile esci" data-filter="ESCI" title="Papers in ESCI (Emerging Sources Citation Index) journals"><div class="v">${wosOn ? S.editions.ESCI.length : dash}</div><div class="l">ESCI</div></div>
          <div class="tile scopus" data-filter="scopus" title="Scopus-indexed papers${S.scopus.pending.length ? ' (+ pending)' : ''}"><div class="v">${scopusOn ? scopusN : dash}${S.scopus.pending.length ? `<sup>+${S.scopus.pending.length}</sup>` : ''}</div><div class="l">Scopus</div></div>
          <div class="tile jif" data-filter="wos" title="All WoS Core Collection journals with a Journal Impact Factor"><div class="v">${wosOn ? S.wosJif.length : dash}</div><div class="l">WoS · JIF</div></div>
        </div>`;
    }
    h += '<div class="bars">';
    if (showSjr && scopusOn) h += `<div><div class="bar-row"><span class="bar-label">SJR</span>${barHtml(S, 'sjr', true)}</div>${legendHtml(S, 'sjr')}</div>`;
    if (showWos && wosOn) h += `<div><div class="bar-row"><span class="bar-label">JCR</span>${barHtml(S, 'jcr', true)}</div>${legendHtml(S, 'jcr')}</div>`;
    h += '</div>';
    const k = S.kinds;
    const mixParts = [['journal', 'journal', 'journals'], ['conference', 'conference', 'conferences'], ['preprint', 'preprint', 'preprints'], ['book', 'book/chapter', 'books/chapters'], ['thesis', 'thesis', 'theses'], ['patent', 'patent', 'patents'], ['other', 'other', 'other']]
      .filter(([key]) => k[key]).map(([key, one, many]) => `<span><b>${k[key]}</b> ${k[key] === 1 ? one : many}</span>`);
    if (mixParts.length) h += `<div class="mix num">${mixParts.join('')}</div>`;

    if (!src.sjr.loaded && !src.scopusKey && !running) h += '<div class="banner">Load the free <b>SCImago</b> dataset to see Scopus indexing and SJR quartiles. <a data-act="opt">Set up →</a></div>';
    else if (!src.wos.loaded && !running) h += '<div class="banner info">Import your <b>Web of Science</b> journal lists to unlock SCIE / ESCI and JCR quartiles. <a data-act="opt">Import →</a></div>';
    if (state.captcha) h += '<div class="banner">Scholar limited background loading, so only the visible papers were analysed. Click “Show more” to include the rest.</div>';

    h += `<div class="actions">
        <button class="btn primary" data-act="open">${I.report} Full report</button>
        <button class="btn" data-act="copy">${I.copy} Copy summary</button>
      </div>`;
    cardEl.innerHTML = h;
  }

  cardEl.addEventListener('click', (ev) => {
    const t = ev.target.closest('[data-view],[data-act],[data-filter]');
    if (!t) return;
    if (t.dataset.view) { setViewMode(t.dataset.view); return; }
    if (t.dataset.filter) { state.filter = t.dataset.filter; openDrawer('papers'); return; }
    const a = t.dataset.act;
    if (a === 'open') openDrawer('overview');
    else if (a === 'copy') copyText(textSummary(summarize()));
    else if (a === 'refresh') { state.results.clear(); state.errors.clear(); analyze(state.order, true); render(); }
    else if (a === 'opt') openOptions();
  });
  fab.addEventListener('click', () => openDrawer('overview'));

  /* ---------------- drawer ---------------- */
  function openDrawer(tab) {
    state.tab = tab || state.tab;
    state.drawerOpen = true;
    drawer.classList.add('open');
    scrim.classList.add('open');
    fab.classList.remove('show');
    renderDrawer(true);
  }
  function closeDrawer() {
    state.drawerOpen = false;
    state.editing = null;
    drawer.classList.remove('open');
    scrim.classList.remove('open');
  }
  scrim.addEventListener('click', closeDrawer);
  document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && state.drawerOpen) closeDrawer(); });

  function scrollToPaper(id) {
    requestAnimationFrame(() => {
      const el = overlay.root.querySelector(`.prow[data-id="${CSS.escape(id)}"]`);
      if (el) el.scrollIntoView({ block: 'center' });
    });
  }

  function chipList(xs) {
    if (!xs.length) return '';
    return '<div class="chips">' + xs.map((x) => `<span class="vchip">${esc(venueLabel(x.p, x.e))}<i>${x.p.year || x.e.year || ''}</i></span>`).join('') + '</div>';
  }

  function sumItem(cls, num, label, title, body, chips) {
    return `<div class="sum-item"><div class="sum-num ${cls}"><div style="text-align:center"><b class="num">${num}</b><br><small>${label}</small></div></div>
      <div><h5>${title}</h5><p>${body}</p>${chips || ''}</div></div>`;
  }

  function qcard(S, key, title, subtitle, whyDict, whyMap, editionNotes) {
    const b = S[key];
    const cols = ['Q1', 'Q2', 'Q3', 'Q4', 'QN'].map((q) => `<div class="qcol ${q}"><div class="v num">${b[q].length}</div><div class="l">${q === 'QN' ? 'UNRANKED' : q}</div><div class="e">${editionNotes && q !== 'QN' && b[q].length ? esc(editionNote(b[q]).replace(/[()]/g, '').trim()) : ''}</div></div>`).join('');
    const why = whyText(whyMap, whyDict);
    return `<div class="qcard"><div class="qcard-h"><b>${title}</b><span>${subtitle}</span></div>
      <div class="qcols">${cols}</div>${barHtml(S, key)}
      ${b.QN.length && why ? `<div class="breakdown">Unranked: <b>${esc(why)}</b></div>` : ''}</div>`;
  }

  function donutSvg(parts) {
    const total = parts.reduce((a, p) => a + p.n, 0) || 1;
    const R = 15.9155, C = 100;
    let off = 25;
    const circles = parts.filter((p) => p.n).map((p) => {
      const len = (p.n / total) * C;
      const s = `<circle cx="21" cy="21" r="${R}" fill="none" stroke="${p.c}" stroke-width="5.5" stroke-dasharray="${Math.max(0, len - 0.8)} ${C - Math.max(0, len - 0.8)}" stroke-dashoffset="${off}" stroke-linecap="butt"/>`;
      off -= len;
      return s;
    }).join('');
    return `<svg viewBox="0 0 42 42"><circle cx="21" cy="21" r="${R}" fill="none" stroke="#f1f5f9" stroke-width="5.5"/>${circles}
      <text x="21" y="22.5" text-anchor="middle" font-size="8" font-weight="750" fill="#0f172a" font-family="inherit">${total}</text>
      <text x="21" y="28" text-anchor="middle" font-size="3" fill="#94a3b8" font-family="inherit" letter-spacing=".3">PAPERS</text></svg>`;
  }

  function yearsSvg(S) {
    const ys = [...S.years.keys()].sort((a, b) => a - b);
    if (!ys.length) return '<div class="empty">No dated papers yet.</div>';
    const span = [];
    for (let y = ys[0]; y <= ys[ys.length - 1]; y++) span.push(y);
    const max = Math.max(...span.map((y) => { const b = S.years.get(y); return b ? b.wos + b.scopus + b.other : 0; }), 1);
    const W = 520, H = 110, pad = 16, bw = Math.min(34, (W - 10) / span.length - 6);
    const step = (W - 10) / span.length;
    let g = '';
    span.forEach((y, i) => {
      const b = S.years.get(y) || { wos: 0, scopus: 0, other: 0 };
      const x = 5 + i * step + (step - bw) / 2;
      let yy = H - pad;
      [['wos', '#8b5cf6'], ['scopus', '#fb923c'], ['other', '#cbd5e1']].forEach(([k, c]) => {
        if (!b[k]) return;
        const h = ((H - pad - 14) * b[k]) / max;
        yy -= h;
        g += `<rect x="${x}" y="${yy}" width="${bw}" height="${Math.max(h - 1.5, 1)}" rx="3" fill="${c}"><title>${y}: ${b[k]} ${k === 'wos' ? 'WoS CC' : k === 'scopus' ? 'Scopus-only' : 'other'}</title></rect>`;
      });
      const tot = b.wos + b.scopus + b.other;
      if (tot) g += `<text x="${x + bw / 2}" y="${yy - 4}" text-anchor="middle" font-size="10" font-weight="650" fill="#334155">${tot}</text>`;
      if (span.length <= 14 || i % Math.ceil(span.length / 12) === 0) g += `<text x="${x + bw / 2}" y="${H - 3}" text-anchor="middle" font-size="9.5" fill="#94a3b8">${span.length > 8 ? "'" + String(y).slice(2) : y}</text>`;
    });
    return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">${g}</svg>`;
  }

  function overviewHtml(S) {
    const src = state.sources;
    const mode = viewMode();
    const showWos = mode !== 'sjr';
    const showSjr = mode !== 'jcr';
    const scopusN = S.scopus.indexed.length + S.scopus.likely.length;
    let h = '<div class="h-sec">At a glance</div>';
    h += `<div class="stat-grid">
      <div class="stat"><div class="v num">${S.counted}</div><div class="l">Papers counted</div><div class="s">${S.total} on profile${S.excluded ? ' · ' + S.excluded + ' excluded' : ''}</div></div>
      <div class="stat"><div class="v num">${S.wosAny.length}</div><div class="l">WoS Core Coll.</div><div class="s">${src.wos.loaded ? S.wosJif.length + ' with JIF' : 'not imported'}</div></div>
      <div class="stat"><div class="v num">${scopusN}${S.scopus.pending.length ? `<span style="font-size:13px;color:#c2410c"> +${S.scopus.pending.length}</span>` : ''}</div><div class="l">Scopus</div><div class="s">${S.scopus.pending.length ? S.scopus.pending.length + ' pending' : src.sjr.loaded ? 'via SCImago ' + (src.sjr.year || '') : 'not loaded'}</div></div>
      <div class="stat"><div class="v num">${S.citations.total.toLocaleString()}</div><div class="l">Citations</div><div class="s">${S.citations.wos.toLocaleString()} to WoS papers</div></div>
    </div>`;

    h += '<div class="h-sec">Summary counts</div><div class="sum">';
    if (showWos) {
      if (src.wos.loaded || S.wosAny.length) {
        h += sumItem('t-scie', S.editions.SCIE.length, 'SCIE', 'SCI / SCIE · Web of Science',
          S.editions.SCIE.length ? plural(S.editions.SCIE.length, 'paper') + ' in Science Citation Index Expanded journals.' : 'No papers in SCIE journals.', chipList(S.editions.SCIE));
        if (S.editions.SSCI.length) h += sumItem('t-ssci', S.editions.SSCI.length, 'SSCI', 'SSCI · Web of Science', plural(S.editions.SSCI.length, 'paper') + ' in Social Sciences Citation Index journals.', chipList(S.editions.SSCI));
        if (S.editions.AHCI.length) h += sumItem('t-ssci', S.editions.AHCI.length, 'AHCI', 'AHCI · Web of Science', plural(S.editions.AHCI.length, 'paper') + ' in Arts & Humanities Citation Index journals.', chipList(S.editions.AHCI));
        h += sumItem('t-esci', S.editions.ESCI.length, 'ESCI', 'ESCI · WoS Core Collection (JCR-ranked)',
          `Strict SCIE-only checks count <b>${S.editions.SCIE.length}</b>; checks counting all WoS Core Collection journals with a Journal Impact Factor count <b>${S.wosJif.length}</b>.`, chipList(S.editions.ESCI));
      } else {
        h += sumItem('t-scie', '—', 'WoS', 'Web of Science (SCIE / ESCI)', 'Import Clarivate Master Journal List or JCR exports in <span class="link" data-act="opt">settings</span> to enable SCIE, SSCI, AHCI and ESCI counts.', '');
      }
    }
    if (showSjr) {
      if (src.sjr.loaded || src.scopusKey) {
        let body = `<b>${scopusN}</b> currently indexed${scopusN ? ' (' + esc(scopusParts(S)) + ')' : ''}`;
        if (S.scopus.likely.length) body += `, ${S.scopus.likely.length} inferred from publisher proceedings`;
        if (S.scopus.pending.length) {
          const pNames = [...new Set(S.scopus.pending.map((x) => SL.cleanScholarVenue(x.p.venue) || venueLabel(x.p, x.e)))].join(' and ');
          const hasProc = /proceedings\b/i.test(pNames);
          body += `, rising to <b>${scopusN + S.scopus.pending.length}</b> once the ${esc(pNames)}${hasProc ? '' : ' proceedings'} are indexed`;
        }
        h += sumItem('t-scopus', scopusN, 'Scopus', 'Scopus', body + '.', chipList(S.scopus.indexed.concat(S.scopus.likely, S.scopus.pending)));
      } else {
        h += sumItem('t-scopus', '—', 'Scopus', 'Scopus', 'Load the SCImago dataset or add a Scopus API key in <span class="link" data-act="opt">settings</span>.', '');
      }
    }
    h += '</div>';

    h += '<div class="h-sec">Quartiles</div>';
    if (showSjr && (src.sjr.loaded || src.scopusKey)) h += qcard(S, 'sjr', 'Scopus / SCImago', 'SJR best quartile' + (src.sjr.year ? ' · ' + src.sjr.year : ''), SJR_WHY, S.sjrWhy, false);
    if (showWos && src.wos.loaded) h += qcard(S, 'jcr', 'Web of Science / Clarivate JCR', 'JIF quartile' + (src.wos.year ? ' · ' + src.wos.year : ''), JCR_WHY, S.jcrWhy, true);
    if (!src.sjr.loaded && !src.wos.loaded && !src.scopusKey) h += '<div class="banner">No ranking data loaded yet. <a data-act="opt">Open settings →</a></div>';

    const k = S.kinds;
    const mix = [
      { l: 'Journal articles', n: k.journal || 0, c: '#6366f1' },
      { l: 'Conference papers', n: k.conference || 0, c: '#f59e0b' },
      { l: 'Preprints', n: k.preprint || 0, c: '#94a3b8' },
      { l: 'Books / chapters', n: k.book || 0, c: '#14b8a6' },
      { l: 'Other', n: (k.thesis || 0) + (k.patent || 0) + (k.other || 0), c: '#e2e8f0' }
    ];
    h += '<div class="h-sec">Profile mix</div><div class="split">';
    h += `<div class="panel"><div class="panel-h">Publication types</div><div class="donut-wrap">${donutSvg(mix)}<div class="dl">${mix.filter((m) => m.n).map((m) => `<span><i class="dot" style="background:${m.c}"></i>${m.l}<b class="num">${m.n}</b></span>`).join('') || '<span>—</span>'}</div></div></div>`;
    const cit = [
      { l: 'WoS papers', n: S.citations.wos, c: '#8b5cf6' },
      { l: 'Scopus-only', n: S.citations.scopus, c: '#fb923c' },
      { l: 'Other', n: S.citations.other, c: '#cbd5e1' }
    ];
    h += `<div class="panel"><div class="panel-h">Citations by indexing</div><div class="donut-wrap">${donutSvg(cit).replace('PAPERS', 'CITES')}<div class="dl">${cit.map((m) => `<span><i class="dot" style="background:${m.c}"></i>${m.l}<b class="num">${m.n.toLocaleString()}</b></span>`).join('')}</div></div></div>`;
    h += '</div>';
    h += `<div class="panel years" style="margin-top:8px"><div class="panel-h">Output by year</div>${yearsSvg(S)}
      <div class="ylegend"><span><i class="dot" style="background:#8b5cf6"></i>WoS Core Collection</span><span><i class="dot" style="background:#fb923c"></i>Scopus only</span><span><i class="dot" style="background:#cbd5e1"></i>Other / not indexed</span></div></div>`;

    h += '<div class="h-sec">Plain-text summary</div>';
    h += `<div class="copytext">${esc(textSummary(S))}</div>`;
    return h;
  }

  const FILTERS = [
    ['all', 'All'], ['SCIE', 'SCIE'], ['SSCI', 'SSCI'], ['ESCI', 'ESCI'], ['wos', 'WoS · JIF'], ['scopus', 'Scopus'], ['pending', 'Pending'],
    ['Q1', 'Q1'], ['Q2', 'Q2'], ['Q3', 'Q3'], ['Q4', 'Q4'], ['unranked', 'Unranked'], ['conference', 'Conference'], ['preprint', 'Preprint'],
    ['unverified', 'Unverified'], ['excluded', 'Excluded']
  ];
  function matchFilter(x, f) {
    const e = x.e;
    if (f === 'all') return true;
    if (!e) return false;
    if (f === 'excluded') return e.excluded;
    if (e.excluded) return false;
    switch (f) {
      case 'SCIE': case 'SSCI': case 'ESCI': case 'AHCI': return e.editions.includes(f);
      case 'wos': return e.editions.length && (e.jif != null || !!e.jcrQ);
      case 'scopus': return e.scopus === 'indexed' || e.scopus === 'likely';
      case 'pending': return e.scopus === 'pending';
      case 'Q1': case 'Q2': case 'Q3': case 'Q4': return e.sjrQ === f || e.jcrQ === f;
      case 'unranked': return !e.sjrQ && !e.jcrQ;
      case 'conference': return e.kind === 'conference';
      case 'preprint': return e.kind === 'preprint';
      case 'unverified': return !e.via && !e.sjr && !e.wos;
    }
    return true;
  }

  function editorHtml(id, e) {
    const o = state.overrides[id] || {};
    const sel = (name, opts, val) => `<select data-ovr="${name}">${opts.map(([v, l]) => `<option value="${v}"${(val || '') === v ? ' selected' : ''}>${l}</option>`).join('')}</select>`;
    const auto = (l) => 'Auto' + (l ? ' (' + l + ')' : '');
    return `<div class="editor" data-id="${esc(id)}">
      <label>Type ${sel('kind', [['', auto(KIND_LABEL[e.kind] && KIND_LABEL[(state.results.get(id) || {}).kind])], ['journal', 'Journal'], ['conference', 'Conference'], ['book', 'Book / chapter'], ['preprint', 'Preprint'], ['thesis', 'Thesis'], ['other', 'Other']], o.kind)}</label>
      <label>Scopus ${sel('scopus', [['', auto((state.results.get(id) || {}).scopus)], ['indexed', 'Indexed'], ['pending', 'Pending'], ['no', 'Not indexed']], o.scopus)}</label>
      <label>SJR quartile ${sel('sjrQ', [['', auto((state.results.get(id) || {}).sjrQ || 'unranked')], ['Q1', 'Q1'], ['Q2', 'Q2'], ['Q3', 'Q3'], ['Q4', 'Q4'], ['none', 'Unranked']], o.sjrQ)}</label>
      <label>WoS index ${sel('wosEd', [['', auto(((state.results.get(id) || {}).wos || { editions: [] }).editions.join('/') || 'none')], ['SCIE', 'SCIE'], ['SSCI', 'SSCI'], ['AHCI', 'AHCI'], ['ESCI', 'ESCI'], ['none', 'Not in WoS']], o.wosEd)}</label>
      <label>JCR quartile ${sel('jcrQ', [['', auto((state.results.get(id) || {}).jcrQ || 'unranked')], ['Q1', 'Q1'], ['Q2', 'Q2'], ['Q3', 'Q3'], ['Q4', 'Q4'], ['none', 'Unranked']], o.jcrQ)}</label>
      <label>&nbsp;<button class="btn" data-act="reset" style="height:28px">Reset to auto</button></label>
      <div class="row2"><label><input type="checkbox" data-ovr="exclude"${e.excluded ? ' checked' : ''}> Exclude from counts${e.dupOf ? ' (auto: duplicate)' : ''}</label>
        <span class="sp"></span><button class="btn" data-act="reresolve" style="height:26px;flex:none;padding:0 10px">Re-check online</button></div>
    </div>`;
  }

  function papersListHtml(S) {
    const q = SL.normText(state.query);
    const rows = S.rows.filter((x) => matchFilter(x, state.filter) && (!q || SL.normText(x.p.title + ' ' + x.p.venue + ' ' + (x.e ? x.e.venue.name : '')).includes(q)));
    if (!rows.length) return '<div class="empty">No papers match this filter.</div>';
    return rows.map((x) => {
      const p = x.p, e = x.e;
      return `<div class="prow${e && e.excluded ? ' excluded' : ''}" data-id="${esc(p.id)}">
        <div class="prow-top"><div class="prow-t"><a href="${esc(p.link)}" target="_blank" rel="noopener">${esc(p.title)}</a>
          <div class="prow-v">${esc(venueLabel(p, e))}${p.year ? ' · ' + p.year : ''}</div></div>
          <div class="prow-c"><b class="num">${p.citations}</b>cites</div></div>
        <div class="pills">${pillsHtml(p, e, { noWarn: false })}${e ? `<button class="edit-btn" data-act="edit">${state.editing === p.id ? 'Close' : 'Edit'}</button>` : ''}</div>
        ${e && state.editing === p.id ? editorHtml(p.id, e) : ''}
      </div>`;
    }).join('');
  }

  function papersHtml(S) {
    const counts = {};
    FILTERS.forEach(([f]) => { counts[f] = S.rows.filter((x) => matchFilter(x, f)).length; });
    const chips = FILTERS.filter(([f]) => f === 'all' || counts[f] || state.filter === f)
      .map(([f, l]) => `<button class="fchip${state.filter === f ? ' on' : ''}" data-filter="${f}">${l}<i>${counts[f]}</i></button>`).join('');
    return `<input class="search" placeholder="Search titles or venues…" value="${esc(state.query)}">
      <div class="filters">${chips}</div><div class="plist">${papersListHtml(S)}</div>`;
  }

  function dataHtml() {
    const src = state.sources;
    const dot = (ok, off) => `<span class="src-dot ${ok ? 'ok' : off ? 'off' : 'no'}"></span>`;
    let h = '<div class="h-sec">Data sources</div><div class="src">';
    h += `<div class="src-item">${dot(src.sjr.loaded)}<div><b>SCImago Journal Rank${src.sjr.year ? ' ' + src.sjr.year : ''}</b><p>${src.sjr.loaded ? src.sjr.count.toLocaleString() + ' Scopus sources loaded (' + (src.sjr.source === 'imported' ? 'custom CSV import' : 'built-in dataset') + '). Used for Scopus indexing and SJR best quartiles.' : 'Not loaded — Scopus indexing and SJR quartiles are unavailable.'}</p></div></div>`;
    h += `<div class="src-item">${dot(src.wos.loaded)}<div><b>Web of Science / JCR${src.wos.year ? ' ' + src.wos.year : ''}</b><p>${src.wos.loaded ? src.wos.count.toLocaleString() + ' journals (' + (src.wos.source === 'imported' ? 'custom CSV import' : 'built-in dataset') + ') · editions: ' + (src.wos.editions.join(', ') || '—') + (src.wos.hasJcr ? ' · JIF & quartiles available' : ' · membership only (import a JCR export for quartiles)') : 'Not imported — SCIE / ESCI and JCR quartiles are unavailable.'}</p></div></div>`;
    h += `<div class="src-item">${dot(true)}<div><b>Crossref + OpenAlex</b><p>Resolve each title to its DOI, ISSNs and venue type.${src.email ? '' : ' Add a contact email in settings for faster, polite-pool access.'}${src.openalexLimited ? ' OpenAlex daily budget reached — add a free OpenAlex key.' : ''}</p></div></div>`;
    h += `<div class="src-item">${dot(src.scopusKey, !src.scopusKey)}<div><b>Scopus API (optional)</b><p>${src.scopusKey ? 'Document-level Scopus checks enabled.' : 'Add an Elsevier API key to verify individual documents (e.g. conference papers) directly in Scopus.'}</p></div></div>`;
    h += '</div>';
    h += `<div class="actions" style="margin-top:10px"><button class="btn primary" data-act="opt">${I.gear} Open settings</button><button class="btn" data-act="force">${I.refresh} Re-check all online</button></div>`;
    h += `<div class="h-sec">How counts are derived</div><div class="prose">
      <p><b>SCI / SCIE, SSCI, AHCI, ESCI</b> — the paper's journal ISSN (from Crossref/OpenAlex) is matched against your imported Clarivate lists. “WoS · JIF” counts every WoS Core Collection journal that has a Journal Impact Factor.</p>
      <p><b>Scopus</b> — a source listed in SCImago is Scopus-indexed. With an API key, individual documents are verified. IEEE/ACM/Springer proceedings with a DOI but no SCImago entry are shown as <i>likely</i>; recent papers at venues matching your “pending” keywords without a DOI yet are shown as <i>pending</i>.</p>
      <p><b>Quartiles</b> use the venue's current best quartile (SJR) or JIF quartile (JCR). Conference and challenge proceedings are reported as unranked by default, even when the book series has a quartile — you can change this in settings.</p>
      <p>Everything can be corrected per paper with <b>Edit</b>; corrections are stored locally and survive reloads.</p></div>`;
    return h;
  }

  function renderDrawer(full) {
    if (!state.drawerOpen) return;
    const S = summarize();
    const author = (document.querySelector('#gsc_prf_in') || {}).textContent || 'This profile';
    const head = $o('.d-head');
    const pct = S.total ? Math.round((S.analysed / S.total) * 100) : 0;
    head.innerHTML = `<div class="d-title"><span class="logo">${I.logo}</span>
        <div style="flex:1;min-width:0"><h2>${esc(author.trim())}</h2><p>${state.running || state.fetchingAll ? `Analysing ${S.analysed}/${S.total} papers…` : `${S.counted} papers analysed · indexing &amp; quartile report`}</p></div>
        <button class="icon-btn" data-act="opt" title="Settings">${I.gear}</button>
        <button class="icon-btn" data-act="close" title="Close">${I.close}</button></div>
      ${state.running || state.fetchingAll ? `<div class="progress" style="margin:12px 0 0"><i style="width:${Math.max(4, pct)}%"></i></div>` : ''}
      <div class="d-head-row">
        <div class="tabs">
          <button class="tab${state.tab === 'overview' ? ' on' : ''}" data-tab="overview">Overview</button>
          <button class="tab${state.tab === 'papers' ? ' on' : ''}" data-tab="papers">Papers<span class="cnt">${S.total}</span></button>
          <button class="tab${state.tab === 'data' ? ' on' : ''}" data-tab="data">Data &amp; method</button>
        </div>
        ${segHtml('d-seg')}
      </div>`;
    const body = $o('.d-body');
    const scroll = body.scrollTop;
    if (state.tab === 'papers' && !full && body.querySelector('.plist')) {
      if (overlay.root.activeElement && overlay.root.activeElement.tagName === 'SELECT') return;
      body.querySelector('.plist').innerHTML = papersListHtml(S);
      const counts = {};
      FILTERS.forEach(([f]) => { counts[f] = S.rows.filter((x) => matchFilter(x, f)).length; });
      body.querySelector('.filters').innerHTML = FILTERS.filter(([f]) => f === 'all' || counts[f] || state.filter === f)
        .map(([f, l]) => `<button class="fchip${state.filter === f ? ' on' : ''}" data-filter="${f}">${l}<i>${counts[f]}</i></button>`).join('');
    } else {
      body.innerHTML = state.tab === 'overview' ? overviewHtml(S) : state.tab === 'papers' ? papersHtml(S) : dataHtml();
    }
    if (!full) body.scrollTop = scroll;
    $o('.d-foot').innerHTML = `<span class="note">${state.sources.sjr.loaded ? 'SJR ' + (state.sources.sjr.year || '') : 'SJR not loaded'} · ${state.sources.wos.loaded ? (state.sources.wos.hasJcr ? 'JCR ' : 'WoS lists ') + (state.sources.wos.year || '') : 'WoS not imported'}<br>Rankings reflect the latest loaded year, not the publication year.</span>
      <button class="btn" data-act="csv">${I.download} CSV</button>
      <button class="btn primary" data-act="copy">${I.copy} Copy summary</button>`;
  }

  async function setOverride(id, key, value) {
    const o = Object.assign({}, state.overrides[id] || {});
    if (value === '' || value == null) delete o[key]; else o[key] = value;
    if (Object.keys(o).length) state.overrides[id] = o; else delete state.overrides[id];
    await api.storage.local.set({ overrides: state.overrides });
  }

  drawer.addEventListener('click', async (ev) => {
    const t = ev.target.closest('[data-view],[data-act],[data-tab],[data-filter]');
    if (!t) return;
    if (t.dataset.view) { setViewMode(t.dataset.view); return; }
    if (t.dataset.tab) { state.tab = t.dataset.tab; renderDrawer(true); return; }
    if (t.dataset.filter) { state.filter = t.dataset.filter; renderDrawer(false); return; }
    const a = t.dataset.act;
    const row = t.closest('.prow');
    const id = row && row.dataset.id;
    if (a === 'close') closeDrawer();
    else if (a === 'opt') openOptions();
    else if (a === 'copy') copyText(textSummary(summarize()));
    else if (a === 'csv') exportCsv();
    else if (a === 'force') { state.results.clear(); analyze(state.order, true); render(); }
    else if (a === 'edit' && id) { state.editing = state.editing === id ? null : id; renderDrawer(false); }
    else if (a === 'reset' && id) { delete state.overrides[id]; await api.storage.local.set({ overrides: state.overrides }); }
    else if (a === 'reresolve' && id) {
      state.results.delete(id);
      render();
      if (!port) connect();
      state.running = true; state.runId++;
      port.postMessage({ type: 'analyze', papers: [state.papers.get(id)], force: true, onlyIds: [id], runId: state.runId });
    }
  });
  drawer.addEventListener('change', (ev) => {
    const t = ev.target.closest('[data-ovr]');
    if (!t) return;
    const id = t.closest('.editor').dataset.id;
    const key = t.dataset.ovr;
    const auto = state.results.get(id);
    if (key === 'exclude') {
      const autoEx = !!state.autoDup.get(id);
      setOverride(id, 'exclude', t.checked === autoEx ? null : t.checked);
    } else setOverride(id, key, t.value || null);
    void auto;
  });
  drawer.addEventListener('input', (ev) => {
    if (!ev.target.classList.contains('search')) return;
    state.query = ev.target.value;
    $o('.plist').innerHTML = papersListHtml(summarize());
  });

  function exportCsv() {
    const S = summarize();
    const cols = ['Title', 'Year', 'Citations', 'Type', 'Venue', 'Publisher', 'ISSN', 'DOI', 'WoS index', 'JIF', 'JCR quartile', 'Scopus', 'CiteScore', 'SJR', 'SJR quartile', 'Excluded', 'Scholar venue', 'Matched via'];
    const q = (v) => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';
    const lines = [cols.map(q).join(',')];
    S.rows.forEach(({ p, e }) => {
      lines.push([
        p.title, p.year, p.citations, e ? KIND_LABEL[e.kind] : '', e ? venueLabel(p, e) : '', e ? e.venue.publisher : '',
        e ? (e.venue.issns || []).map(SL.fmtIssn).join(' ') : '', e ? e.doi : '', e ? e.editions.join('/') : '', e && e.jif != null ? e.jif : '',
        e ? e.jcrQ || '' : '', e ? e.scopus : '', e && e.sjr && e.sjr.citeScore != null ? e.sjr.citeScore : '', e && e.sjr ? e.sjr.sjr : '', e ? e.sjrQ || '' : '', e && e.excluded ? 'yes' : '', p.venue, e ? e.via || '' : ''
      ].map(q).join(','));
    });
    const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv' });
    const a = document.createElement('a');
    const author = ((document.querySelector('#gsc_prf_in') || {}).textContent || 'scholar').trim().replace(/[^\w]+/g, '_');
    a.href = URL.createObjectURL(blob);
    a.download = `scholarrank_${author}.csv`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    toast('CSV exported');
  }

  /* ---------------- render loop ---------------- */
  let renderQueued = false;
  function scheduleRender() {
    if (renderQueued) return;
    renderQueued = true;
    setTimeout(() => { renderQueued = false; render(); }, 120);
  }
  function render() {
    computeDuplicates();
    const S = summarize();
    renderCard(S);
    decorateRows();
    if (state.drawerOpen) renderDrawer(false);
    if (popFor && pop.classList.contains('show')) {
      const p = state.papers.get(popFor);
      if (p) pop.innerHTML = popHtml(p, effective(popFor));
    }
    fab.querySelector('.fab-t').textContent = state.sources.wos.loaded
      ? `SCIE ${S.editions.SCIE.length} · ESCI ${S.editions.ESCI.length} · Scopus ${S.scopus.indexed.length + S.scopus.likely.length}`
      : `Scopus ${S.scopus.indexed.length + S.scopus.likely.length} · Q1 ${S.sjr.Q1.length}`;
  }

  /* ---------------- boot ---------------- */
  (async function boot() {
    try {
      const st = await api.storage.local.get(['settings', 'overrides']);
      state.settings = Object.assign({}, SL.DEFAULT_SETTINGS, st.settings || {});
      state.overrides = st.overrides || {};
    } catch (_) { /* defaults */ }
    scrapeVisible();
    render();
    analyze(state.order, false);
    if (state.settings.fetchAllPapers) {
      const more = await fetchAllPapers();
      if (more.length) analyze(more.map((p) => p.id), false);
      scheduleRender();
    }
    const tbody = document.querySelector('#gsc_a_b');
    new MutationObserver(() => {
      const fresh = scrapeVisible();
      if (fresh.length) analyze(fresh.map((p) => p.id), false);
      scheduleRender();
    }).observe(tbody, { childList: true });

    const REANALYZE_KEYS = ['email', 'openalexKey', 'scopusKey', 'rankProceedings', 'inferProceedings', 'usePublishedVersion', 'pendingKeywords', 'fetchAllPapers'];
    api.storage.onChanged.addListener((changes, area) => {
      if (area !== 'local') return;
      if (changes.overrides) { state.overrides = changes.overrides.newValue || {}; scheduleRender(); }
      if (changes.settings || changes.sjr || changes.wos) {
        const prev = state.settings;
        if (changes.settings) state.settings = Object.assign({}, SL.DEFAULT_SETTINGS, changes.settings.newValue || {});
        const needReanalyze = !!(changes.sjr || changes.wos || REANALYZE_KEYS.some((k) => prev[k] !== state.settings[k]));
        if (!needReanalyze) {
          scheduleRender();
          return;
        }
        clearTimeout(boot.t);
        boot.t = setTimeout(() => { state.results.clear(); analyze(state.order, false); render(); }, 300);
      }
    });
    api.runtime.onMessage.addListener((msg, sender, sendResponse) => {
      if (!msg || !msg.type) return;
      if (msg.type === 'getSummary') {
        const S = summarize();
        const author = ((document.querySelector('#gsc_prf_in') || {}).textContent || '').trim();
        sendResponse({
          ok: true,
          author,
          total: S.total,
          counted: S.counted,
          analysed: S.analysed,
          running: state.running || state.fetchingAll,
          scie: S.editions.SCIE.length,
          esci: S.editions.ESCI.length,
          ssci: S.editions.SSCI.length,
          ahci: S.editions.AHCI.length,
          wosAny: S.wosAny.length,
          wosJif: S.wosJif.length,
          scopus: S.scopus.indexed.length + S.scopus.likely.length,
          scopusPending: S.scopus.pending.length,
          sjrQ1: S.sjr.Q1.length,
          sjrQ2: S.sjr.Q2.length,
          sjrQ3: S.sjr.Q3.length,
          sjrQ4: S.sjr.Q4.length,
          jcrQ1: S.jcr.Q1.length,
          jcrQ2: S.jcr.Q2.length,
          jcrQ3: S.jcr.Q3.length,
          jcrQ4: S.jcr.Q4.length,
          citations: S.citations.total,
          sources: state.sources
        });
      } else if (msg.type === 'openDrawer') {
        openDrawer(msg.tab || 'overview');
        sendResponse({ ok: true });
      } else if (msg.type === 'reanalyze') {
        state.results.clear();
        state.errors.clear();
        analyze(state.order, true);
        render();
        sendResponse({ ok: true });
      }
    });
  })();
})();
