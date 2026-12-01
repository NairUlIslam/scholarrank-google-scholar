/* Shared helpers. Loaded as a classic script in the content script, the
   service worker (importScripts) and the extension pages. */
(function (root) {
  'use strict';

  const SL = root.SL || (root.SL = {});

  SL.normText = function (s) {
    return String(s || '')
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/&amp;/g, ' and ')
      .replace(/&/g, ' and ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/[^a-z0-9]+/g, ' ')
      .trim()
      .replace(/\s+/g, ' ');
  };

  SL.normVenue = function (s) {
    return SL.normText(s).replace(/^the /, '').replace(/ the$/, '');
  };

  function bigrams(s) {
    const out = new Map();
    const t = s.replace(/ /g, '');
    for (let i = 0; i < t.length - 1; i++) {
      const g = t.slice(i, i + 2);
      out.set(g, (out.get(g) || 0) + 1);
    }
    return out;
  }

  /* Dice coefficient over character bigrams of normalised strings. */
  SL.similarity = function (a, b) {
    a = SL.normText(a);
    b = SL.normText(b);
    if (!a || !b) return 0;
    if (a === b) return 1;
    const A = bigrams(a), B = bigrams(b);
    let inter = 0, na = 0, nb = 0;
    A.forEach((v, k) => { na += v; if (B.has(k)) inter += Math.min(v, B.get(k)); });
    B.forEach((v) => { nb += v; });
    return na + nb ? (2 * inter) / (na + nb) : 0;
  };

  /* Title similarity that also tolerates a dropped subtitle. */
  SL.titleSimilarity = function (scholarTitle, candidate) {
    const s = SL.similarity(scholarTitle, candidate);
    const head = String(candidate || '').split(/[:?.]\s/)[0];
    const sHead = String(scholarTitle || '').split(/[:?.]\s/)[0];
    const alt = Math.max(
      head.length > 25 ? SL.similarity(scholarTitle, head) : 0,
      sHead.length > 25 ? SL.similarity(sHead, candidate) : 0
    );
    return Math.max(s, alt * 0.97);
  };

  SL.issnList = function (text) {
    const out = [];
    String(text || '').replace(/\b(\d{4})-?(\d{3}[\dXx])\b/g, (_, a, b) => {
      const v = (a + b).toUpperCase();
      if (v !== '00000000' && !out.includes(v)) out.push(v);
      return _;
    });
    return out;
  };

  SL.fmtIssn = function (i) {
    return i && i.length === 8 ? i.slice(0, 4) + '-' + i.slice(4) : i || '';
  };

  /* Robust CSV parser with delimiter auto-detection. */
  SL.parseCSV = function (text, delimiter) {
    text = String(text || '').replace(/^\uFEFF/, '');
    if (!delimiter) {
      const sample = text.slice(0, 5000).split(/\r?\n/).slice(0, 8).join('\n');
      const counts = [';', ',', '\t'].map((d) => [d, sample.split(d).length]);
      counts.sort((x, y) => y[1] - x[1]);
      delimiter = counts[0][0];
    }
    const rows = [];
    let row = [], field = '', q = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (q) {
        if (c === '"') {
          if (text[i + 1] === '"') { field += '"'; i++; } else q = false;
        } else field += c;
      } else if (c === '"') {
        q = true;
      } else if (c === delimiter) {
        row.push(field); field = '';
      } else if (c === '\n' || c === '\r') {
        if (c === '\r' && text[i + 1] === '\n') i++;
        row.push(field); field = '';
        if (row.length > 1 || row[0] !== '') rows.push(row);
        row = [];
      } else field += c;
    }
    if (field !== '' || row.length) { row.push(field); rows.push(row); }
    return rows;
  };

  /* Strip volume/issue/pages from a Scholar venue line. */
  SL.cleanScholarVenue = function (raw) {
    let v = String(raw || '').trim();
    v = v.replace(/,\s*\d{4}\s*$/, '');
    v = v.replace(/^(19|20)\d{2}\s+/, '');
    const cut = v.search(/\s+\d+\s*(\(|,|-|$)|,\s*\d|,\s*e\d|\s+\(\d/);
    if (cut > 3) v = v.slice(0, cut);
    return v.replace(/[\s,.;:]+$/, '').trim();
  };

  const CONF_RE = /\b(conference|conf\.?|proceedings|proc\.|symposium|workshop|congress|colloquium|summit|meeting|challenge|convention|forum)\b|\b(ICASSP|CVPR|ICCV|ECCV|WACV|BMVC|NeurIPS|NIPS|ICML|ICLR|AAAI|IJCAI|MICCAI|ISBI|EMBC|IJCNN|ACL|EMNLP|NAACL|COLING|KDD|SIGIR|SIGGRAPH|CHI|INTERSPEECH|ICPR|ICIP|GLOBECOM|INFOCOM|ICC|VTC|DATE|DAC|ICRA|IROS)\b/i;
  const PREPRINT_RE = /\barxiv\b|biorxiv|medrxiv|chemrxiv|techrxiv|ssrn|research ?square|preprints?\.org|\bpreprint\b|psyarxiv|osf preprints|authorea|engrxiv|eartharxiv/i;
  const THESIS_RE = /\b(thesis|dissertation|phd|ph\.d|master'?s|m\.?tech|b\.?tech)\b/i;
  const PATENT_RE = /\bpatent\b|\bUS \d{6,}|\bWO \d{4}\/|\bEP \d{6,}/i;
  const BOOK_RE = /\b(book|handbook|encyclopedia|chapter)\b/i;

  SL.venueHints = function (raw) {
    const v = String(raw || '');
    return {
      conf: CONF_RE.test(v),
      preprint: PREPRINT_RE.test(v),
      thesis: THESIS_RE.test(v),
      patent: PATENT_RE.test(v),
      book: BOOK_RE.test(v),
      empty: !v.trim()
    };
  };

  const DOI_PUBLISHERS = [
    ['10.1109', 'IEEE'], ['10.1145', 'ACM'], ['10.1007', 'Springer'], ['10.1016', 'Elsevier'],
    ['10.3390', 'MDPI'], ['10.1117', 'SPIE'], ['10.1038', 'Nature'], ['10.1002', 'Wiley'],
    ['10.1111', 'Wiley'], ['10.1080', 'Taylor & Francis'], ['10.1108', 'Emerald'],
    ['10.1371', 'PLOS'], ['10.3389', 'Frontiers'], ['10.1186', 'BMC'], ['10.1093', 'Oxford'],
    ['10.1017', 'Cambridge'], ['10.1177', 'SAGE'], ['10.1088', 'IOP'], ['10.1063', 'AIP'],
    ['10.1021', 'ACS'], ['10.1039', 'RSC'], ['10.3233', 'IOS Press'], ['10.1142', 'World Scientific'],
    ['10.1155', 'Hindawi'], ['10.18653', 'ACL'], ['10.1609', 'AAAI'], ['10.24963', 'IJCAI'],
    ['10.1049', 'IET'], ['10.1515', 'De Gruyter'], ['10.1364', 'Optica'], ['10.1101', 'Cold Spring Harbor'],
    ['10.48550', 'arXiv'], ['10.21203', 'Research Square'], ['10.2139', 'SSRN'], ['10.36227', 'TechRxiv'],
    ['10.5220', 'SciTePress'], ['10.1051', 'EDP Sciences'], ['10.32604', 'Tech Science Press'],
    ['10.12688', 'F1000'], ['10.7717', 'PeerJ'], ['10.1126', 'Science (AAAS)'], ['10.1073', 'PNAS']
  ];

  SL.doiPublisher = function (doi) {
    const d = String(doi || '').toLowerCase();
    for (const [p, n] of DOI_PUBLISHERS) if (d.startsWith(p + '/')) return n;
    return '';
  };

  SL.shortPublisher = function (name, doi) {
    const fromDoi = SL.doiPublisher(doi);
    if (fromDoi) return fromDoi;
    const n = String(name || '');
    const known = [
      [/institute of electrical|ieee/i, 'IEEE'], [/association for computing|\bacm\b/i, 'ACM'],
      [/springer|nature/i, 'Springer'], [/elsevier/i, 'Elsevier'], [/mdpi|multidisciplinary digital/i, 'MDPI'],
      [/wiley/i, 'Wiley'], [/taylor|francis/i, 'Taylor & Francis'], [/emerald/i, 'Emerald'],
      [/spie/i, 'SPIE'], [/frontiers/i, 'Frontiers'], [/oxford/i, 'Oxford'], [/sage/i, 'SAGE']
    ];
    for (const [re, label] of known) if (re.test(n)) return label;
    return n.split(/[,(]/)[0].trim().slice(0, 28);
  };

  SL.escape = function (s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  };

  SL.DEFAULT_SETTINGS = {
    email: '',
    openalexKey: '',
    scopusKey: '',
    rankProceedings: false,
    inferProceedings: true,
    usePublishedVersion: true,
    pendingKeywords: 'MICCAI, LNCS, Lecture Notes, IEEE, ACM, Springer, SPIE',
    showRowBadges: true,
    fetchAllPapers: true,
    showSjrValue: true,
    showCiteScore: true,
    showJif: true,
    rankingView: 'both'
  };

  SL.api = typeof browser !== 'undefined' ? browser : chrome;

  SL.getSettings = async function () {
    const { settings } = await SL.api.storage.local.get('settings');
    return Object.assign({}, SL.DEFAULT_SETTINGS, settings || {});
  };

  SL.QUARTILES = ['Q1', 'Q2', 'Q3', 'Q4'];
  SL.WOS_EDITIONS = ['SCIE', 'SSCI', 'AHCI', 'ESCI'];
})(typeof globalThis !== 'undefined' ? globalThis : this);
