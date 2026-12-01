/* Parsers for user-supplied ranking datasets (SCImago SJR, Clarivate MJL / JCR exports). */
(function (root) {
  'use strict';
  const SL = root.SL;

  function findCol(header, tests, exclude) {
    for (const t of tests) {
      const idx = header.findIndex((h) => t.test(h) && !(exclude && exclude.test(h)));
      if (idx >= 0) return idx;
    }
    return -1;
  }

  function num(v) {
    if (v == null) return null;
    let s = String(v).trim();
    if (!s || /^(n\/?a|-|none|null)$/i.test(s)) return null;
    s = s.replace(/^</, '');
    if (/^\d+,\d+$/.test(s)) s = s.replace(',', '.');
    else s = s.replace(/,/g, '');
    const n = parseFloat(s);
    return isFinite(n) ? n : null;
  }

  function bestQuartile(text) {
    const m = String(text || '').match(/Q[1-4]/gi);
    if (!m) return null;
    return m.map((x) => x.toUpperCase()).sort()[0];
  }

  /* ---------- SCImago Journal Rank ---------- */
  SL.parseSjrCsv = function (text, filename) {
    const rows = SL.parseCSV(text);
    if (!rows.length) throw new Error('The file is empty.');
    const header = rows[0].map((h) => h.trim());
    const col = {
      sid: findCol(header, [/^sourceid$/i]),
      title: findCol(header, [/^title$/i]),
      type: findCol(header, [/^type$/i]),
      issn: findCol(header, [/^issn$/i]),
      sjr: findCol(header, [/^sjr$/i]),
      q: findCol(header, [/^sjr best quartile$/i, /quartile/i]),
      h: findCol(header, [/^h index$/i]),
      pub: findCol(header, [/^publisher$/i]),
      country: findCol(header, [/^country$/i]),
      coverage: findCol(header, [/^coverage$/i]),
      cats: findCol(header, [/^categories$/i]),
      areas: findCol(header, [/^areas$/i]),
      oa: findCol(header, [/^open access$/i])
    };
    if (col.title < 0 || col.issn < 0 || col.q < 0) {
      throw new Error('This does not look like a SCImago export (missing Title / Issn / SJR Best Quartile columns).');
    }
    let year = null;
    header.forEach((h) => { const m = h.match(/total docs\.?\s*\((\d{4})\)/i); if (m) year = +m[1]; });
    if (!year) { const m = String(filename || '').match(/(20\d{2})/); if (m) year = +m[1]; }

    const out = [];
    for (let r = 1; r < rows.length; r++) {
      const row = rows[r];
      const title = (row[col.title] || '').trim();
      if (!title) continue;
      const q = (row[col.q] || '').trim().toUpperCase();
      out.push([
        col.sid >= 0 ? row[col.sid] : '',
        title,
        col.type >= 0 ? (row[col.type] || '').trim().toLowerCase() : '',
        SL.issnList(row[col.issn]).join(','),
        col.sjr >= 0 ? num(row[col.sjr]) : null,
        /^Q[1-4]$/.test(q) ? q : null,
        col.h >= 0 ? num(row[col.h]) : null,
        col.pub >= 0 ? (row[col.pub] || '').trim() : '',
        col.cats >= 0 ? (row[col.cats] || '').trim() : '',
        col.country >= 0 ? (row[col.country] || '').trim() : '',
        col.coverage >= 0 ? (row[col.coverage] || '').trim() : '',
        col.oa >= 0 ? /yes/i.test(row[col.oa] || '') : false,
        col.areas >= 0 ? (row[col.areas] || '').trim() : ''
      ]);
    }
    if (out.length < 50) throw new Error('Only ' + out.length + ' rows were found. Please use the full SCImago "Download data" CSV.');
    return { year, rows: out };
  };

  SL.sjrRowToObj = function (r) {
    return {
      sid: r[0], title: r[1], type: r[2], issns: r[3] ? r[3].split(',') : [],
      sjr: r[4], q: r[5], citeScore: null, h: r[6], publisher: r[7], categories: r[8],
      country: r[9], coverage: r[10], oa: r[11], areas: r[12]
    };
  };

  SL.bundledSjrRowToObj = function (r) {
    return {
      sid: r[7] || '', title: r[0], type: r[5] || '', issns: r[1] ? r[1].split(',') : [],
      sjr: r[2], q: r[3], citeScore: r[4] != null ? r[4] : null, h: r[6] != null ? r[6] : null,
      publisher: '', categories: '', country: '', coverage: '', oa: false, areas: ''
    };
  };

  SL.bundledWosRowToObj = function (r, year) {
    return {
      t: r[0],
      i: r[1] ? r[1].split(',') : [],
      e: r[2] ? r[2].split(',').filter(Boolean) : [],
      f: r[3],
      q: r[4],
      c: (r[5] || []).map((c) => [c[0], c[1] || null, c[2] || null]),
      p: '',
      y: year || null
    };
  };

  /* ---------- Web of Science (MJL / JCR exports) ---------- */
  function editionFrom(text) {
    const s = String(text || '');
    const out = [];
    if (/emerging sources|\besci\b/i.test(s)) out.push('ESCI');
    if (/social sciences citation|\bssci\b/i.test(s)) out.push('SSCI');
    if (/arts\s*(&|and)\s*humanities|\bahci\b/i.test(s)) out.push('AHCI');
    if (/science citation index|\bscie\b|\bsci\b(?!-)/i.test(s.replace(/\bssci\b/ig, ''))) out.push('SCIE');
    return out;
  }
  SL.editionFrom = editionFrom;

  SL.parseWosCsv = function (text, filename, editionHint) {
    const rows = SL.parseCSV(text);
    let headerIdx = -1;
    for (let i = 0; i < Math.min(rows.length, 15); i++) {
      const r = rows[i].map((c) => c.trim());
      if (r.some((c) => /issn/i.test(c)) && r.some((c) => /title|journal|name/i.test(c))) { headerIdx = i; break; }
    }
    if (headerIdx < 0) throw new Error('Could not find a header row with ISSN and journal title columns.');
    const header = rows[headerIdx].map((h) => h.trim());
    const pre = rows.slice(0, headerIdx).map((r) => r.join(' ')).join(' ');

    const col = {
      title: findCol(header, [/^(journal title|journal name|full journal title|source title|title|journal)$/i, /journal (title|name)/i, /title/i], /abbrev/i),
      issn: findCol(header, [/^p?-?issn$/i, /print issn/i, /issn/i], /e-?issn|electronic/i),
      eissn: findCol(header, [/^e-?issn$/i, /electronic issn/i, /e-?issn/i]),
      edition: findCol(header, [/^edition$/i, /^web of science$/i, /edition/i, /citation index|^index$|collection|database/i]),
      q: findCol(header, [/jif quartile/i, /quartile/i]),
      jif: findCol(header, [/^(\d{4}\s+)?jif$/i, /^if(\(\d{4}\))?$/i, /journal impact factor/i, /impact factor/i, /^jif/i], /quartile|percentile|rank|5[- ]?year|without|jci/i),
      cat: findCol(header, [/web of science categor/i, /^category$/i, /categor/i]),
      pub: findCol(header, [/publisher/i])
    };
    if (col.issn < 0 && col.eissn < 0) throw new Error('No ISSN column found.');

    // Detect multi-column JCR exports (Category_1, IF Quartile(2025)_1, IF Rank(2025)_1, ...)
    const multiCats = [];
    header.forEach((h, idx) => {
      const m = h.match(/^category_(\d+)$/i);
      if (m) {
        const k = m[1];
        const qIdx = header.findIndex((x) => new RegExp('quartile.*_' + k + '$', 'i').test(x));
        const rIdx = header.findIndex((x) => new RegExp('rank.*_' + k + '$', 'i').test(x));
        multiCats.push({ cIdx: idx, qIdx, rIdx });
      }
    });

    let year = null;
    const yHead = col.jif >= 0 ? header[col.jif].match(/(20\d{2})/) : null;
    if (yHead) year = +yHead[1];
    if (!year) { const m = pre.match(/JCR Year:?\s*(20\d{2})/i); if (m) year = +m[1]; }
    if (!year) {
      for (const h of header) { const m = h.match(/\((20\d{2})\)/); if (m) { year = +m[1]; break; } }
    }

    const kind = col.jif >= 0 || col.q >= 0 || multiCats.some((mc) => mc.qIdx >= 0) ? 'jcr' : 'mjl';
    const fileEditions = editionFrom(filename || '');
    const hintEditions = editionHint && editionHint !== 'auto' ? [editionHint] : [];
    const preEditions = editionFrom((pre.match(/Editions?:?([^]*?)(Selected|$)/i) || [])[1] || '');

    const out = [];
    for (let r = headerIdx + 1; r < rows.length; r++) {
      const row = rows[r];
      const title = col.title >= 0 ? (row[col.title] || '').trim() : '';
      const issns = SL.issnList([col.issn >= 0 ? row[col.issn] : '', col.eissn >= 0 ? row[col.eissn] : ''].join(' '));
      if (!title && !issns.length) continue;
      if (/copyright|clarivate|by exporting/i.test(title) && !issns.length) continue;

      const cats = [];
      let eds = [];
      if (col.edition >= 0) eds = editionFrom(row[col.edition]);

      let q = null;
      if (multiCats.length) {
        for (const mc of multiCats) {
          const cn = (row[mc.cIdx] || '').trim();
          if (!cn) continue;
          const cq = mc.qIdx >= 0 ? bestQuartile(row[mc.qIdx]) : null;
          const cr = mc.rIdx >= 0 ? (row[mc.rIdx] || '').trim() : '';
          if (cq && (!q || cq < q)) q = cq;
          cats.push([cn, cr || null, cq]);
        }
      } else {
        const catText = col.cat >= 0 ? row[col.cat] || '' : '';
        const catRe = /([^;|]+?)\s*[-–(]\s*(SCIE|SSCI|AHCI|ESCI)\)?/g;
        let m;
        while ((m = catRe.exec(catText))) {
          cats.push([m[1].trim(), m[2], null]);
          if (!eds.includes(m[2])) eds.push(m[2]);
        }
        if (!cats.length && catText) {
          catText.split(/\s*[;|]\s*/).filter(Boolean).forEach((c) => cats.push([c.trim(), null, null]));
        }
        q = col.q >= 0 ? bestQuartile(row[col.q]) : null;
        if (q && cats.length === 1) cats[0][2] = q;
      }
      if (!eds.length) eds = hintEditions.length ? hintEditions : fileEditions.length ? fileEditions : preEditions;

      out.push({
        t: title,
        i: issns,
        e: eds,
        f: col.jif >= 0 ? num(row[col.jif]) : null,
        q,
        c: cats,
        p: col.pub >= 0 ? (row[col.pub] || '').trim() : '',
        y: year
      });
    }
    if (!out.length) throw new Error('No journal rows were found in this file.');
    const editions = [...new Set(out.flatMap((x) => x.e))];
    return { kind, year, editions, rows: out, missingEdition: out.some((x) => !x.e.length) };
  };

  SL.mergeWos = function (existingRows, newRows) {
    const map = new Map();
    const keyOf = (x) => (x.i && x.i.length ? x.i[0] : 't:' + SL.normVenue(x.t));
    const byIssn = new Map();
    const add = (x) => {
      let target = null;
      for (const i of x.i || []) if (byIssn.has(i)) { target = byIssn.get(i); break; }
      if (!target && !(x.i || []).length) target = map.get(keyOf(x)) || null;
      if (!target) {
        target = { t: x.t, i: [], e: [], f: null, q: null, c: [], p: x.p || '', y: x.y || null };
        map.set(keyOf(x), target);
      }
      for (const i of x.i || []) { if (!target.i.includes(i)) target.i.push(i); byIssn.set(i, target); }
      for (const e of x.e || []) if (!target.e.includes(e)) target.e.push(e);
      if (x.f != null && (target.f == null || (x.y || 0) >= (target.y || 0))) { target.f = x.f; }
      if (x.q && (!target.q || x.q < target.q)) target.q = x.q;
      if (x.y && (!target.y || x.y > target.y)) target.y = x.y;
      for (const c of x.c || []) {
        const ex = target.c.find((k) => k[0].toLowerCase() === c[0].toLowerCase());
        if (!ex) target.c.push(c.slice());
        else { if (!ex[1] && c[1]) ex[1] = c[1]; if (c[2] && (!ex[2] || c[2] < ex[2])) ex[2] = c[2]; }
      }
      if (!target.t && x.t) target.t = x.t;
      if (!target.p && x.p) target.p = x.p;
    };
    (existingRows || []).forEach(add);
    (newRows || []).forEach(add);
    return [...new Set(map.values())];
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
