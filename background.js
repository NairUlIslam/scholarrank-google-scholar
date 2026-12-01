/* Scholar Lens service worker: metadata resolution, dataset lookup, classification. */
if (typeof importScripts === 'function') importScripts('shared/util.js', 'shared/datasets.js');
const api = SL.api;

const RES_VERSION = 5;
const DAY = 86400000;
const TTL_FOUND = 30 * DAY;
const TTL_MISS = 3 * DAY;
const TTL_TRANSIENT = DAY / 24;

let SJR = null;
let WOS = null;
let CACHE = null;
let cacheTimer = null;
let openalexBlockedUntil = 0;

api.storage.onChanged.addListener((changes, area) => {
  if (area !== 'local') return;
  if (changes.sjr) SJR = null;
  if (changes.wos) WOS = null;
  if (changes.rescache && !changes.rescache.newValue) CACHE = null;
});

/* ---------------- dataset indexes ---------------- */
async function getSjr() {
  if (SJR) return SJR;
  const { sjr } = await api.storage.local.get('sjr');
  const idx = { loaded: false, source: null, year: null, count: 0, byIssn: new Map(), byTitle: new Map(), importedAt: null };
  let rows = null;
  let toObj = SL.sjrRowToObj;
  if (sjr && sjr.rows && sjr.rows.length) {
    idx.source = 'imported';
    idx.year = sjr.year;
    idx.importedAt = sjr.importedAt || null;
    rows = sjr.rows;
  } else {
    try {
      const r = await fetch(api.runtime.getURL('data/sjr-bundled.json'));
      if (r.ok) {
        const bundled = await r.json();
        if (bundled && bundled.rows && bundled.rows.length) {
          idx.source = 'bundled';
          idx.year = bundled.year || 2024;
          rows = bundled.rows;
          toObj = SL.bundledSjrRowToObj;
        }
      }
    } catch (_) { /* bundled missing */ }
  }
  if (rows && rows.length) {
    idx.loaded = true;
    idx.count = rows.length;
    for (const r of rows) {
      const o = toObj(r);
      for (const i of o.issns) if (!idx.byIssn.has(i)) idx.byIssn.set(i, o);
      const k = SL.normVenue(o.title);
      if (k && !idx.byTitle.has(k)) idx.byTitle.set(k, o);
    }
  }
  SJR = idx;
  return idx;
}

async function getWos() {
  if (WOS) return WOS;
  const { wos } = await api.storage.local.get('wos');
  const idx = { loaded: false, source: null, count: 0, editions: [], year: null, hasJcr: false, byIssn: new Map(), byTitle: new Map(), imports: [] };
  let rows = null;
  if (wos && wos.rows && wos.rows.length) {
    idx.source = 'imported';
    idx.imports = wos.imports || [];
    rows = wos.rows;
  } else {
    try {
      const r = await fetch(api.runtime.getURL('data/wos-bundled.json'));
      if (r.ok) {
        const bundled = await r.json();
        if (bundled && bundled.rows && bundled.rows.length) {
          idx.source = 'bundled';
          idx.year = bundled.year || 2025;
          rows = bundled.rows.map((row) => SL.bundledWosRowToObj(row, idx.year));
        }
      }
    } catch (_) { /* bundled missing */ }
  }
  if (rows && rows.length) {
    idx.loaded = true;
    idx.count = rows.length;
    const eds = new Set();
    for (const r of rows) {
      r.e.forEach((e) => eds.add(e));
      if (r.f != null || r.q) idx.hasJcr = true;
      if (r.y && (!idx.year || r.y > idx.year)) idx.year = r.y;
      for (const i of r.i) if (!idx.byIssn.has(i)) idx.byIssn.set(i, r);
      const k = SL.normVenue(r.t);
      if (k && !idx.byTitle.has(k)) idx.byTitle.set(k, r);
    }
    idx.editions = SL.WOS_EDITIONS.filter((e) => eds.has(e));
  }
  WOS = idx;
  return idx;
}

/* ---------------- cache ---------------- */
async function getCache() {
  if (CACHE) return CACHE;
  const { rescache } = await api.storage.local.get('rescache');
  CACHE = rescache || {};
  return CACHE;
}
function saveCacheSoon() {
  clearTimeout(cacheTimer);
  cacheTimer = setTimeout(() => { api.storage.local.set({ rescache: CACHE }); }, 1200);
}
function cacheKey(p) {
  return SL.normText(p.title).slice(0, 200) + '|' + (p.year || '');
}

/* ---------------- networking ---------------- */
function limiter(n) {
  let active = 0;
  const q = [];
  const next = () => {
    if (active >= n || !q.length) return;
    active++;
    const { fn, res, rej } = q.shift();
    Promise.resolve().then(fn).then(res, rej).finally(() => { active--; next(); });
  };
  return (fn) => new Promise((res, rej) => { q.push({ fn, res, rej }); next(); });
}
const LIMITS = { crossref: limiter(6), openalex: limiter(6), scopus: limiter(3) };

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function fetchJson(url, opts = {}, timeout = 20000, retries = 1) {
  for (let attempt = 0; attempt <= retries; attempt++) {
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), timeout);
    try {
      const r = await fetch(url, Object.assign({}, opts, { signal: ctl.signal }));
      clearTimeout(t);
      if (r.status === 429 && attempt < retries) { await sleep(1500 * (attempt + 1)); continue; }
      let json = null;
      try { json = await r.json(); } catch (_) { /* not json */ }
      return { ok: r.ok, status: r.status, json };
    } catch (e) {
      clearTimeout(t);
      if (attempt >= retries) return { ok: false, status: 0, json: null, error: String(e) };
      await sleep(800);
    }
  }
  return { ok: false, status: 0, json: null };
}

function firstSurname(authors) {
  const first = String(authors || '').split(',')[0].replace(/\.\.\.|…/g, '').trim();
  const parts = first.split(/\s+/);
  return parts.length ? parts[parts.length - 1] : '';
}

function yearOf(dateObj) {
  const dp = dateObj && dateObj['date-parts'];
  return dp && dp[0] && dp[0][0] ? +dp[0][0] : null;
}

const SERIES_RE = /lecture notes|communications in computer|advances in intelligent|lecture notes in networks|smart innovation|studies in computational|advances in neural|proceedings of machine learning research|ceur workshop|procedia/i;
const PREPRINT_DOI_RE = /^10\.(48550|21203|1101|2139|36227|31219|31234|20944)\//i;

function pickCrossrefMatch(items, p, s, minSim) {
  const scholarPreprint = SL.venueHints(p.venue).preprint;
  let best = null;
  for (const it of items) {
    const t = (it.title && it.title[0]) || '';
    const sub = it.subtitle && it.subtitle[0];
    const sim = Math.max(SL.titleSimilarity(p.title, t), sub ? SL.titleSimilarity(p.title, t + ': ' + sub) : 0);
    const y = yearOf(it.issued);
    const yearClose = !p.year || !y || Math.abs(y - p.year) <= 1;
    if (!(sim >= Math.max(0.93, minSim) || (sim >= minSim && yearClose))) continue;
    if (p.year && y && Math.abs(y - p.year) > 3) continue;
    const published = /journal-article|proceedings-article|book-chapter|book|monograph|reference-entry/.test(it.type || '');
    let score = sim + (yearClose ? 0.02 : 0);
    if (published && (s.usePublishedVersion || !scholarPreprint)) score += 0.06;
    if (it.type === 'posted-content' && !scholarPreprint) score -= 0.08;
    if (!best || score > best.score) best = { it, sim, score, y };
  }
  return best;
}

async function crossrefLookup(p, s) {
  const baseParams = {
    'query.bibliographic': p.title,
    rows: '6',
    select: 'DOI,title,subtitle,container-title,short-container-title,ISSN,type,issued,publisher,event'
  };
  if (s.email) baseParams.mailto = s.email;

  const sur = firstSurname(p.authors);
  let best = null;
  if (sur && sur.length > 1) {
    const params = new URLSearchParams(baseParams);
    params.set('query.author', sur);
    const r = await LIMITS.crossref(() => fetchJson('https://api.crossref.org/works?' + params.toString()));
    if (!r.ok || !r.json) return { error: r.status || 'network' };
    best = pickCrossrefMatch((r.json.message && r.json.message.items) || [], p, s, 0.86);
  }
  if (!best) {
    const params = new URLSearchParams(baseParams);
    const r = await LIMITS.crossref(() => fetchJson('https://api.crossref.org/works?' + params.toString()));
    if (!r.ok || !r.json) return { error: r.status || 'network' };
    best = pickCrossrefMatch((r.json.message && r.json.message.items) || [], p, s, 0.90);
  }
  if (!best) return { miss: true };
  const it = best.it;
  const containers = it['container-title'] || [];
  const series = containers.find((c) => SERIES_RE.test(c)) || null;
  const book = containers.find((c) => c !== series) || null;
  return {
    doi: (it.DOI || '').toLowerCase(),
    title: (it.title && it.title[0]) || '',
    year: best.y,
    workType: it.type || null,
    venue: book || series || null,
    series,
    issns: SL.issnList((it.ISSN || []).join(' ')),
    publisher: it.publisher || null,
    event: (it.event && it.event.name) || null,
    sim: best.sim
  };
}

function oaParams(s, params) {
  if (s.email) params.set('mailto', s.email);
  if (s.openalexKey) params.set('api_key', s.openalexKey);
  return params;
}
const OA_SELECT = 'id,doi,title,publication_year,type,primary_location,locations';

function oaPick(work) {
  const locs = [work.primary_location].concat(work.locations || []).filter((l) => l && l.source);
  const good = locs.find((l) => ['journal', 'conference', 'book series', 'ebook platform'].includes(l.source.type) && l.source.type !== 'repository');
  return good || locs[0] || work.primary_location || null;
}

function fromOpenAlex(work) {
  const loc = oaPick(work);
  const src = (loc && loc.source) || {};
  return {
    oaId: work.id,
    doi: work.doi ? work.doi.replace(/^https?:\/\/doi\.org\//i, '').toLowerCase() : null,
    title: work.title,
    year: work.publication_year,
    workType: (loc && loc.raw_type) || work.type || null,
    oaType: work.type,
    venue: src.display_name || (loc && loc.raw_source_name) || null,
    issns: SL.issnList((src.issn || []).concat(src.issn_l || []).join(' ')),
    sourceType: src.type || null,
    publisher: src.host_organization_name || null,
    doaj: !!src.is_in_doaj,
    oaUrl: loc && (loc.landing_page_url || loc.pdf_url)
  };
}

async function openalexByDoi(doi, s) {
  const params = oaParams(s, new URLSearchParams({ select: OA_SELECT }));
  const r = await LIMITS.openalex(() => fetchJson('https://api.openalex.org/works/doi:' + encodeURIComponent(doi) + '?' + params.toString()));
  if (r.status === 429) openalexBlockedUntil = Date.now() + 15 * 60000;
  if (!r.ok || !r.json || !r.json.id) return null;
  return fromOpenAlex(r.json);
}

async function openalexSearch(p, s) {
  if (Date.now() < openalexBlockedUntil) return { error: 'rate-limited' };
  const params = oaParams(s, new URLSearchParams({ search: p.title.replace(/[,:;|]/g, ' '), per_page: '6', select: OA_SELECT }));
  if (p.year) params.set('filter', 'publication_year:' + (p.year - 1) + '-' + (p.year + 1));
  const r = await LIMITS.openalex(() => fetchJson('https://api.openalex.org/works?' + params.toString()));
  if (r.status === 429) { openalexBlockedUntil = Date.now() + 15 * 60000; return { error: 'rate-limited' }; }
  if (!r.ok || !r.json) return { error: r.status || 'network' };
  let best = null;
  for (const w of r.json.results || []) {
    const sim = SL.titleSimilarity(p.title, w.title || '');
    if (sim < 0.88) continue;
    const o = fromOpenAlex(w);
    const published = o.sourceType && o.sourceType !== 'repository';
    const score = sim + (published ? 0.05 : 0);
    if (!best || score > best.score) best = { o, sim, score };
  }
  if (!best) return { miss: true };
  return Object.assign(best.o, { sim: best.sim });
}

async function scopusSearch(p, s) {
  const q = 'TITLE("' + p.title.replace(/["{}()[\]\\]/g, ' ').replace(/\s+/g, ' ').trim() + '")';
  const params = new URLSearchParams({
    query: q, count: '5',
    field: 'dc:title,prism:publicationName,prism:issn,prism:eIssn,prism:aggregationType,subtypeDescription,prism:doi,prism:coverDate'
  });
  const r = await LIMITS.scopus(() => fetchJson('https://api.elsevier.com/content/search/scopus?' + params.toString(), {
    headers: { 'X-ELS-APIKey': s.scopusKey, Accept: 'application/json' }
  }));
  if (r.status === 401 || r.status === 403) return { error: 'auth' };
  if (!r.ok || !r.json) return { error: r.status || 'network' };
  const entries = (r.json['search-results'] && r.json['search-results'].entry) || [];
  for (const e of entries) {
    if (e.error) break;
    const sim = SL.titleSimilarity(p.title, e['dc:title'] || '');
    if (sim >= 0.9) {
      return {
        found: true,
        venue: e['prism:publicationName'] || null,
        aggregation: e['prism:aggregationType'] || null,
        subtype: e.subtypeDescription || null,
        issns: SL.issnList([e['prism:issn'], e['prism:eIssn']].join(' ')),
        doi: e['prism:doi'] ? e['prism:doi'].toLowerCase() : null
      };
    }
  }
  return { found: false };
}

async function resolvePaper(p, s, force, sjrIdx, wosIdx) {
  const cache = await getCache();
  const key = cacheKey(p);
  const c = cache[key];
  if (!force && c && c.v === RES_VERSION) {
    const age = Date.now() - c.t;
    const ttl = c.transient ? TTL_TRANSIENT : c.found ? TTL_FOUND : TTL_MISS;
    const scopusOk = !s.scopusKey || c.res.scopus;
    if (age < ttl && scopusOk) return c.res;
  }

  const res = {
    via: null, sim: 0, doi: null, title: null, year: null, workType: null, venue: null, series: null,
    issns: [], sourceType: null, publisher: null, doaj: false, event: null, oaId: null, scopus: null
  };
  let transient = false;

  const cr = await crossrefLookup(p, s);
  if (cr.error) transient = true;
  if (cr.doi) {
    Object.assign(res, cr, { via: 'Crossref' });
    const hasIssnHit = (cr.issns || []).some((i) => (sjrIdx && sjrIdx.byIssn.has(i)) || (wosIdx && wosIdx.byIssn.has(i)));
    const isPreprint = cr.workType === 'posted-content' || PREPRINT_DOI_RE.test(cr.doi);
    if (!hasIssnHit || isPreprint) {
      const oa = await openalexByDoi(cr.doi, s);
      if (oa) {
        res.oaId = oa.oaId;
        res.sourceType = oa.sourceType;
        res.doaj = oa.doaj;
        res.issns = [...new Set(res.issns.concat(oa.issns))];
        if (!res.publisher) res.publisher = oa.publisher;
        if (!res.venue) res.venue = oa.venue;
        if (oa.venue && oa.sourceType && oa.sourceType !== 'repository' && isPreprint && s.usePublishedVersion) {
          res.venue = oa.venue;
          res.workType = oa.workType;
          if (oa.doi && !PREPRINT_DOI_RE.test(oa.doi)) res.doi = oa.doi;
        }
        res.via = 'Crossref + OpenAlex';
      }
    }
  } else {
    const oa = await openalexSearch(p, s);
    if (oa.error) transient = true;
    if (oa.title) Object.assign(res, oa, { via: 'OpenAlex' });
  }

  if (s.scopusKey) {
    const sc = await scopusSearch(p, s);
    if (sc.error) { res.scopus = { error: sc.error }; transient = transient || sc.error !== 'auth'; } else res.scopus = sc;
  }

  cache[key] = { t: Date.now(), v: RES_VERSION, res, found: !!res.via, transient };
  saveCacheSoon();
  return res;
}

/* ---------------- classification ---------------- */
const ABBREV_MAP = {
  proc: 'proceedings', int: 'international', conf: 'conference', trans: 'transactions',
  j: 'journal', comput: 'computer', mach: 'machine', learn: 'learning', artif: 'artificial',
  intell: 'intelligence', inf: 'information', syst: 'systems', netw: 'networks',
  eng: 'engineering', sci: 'science', med: 'medical', mag: 'magazine', lett: 'letters',
  rev: 'review', ann: 'annals', res: 'research', soc: 'society', nat: 'nature'
};
function expandVenueAbbrev(v) {
  const s = String(v || '').trim();
  if (!s) return '';
  return s.replace(/\b([A-Za-z]{1,8})\./g, (m, w) => ABBREV_MAP[w.toLowerCase()] || m);
}
function lookup(idx, issns, names) {
  for (const i of issns || []) {
    const r = idx.byIssn.get(i);
    if (r) return { rec: r, by: 'ISSN ' + SL.fmtIssn(i) };
  }
  for (const n of names) {
    const k = SL.normVenue(n);
    if (k && k.length > 3 && idx.byTitle.has(k)) return { rec: idx.byTitle.get(k), by: 'title' };
  }
  return null;
}

function pendingMatch(p, s) {
  const kws = String(s.pendingKeywords || '').split(',').map((x) => x.trim()).filter(Boolean);
  const hay = [p.venue, p.title].join(' ');
  return kws.find((k) => new RegExp('\\b' + k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'i').test(hay)) || null;
}

function classify(p, res, sjrIdx, wosIdx, s) {
  const hints = SL.venueHints(p.venue);
  const cleanVenue = SL.cleanScholarVenue(p.venue);
  const nowYear = new Date().getFullYear();
  const warnings = [];
  const rawWt = res.workType || '';
  const rawDoi = res.doi || '';
  const resIsPreprint = rawWt === 'posted-content' || rawWt === 'preprint' || res.sourceType === 'repository' || PREPRINT_DOI_RE.test(rawDoi);
  const ignorePreprintOverride = !hints.preprint && !hints.empty && resIsPreprint;

  const effectiveDoi = ignorePreprintOverride ? null : (res.doi || null);
  const effectiveSourceType = ignorePreprintOverride ? null : res.sourceType;
  const wt = ignorePreprintOverride ? '' : rawWt;
  const issns = ignorePreprintOverride
    ? SL.issnList((res.scopus && res.scopus.issns ? res.scopus.issns : []).join(' '))
    : [...new Set((res.issns || []).concat(res.scopus && res.scopus.issns ? res.scopus.issns : []))];
  const expandedVenue = expandVenueAbbrev(cleanVenue);
  const names = ignorePreprintOverride
    ? [res.scopus && res.scopus.venue, cleanVenue, expandedVenue].filter(Boolean)
    : [res.venue, res.series, res.scopus && res.scopus.venue, cleanVenue, expandedVenue].filter(Boolean);

  let sjrHit = sjrIdx.loaded ? lookup(sjrIdx, issns, names) : null;
  let wosHit = wosIdx.loaded ? lookup(wosIdx, issns, names) : null;
  if (sjrHit && !wosHit && wosIdx.loaded) {
    for (const i of sjrHit.rec.issns || []) if (!issns.includes(i)) issns.push(i);
    wosHit = lookup(wosIdx, issns, names);
  } else if (wosHit && !sjrHit && sjrIdx.loaded) {
    for (const i of wosHit.rec.i || []) if (!issns.includes(i)) issns.push(i);
    sjrHit = lookup(sjrIdx, issns, names);
  }
  const sjr = sjrHit && sjrHit.rec;
  const wos = wosHit && wosHit.rec;
  const sjrType = sjr ? sjr.type : '';

  let kind = 'other';
  const scholarSaysPreprint = hints.preprint && !(s.usePublishedVersion && res.via && wt !== 'posted-content' && effectiveSourceType !== 'repository');
  if (scholarSaysPreprint) kind = 'preprint';
  else if (wt === 'proceedings-article' || effectiveSourceType === 'conference' || /conference/.test(sjrType) || (!ignorePreprintOverride && res.event)) kind = 'conference';
  else if (wt === 'book-chapter' && (hints.conf || SERIES_RE.test(names.join(' ')))) kind = 'conference';
  else if (wt === 'journal-article' || wt === 'article' || effectiveSourceType === 'journal' || /journal/.test(sjrType)) kind = hints.conf && !/journal/i.test(names.join(' ')) && wt !== 'journal-article' ? 'conference' : 'journal';
  else if (wt === 'posted-content' || wt === 'preprint' || effectiveSourceType === 'repository' || hints.preprint) kind = 'preprint';
  else if (wt === 'dissertation' || hints.thesis) kind = 'thesis';
  else if (hints.patent) kind = 'patent';
  else if (/book|monograph|reference/.test(wt) || sjrType === 'book series' || hints.book) kind = hints.conf ? 'conference' : 'book';
  else if (hints.conf) kind = 'conference';
  else if (res.scopus && res.scopus.found) kind = /conference/i.test(res.scopus.aggregation || '') ? 'conference' : /journal/i.test(res.scopus.aggregation || '') ? 'journal' : 'other';
  else if (!hints.empty && cleanVenue) kind = 'journal-unverified';

  const publisherShort = SL.shortPublisher((!ignorePreprintOverride && res.publisher) || (sjr && sjr.publisher) || (wos && wos.p), effectiveDoi);
  const hasPublishedDoi = !!(effectiveDoi && !PREPRINT_DOI_RE.test(effectiveDoi));

  // --- Scopus ---
  let scopus = 'unknown', scopusWhy = '';
  const kw = pendingMatch(p, s);
  if (res.scopus && res.scopus.found) { scopus = 'indexed'; scopusWhy = 'Document found via Scopus API'; }
  else if (sjr) { scopus = 'indexed'; scopusWhy = 'Source listed in SCImago (Scopus) — matched by ' + sjrHit.by; }
  else if (kind === 'conference' && hasPublishedDoi && s.inferProceedings && /^10\.(1109|1145|1007|1117|5220|3233)\//.test(effectiveDoi)) {
    scopus = 'likely'; scopusWhy = publisherShort + ' proceedings are routinely indexed in Scopus (inferred, not verified)';
  } else if (!hasPublishedDoi && kw && (!p.year || p.year >= nowYear - 1) && kind !== 'preprint') {
    scopus = 'pending'; scopusWhy = 'Recent "' + kw + '" venue without a published DOI yet — expected once proceedings are indexed';
  } else if (res.scopus && res.scopus.found === false && sjrIdx.loaded) { scopus = 'no'; scopusWhy = 'Not found in Scopus API or SCImago list'; }
  else if (kind === 'preprint') { scopus = 'no'; scopusWhy = 'Preprint server — not indexed'; }
  else if (sjrIdx.loaded && (res.via || cleanVenue)) { scopus = 'no'; scopusWhy = 'Venue not found in the SCImago (Scopus) source list'; }
  else if (!sjrIdx.loaded) { scopusWhy = 'SCImago data not loaded'; }

  // --- SJR quartile ---
  let sjrQ = null, sjrWhy = '';
  const rankable = kind === 'journal' || kind === 'journal-unverified' || (s.rankProceedings && ['conference', 'book'].includes(kind));
  if (sjr && sjr.q && rankable) sjrQ = sjr.q;
  else if (!sjrIdx.loaded) sjrWhy = 'no-data';
  else if (kind === 'conference') sjrWhy = 'conference';
  else if (kind === 'preprint') sjrWhy = 'preprint';
  else if (scopus === 'pending') sjrWhy = 'pending';
  else if (!sjr) sjrWhy = 'not-in-scopus';
  else if (!sjr.q) sjrWhy = 'no-quartile';
  else sjrWhy = 'book';

  // --- Web of Science / JCR ---
  let jcrQ = null, jcrWhy = '';
  const editions = wos ? wos.e.slice() : [];
  const journalLike = kind === 'journal' || kind === 'journal-unverified';
  if (!wosIdx.loaded) jcrWhy = 'no-data';
  else if (wos && wos.q && journalLike) jcrQ = wos.q;
  else if (kind === 'conference') jcrWhy = 'conference';
  else if (kind === 'preprint') jcrWhy = 'preprint';
  else if (wos && !wos.q) jcrWhy = wosIdx.hasJcr ? 'no-jif' : 'no-jcr-data';
  else if (!wos && (scopus === 'indexed' || scopus === 'likely') && journalLike) jcrWhy = 'scopus-only';
  else jcrWhy = 'not-indexed';

  if (sjr && sjr.coverage && p.year) {
    const ends = sjr.coverage.match(/(\d{4})/g);
    if (ends) {
      const last = Math.max.apply(null, ends.map(Number));
      if (p.year > last + 1 && sjrIdx.year && last < sjrIdx.year - 1) warnings.push('SCImago coverage for this source ends in ' + last + ' — it may have been discontinued from Scopus.');
    }
  }
  if (res.via && res.sim < 0.93) warnings.push('Fuzzy title match (' + Math.round(res.sim * 100) + '%). Please verify.');
  if (hints.preprint && kind !== 'preprint') warnings.push('Listed as a preprint on Scholar; analytics use the published version found via ' + res.via + '.');

  return {
    id: p.id,
    kind,
    year: p.year || res.year,
    doi: effectiveDoi || (ignorePreprintOverride ? null : res.doi),
    via: ignorePreprintOverride ? null : res.via,
    sim: res.sim,
    oaId: res.oaId,
    venue: {
      name: (!ignorePreprintOverride && res.venue) || (wos && wos.t) || (sjr && sjr.title) || cleanVenue || '',
      series: ignorePreprintOverride ? null : res.series,
      event: ignorePreprintOverride ? null : res.event,
      issns,
      publisher: (!ignorePreprintOverride && res.publisher) || (sjr && sjr.publisher) || (wos && wos.p) || '',
      publisherShort,
      sourceType: effectiveSourceType,
      workType: wt || null,
      doaj: ignorePreprintOverride ? false : res.doaj
    },
    scopus, scopusWhy,
    scopusApi: res.scopus ? (res.scopus.error ? 'error:' + res.scopus.error : res.scopus.found ? 'found' : 'not-found') : null,
    sjr: sjr ? {
      title: sjr.title, sid: sjr.sid, type: sjr.type, q: sjr.q, sjr: sjr.sjr, citeScore: sjr.citeScore ?? null, h: sjr.h,
      categories: sjr.categories, areas: sjr.areas, country: sjr.country, coverage: sjr.coverage,
      publisher: sjr.publisher, oa: sjr.oa, by: sjrHit.by, year: sjrIdx.year
    } : null,
    sjrQ, sjrWhy,
    wos: wos ? { title: wos.t, editions, jif: wos.f, q: wos.q, cats: wos.c, year: wos.y, by: wosHit.by } : null,
    jcrQ, jcrWhy,
    warnings
  };
}

async function sourcesMeta(s) {
  const [sjr, wos] = await Promise.all([getSjr(), getWos()]);
  return {
    sjr: { loaded: sjr.loaded, source: sjr.source, count: sjr.count, year: sjr.year, importedAt: sjr.importedAt },
    wos: { loaded: wos.loaded, source: wos.source, count: wos.count, editions: wos.editions, year: wos.year, hasJcr: wos.hasJcr, imports: wos.imports },
    openalexLimited: Date.now() < openalexBlockedUntil,
    scopusKey: !!s.scopusKey,
    email: !!s.email
  };
}

/* ---------------- messaging ---------------- */
const EMPTY_RES = {
  via: null, sim: 0, doi: null, title: null, year: null, workType: null, venue: null, series: null,
  issns: [], sourceType: null, publisher: null, doaj: false, event: null, oaId: null, scopus: null
};

api.runtime.onConnect.addListener((port) => {
  if (port.name !== 'scholar-lens') return;
  let cancelled = false;
  port.onDisconnect.addListener(() => { cancelled = true; });
  port.onMessage.addListener(async (msg) => {
    if (msg.type === 'ping') return;
    if (msg.type !== 'analyze') return;
    const s = await SL.getSettings();
    const [sjrIdx, wosIdx, cache] = await Promise.all([getSjr(), getWos(), getCache()]);
    const send = (m) => { if (!cancelled) try { port.postMessage(m); } catch (_) { cancelled = true; } };
    send({ type: 'meta', sources: await sourcesMeta(s), runId: msg.runId });

    const papers = msg.papers || [];
    const batch = [];
    const toFetch = [];

    for (const p of papers) {
      const forceThis = !!(msg.force && (!msg.onlyIds || msg.onlyIds.includes(p.id)));
      const c = !forceThis && cache[cacheKey(p)];
      if (c && c.v === RES_VERSION) {
        const age = Date.now() - c.t;
        const ttl = c.transient ? TTL_TRANSIENT : c.found ? TTL_FOUND : TTL_MISS;
        const scopusOk = !s.scopusKey || c.res.scopus;
        if (age < ttl && scopusOk) {
          batch.push({ id: p.id, data: classify(p, c.res, sjrIdx, wosIdx, s) });
          continue;
        }
      }

      const local = classify(p, EMPTY_RES, sjrIdx, wosIdx, s);
      const localMatchedJournal = !forceThis && !s.scopusKey && (local.wos || (local.sjr && (local.kind === 'journal' || local.kind === 'journal-unverified')));
      const localPreprintFinal = !forceThis && !s.scopusKey && local.kind === 'preprint' && !s.usePublishedVersion;
      if (localMatchedJournal || localPreprintFinal) {
        batch.push({ id: p.id, data: local });
      } else {
        if (local.kind === 'conference' || local.kind === 'preprint' || local.scopus === 'pending') {
          batch.push({ id: p.id, data: local });
        }
        toFetch.push(p);
      }
    }

    if (batch.length) send({ type: 'batch', items: batch, runId: msg.runId });

    let i = 0;
    const worker = async () => {
      while (!cancelled && i < toFetch.length) {
        const p = toFetch[i++];
        try {
          const res = await resolvePaper(p, s, msg.force && (!msg.onlyIds || msg.onlyIds.includes(p.id)), sjrIdx, wosIdx);
          send({ type: 'result', id: p.id, data: classify(p, res, sjrIdx, wosIdx, s), runId: msg.runId });
        } catch (e) {
          send({ type: 'result', id: p.id, data: null, error: String(e), runId: msg.runId });
        }
      }
    };
    if (toFetch.length) {
      await Promise.all(Array.from({ length: Math.min(8, toFetch.length) }, () => worker()));
    }
    send({ type: 'done', sources: await sourcesMeta(s), runId: msg.runId });
  });
});

api.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  (async () => {
    if (msg.type === 'status') {
      const s = await SL.getSettings();
      const cache = await getCache();
      sendResponse(Object.assign(await sourcesMeta(s), { cached: Object.keys(cache).length }));
    } else if (msg.type === 'resetDataset') {
      if (msg.dataset === 'sjr') {
        await api.storage.local.remove('sjr');
        SJR = null;
      } else if (msg.dataset === 'wos') {
        await api.storage.local.remove('wos');
        WOS = null;
      }
      const s = await SL.getSettings();
      sendResponse({ ok: true, sources: await sourcesMeta(s) });
    } else if (msg.type === 'clearCache') {
      CACHE = {};
      await api.storage.local.set({ rescache: {} });
      sendResponse({ ok: true });
    } else if (msg.type === 'openOptions') {
      api.runtime.openOptionsPage();
      sendResponse({ ok: true });
    } else sendResponse(null);
  })();
  return true;
});
