(() => {
  'use strict';
  const SL = globalThis.SL;
  const api = SL.api;
  const $ = (id) => document.getElementById(id);

  let activeTabId = null;

  function openOptions() {
    api.runtime.openOptionsPage();
  }

  $('openOptionsTop').addEventListener('click', openOptions);
  $('openOptionsBtn').addEventListener('click', openOptions);

  async function loadStatus() {
    const status = await api.runtime.sendMessage({ type: 'status' });
    const pills = [];
    if (status && status.sjr) {
      if (status.sjr.loaded) {
        const tag = status.sjr.source === 'imported' ? 'Custom' : 'Built-in';
        pills.push(`<span class="ds-pill ok">SJR ${status.sjr.year || ''} · ${tag}</span>`);
      } else {
        pills.push('<span class="ds-pill warn">SJR not loaded</span>');
      }
    }
    if (status && status.wos) {
      if (status.wos.loaded) {
        const tag = status.wos.source === 'imported' ? 'Custom' : 'Built-in';
        pills.push(`<span class="ds-pill ok">${status.wos.hasJcr ? 'JCR' : 'WoS'} ${status.wos.year || ''} · ${tag}</span>`);
      } else {
        pills.push('<span class="ds-pill warn">WoS not loaded</span>');
      }
    }
    if (status && typeof status.cached === 'number') {
      pills.push(`<span class="ds-pill">${status.cached} cached</span>`);
    }
    $('dsPills').innerHTML = pills.join('');
  }

  async function loadSettings() {
    const s = await SL.getSettings();
    $('optShowRowBadges').checked = !!s.showRowBadges;
    $('optFetchAllPapers').checked = !!s.fetchAllPapers;

    const paintSeg = (mode) => {
      $('viewSeg').querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.view === mode));
    };
    paintSeg(s.rankingView || 'both');

    const saveToggle = async (key, val) => {
      const cur = await SL.getSettings();
      cur[key] = val;
      await api.storage.local.set({ settings: cur });
    };
    $('viewSeg').addEventListener('click', (e) => {
      const b = e.target.closest('button[data-view]');
      if (!b) return;
      paintSeg(b.dataset.view);
      saveToggle('rankingView', b.dataset.view);
    });
    $('optShowRowBadges').addEventListener('change', (e) => saveToggle('showRowBadges', e.target.checked));
    $('optFetchAllPapers').addEventListener('change', (e) => saveToggle('fetchAllPapers', e.target.checked));
  }

  async function loadLiveTab() {
    const [tab] = await api.tabs.query({ active: true, currentWindow: true });
    if (!tab || !tab.url || !/https:\/\/scholar\.google\.[^/]+\/citations/i.test(tab.url)) return;
    activeTabId = tab.id;
    try {
      const res = await api.tabs.sendMessage(tab.id, { type: 'getSummary' });
      if (!res || !res.ok) return;
      $('emptyPanel').classList.add('hidden');
      $('livePanel').classList.remove('hidden');
      $('authorName').textContent = res.author || 'Author Profile';
      $('liveBadge').textContent = res.running ? `Analysing ${res.analysed}/${res.total}` : `${res.counted} papers`;
      $('liveBadge').classList.toggle('busy', !!res.running);
      $('cntScie').textContent = res.scie;
      $('cntEsci').textContent = res.esci;
      $('cntScopus').innerHTML = res.scopus + (res.scopusPending ? `<sup>+${res.scopusPending}</sup>` : '');
      $('cntJif').textContent = res.wosJif;
      $('qSummary').innerHTML =
        `SJR: <strong>${res.sjrQ1} Q1 · ${res.sjrQ2} Q2 · ${res.sjrQ3} Q3 · ${res.sjrQ4} Q4</strong><br>` +
        `JCR: <strong>${res.jcrQ1} Q1 · ${res.jcrQ2} Q2 · ${res.jcrQ3} Q3 · ${res.jcrQ4} Q4</strong>`;
    } catch (_) {
      /* content script not active on this tab */
    }
  }

  $('btnReport').addEventListener('click', async () => {
    if (!activeTabId) return;
    await api.tabs.sendMessage(activeTabId, { type: 'openDrawer', tab: 'overview' });
    window.close();
  });

  $('btnReanalyze').addEventListener('click', async () => {
    if (!activeTabId) return;
    await api.tabs.sendMessage(activeTabId, { type: 'reanalyze' });
    setTimeout(loadLiveTab, 300);
  });

  loadStatus();
  loadSettings();
  loadLiveTab();
})();
