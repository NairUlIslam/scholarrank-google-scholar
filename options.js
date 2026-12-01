(() => {
  'use strict';
  const SL = globalThis.SL;
  const api = SL.api;
  const $ = (id) => document.getElementById(id);

  const CHECKBOX_KEYS = [
    'showRowBadges',
    'showSjrValue',
    'showCiteScore',
    'showJif',
    'fetchAllPapers',
    'usePublishedVersion',
    'inferProceedings',
    'rankProceedings'
  ];
  const TEXT_KEYS = ['pendingKeywords', 'email', 'openalexKey', 'scopusKey'];

  function toast(msg) {
    const el = $('toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toast.t);
    toast.t = setTimeout(() => el.classList.remove('show'), 2600);
  }

  async function refreshStatus() {
    const status = await api.runtime.sendMessage({ type: 'status' });
    const { overrides } = await api.storage.local.get('overrides');
    const ovrCount = overrides ? Object.keys(overrides).length : 0;

    if (status && status.sjr) {
      const s = status.sjr;
      const isCustom = s.source === 'imported';
      $('sjrState').textContent = s.loaded ? (isCustom ? `Custom · ${s.year || ''}` : `Built-in · ${s.year || ''}`) : 'Not loaded';
      $('sjrState').className = 'status-pill ' + (s.loaded ? (isCustom ? 'custom' : 'ok') : '');
      $('sjrDesc').textContent = s.loaded
        ? `${s.count.toLocaleString()} Scopus sources loaded (${isCustom ? 'custom CSV import' : 'built-in SCImago dataset'}).`
        : 'Not loaded. Drop a SCImago CSV export below.';
      $('sjrReset').classList.toggle('hidden', !isCustom);
    }

    if (status && status.wos) {
      const w = status.wos;
      const isCustom = w.source === 'imported';
      $('wosState').textContent = w.loaded ? (isCustom ? `Custom · ${w.year || ''}` : `Built-in · ${w.year || ''}`) : 'Not loaded';
      $('wosState').className = 'status-pill ' + (w.loaded ? (isCustom ? 'custom' : 'ok') : '');
      $('wosDesc').textContent = w.loaded
        ? `${w.count.toLocaleString()} journals (${w.editions.join(', ') || '—'}${w.hasJcr ? ', JIF & quartiles' : ', membership only'}).`
        : 'Not loaded. Drop Clarivate MJL or JCR CSV exports below.';
      $('wosReset').classList.toggle('hidden', !isCustom);
    }

    $('cacheCount').textContent = `${(status && status.cached) || 0} paper lookups currently cached locally.`;
    $('overrideCount').textContent = `${ovrCount} paper${ovrCount === 1 ? '' : 's'} with manual edits or exclusions.`;
  }

  async function initSettings() {
    const s = await SL.getSettings();
    for (const k of CHECKBOX_KEYS) {
      const el = $(k);
      el.checked = !!s[k];
      el.addEventListener('change', async () => {
        const cur = await SL.getSettings();
        cur[k] = el.checked;
        await api.storage.local.set({ settings: cur });
        toast('Setting saved');
      });
    }
    const rv = $('rankingView');
    if (rv) {
      rv.value = s.rankingView || 'both';
      rv.addEventListener('change', async () => {
        const cur = await SL.getSettings();
        cur.rankingView = rv.value;
        await api.storage.local.set({ settings: cur });
        toast('Default ranking view saved');
      });
    }
    let saveTimer = null;
    for (const k of TEXT_KEYS) {
      const el = $(k);
      el.value = s[k] || '';
      el.addEventListener('input', () => {
        clearTimeout(saveTimer);
        saveTimer = setTimeout(async () => {
          const cur = await SL.getSettings();
          cur[k] = el.value.trim();
          await api.storage.local.set({ settings: cur });
          toast('Setting saved');
        }, 350);
      });
    }
  }

  function wireDropzone(dropEl, inputEl, onFiles) {
    dropEl.addEventListener('click', () => inputEl.click());
    dropEl.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); inputEl.click(); } });
    dropEl.addEventListener('dragover', (e) => { e.preventDefault(); dropEl.classList.add('drag'); });
    dropEl.addEventListener('dragleave', () => dropEl.classList.remove('drag'));
    dropEl.addEventListener('drop', (e) => {
      e.preventDefault();
      dropEl.classList.remove('drag');
      if (e.dataTransfer.files && e.dataTransfer.files.length) onFiles(e.dataTransfer.files);
    });
    inputEl.addEventListener('change', () => {
      if (inputEl.files && inputEl.files.length) onFiles(inputEl.files);
      inputEl.value = '';
    });
  }

  async function handleSjrFiles(files) {
    const file = files[0];
    try {
      const text = await file.text();
      const parsed = SL.parseSjrCsv(text, file.name);
      await api.storage.local.set({
        sjr: { year: parsed.year, rows: parsed.rows, importedAt: Date.now(), source: 'imported' }
      });
      await refreshStatus();
      toast(`Imported ${parsed.rows.length.toLocaleString()} SCImago sources`);
    } catch (e) {
      toast('SCImago import failed: ' + (e.message || e));
    }
  }

  async function handleWosFiles(files) {
    const hint = $('wosEdition').value;
    try {
      const { wos } = await api.storage.local.get('wos');
      let merged = wos && Array.isArray(wos.rows) ? wos.rows : [];
      const imports = wos && Array.isArray(wos.imports) ? wos.imports.slice() : [];
      let totalParsed = 0;

      for (const file of files) {
        const text = await file.text();
        const parsed = SL.parseWosCsv(text, file.name, hint);
        merged = SL.mergeWos(merged, parsed.rows);
        totalParsed += parsed.rows.length;
        imports.push({ name: file.name, count: parsed.rows.length, editions: parsed.editions, year: parsed.year });
      }
      await api.storage.local.set({
        wos: { rows: merged, imports, importedAt: Date.now(), source: 'imported' }
      });
      await refreshStatus();
      toast(`Imported ${totalParsed.toLocaleString()} WoS rows (${merged.length.toLocaleString()} total)`);
    } catch (e) {
      toast('WoS import failed: ' + (e.message || e));
    }
  }

  wireDropzone($('sjrDrop'), $('sjrFile'), handleSjrFiles);
  wireDropzone($('wosDrop'), $('wosFile'), handleWosFiles);

  $('sjrReset').addEventListener('click', async () => {
    await api.runtime.sendMessage({ type: 'resetDataset', dataset: 'sjr' });
    await refreshStatus();
    toast('Restored built-in SCImago dataset');
  });

  $('wosReset').addEventListener('click', async () => {
    await api.runtime.sendMessage({ type: 'resetDataset', dataset: 'wos' });
    await refreshStatus();
    toast('Restored built-in Clarivate JCR dataset');
  });

  $('clearCacheBtn').addEventListener('click', async () => {
    await api.runtime.sendMessage({ type: 'clearCache' });
    await refreshStatus();
    toast('Metadata lookup cache cleared');
  });

  $('clearOverridesBtn').addEventListener('click', async () => {
    await api.storage.local.remove('overrides');
    await refreshStatus();
    toast('All manual paper overrides reset');
  });

  initSettings();
  refreshStatus();
})();
