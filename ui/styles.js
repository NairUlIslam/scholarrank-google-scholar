/* Styles injected into Scholar Lens shadow roots. */
(function (root) {
  'use strict';
  const SL = root.SL;

  const TOKENS = `
  :host {
    all: initial;
    --sl-font: "Inter", "SF Pro Text", -apple-system, BlinkMacSystemFont, "Segoe UI Variable", "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
    --ink: #0f172a; --ink2: #1e293b; --muted: #475569; --faint: #64748b;
    --line: rgba(15, 23, 42, .12); --line2: rgba(15, 23, 42, .18);
    --bg: #ffffff; --bg2: #f8fafc; --bg3: #f1f5f9;
    --brand: linear-gradient(135deg, #6366f1 0%, #8b5cf6 55%, #d946ef 100%);
    --accent: #4f46e5;
    --q1: #10b981; --q2: #84cc16; --q3: #f59e0b; --q4: #f43f5e; --qn: #94a3b8;
    --shadow-sm: 0 1px 3px rgba(15,23,42,.08), 0 1px 1px rgba(15,23,42,.04);
    --shadow: 0 12px 32px -12px rgba(30, 27, 75, .28), 0 4px 12px -6px rgba(15,23,42,.15);
    --shadow-lg: 0 30px 80px -20px rgba(30, 27, 75, .38), 0 10px 30px -10px rgba(15,23,42,.22);
    font-family: var(--sl-font);
    color: var(--ink);
    -webkit-font-smoothing: antialiased;
  }
  *, *::before, *::after { box-sizing: border-box; }
  button { font: inherit; color: inherit; cursor: pointer; border: 0; background: none; padding: 0; }
  a { color: inherit; text-decoration: none; }
  .num { font-variant-numeric: tabular-nums; }
  `;

  const PILLS = `
  .pills { display: flex; flex-wrap: wrap; gap: 5px; align-items: center; }
  .pill {
    display: inline-flex; align-items: stretch; height: 23px; border-radius: 7px; overflow: hidden;
    font: 600 11.5px/1 var(--sl-font); letter-spacing: .01em; white-space: nowrap;
    border: 1px solid var(--pb, #cbd5e1); background: var(--pbg, #f8fafc); color: var(--pc, #334155);
    transition: transform .15s ease, box-shadow .15s ease;
  }
  .pill > span { display: inline-flex; align-items: center; padding: 0 7px; }
  .pill > span + span { border-left: 1px solid var(--pb, #cbd5e1); }
  .pill .sub { font-weight: 600; opacity: .95; }
  .ico { width: 12px; height: 12px; flex: none; }
  .pill .ico { width: 11px; height: 11px; margin-right: 4px; flex: none; }
  .pill.dashed { border-style: dashed; }
  .pill.dotted { border-style: dotted; }
  .pill.ghost { background: transparent; }
  .pill.scie { --pc:#5b21b6; --pbg:#f3e8ff; --pb:#c4b5fd; }
  .pill.ssci { --pc:#86198f; --pbg:#fae8ff; --pb:#e879f9; }
  .pill.ahci { --pc:#9d174d; --pbg:#fce7f3; --pb:#f9a8d4; }
  .pill.esci { --pc:#3730a3; --pbg:#e0e7ff; --pb:#a5b4fc; }
  .pill.scopus { --pc:#9a3412; --pbg:#ffedd5; --pb:#fdba74; }
  .pill.oa { --pc:#075985; --pbg:#e0f2fe; --pb:#7dd3fc; }
  .pill.kind { --pc:#334155; --pbg:#ffffff; --pb:#cbd5e1; font-weight: 600; }
  .pill.warn { --pc:#92400e; --pbg:#fef3c7; --pb:#fcd34d; }
  .pill.muted { --pc:#475569; --pbg:#f8fafc; --pb:#cbd5e1; font-weight: 600; }
  .q { font-weight: 700; }
  .q.Q1 { color:#065f46; background:#d1fae5; }
  .q.Q2 { color:#3f6212; background:#ecfccb; }
  .q.Q3 { color:#92400e; background:#fef3c7; }
  .q.Q4 { color:#9f1239; background:#ffe4e6; }
  .q.QN { color:#475569; background:#f1f5f9; font-weight: 600; }
  .skel { height: 23px; border-radius: 7px; background: linear-gradient(90deg, #f1f5f9 0%, #e2e8f0 40%, #f1f5f9 80%); background-size: 200% 100%; animation: shimmer 1.4s infinite linear; }
  @keyframes shimmer { from { background-position: 100% 0; } to { background-position: -100% 0; } }
  `;

  SL.ROW_CSS = TOKENS + PILLS + `
  :host { display: block; margin-top: 7px; }
  .row { display: flex; align-items: center; gap: 5px; flex-wrap: wrap; cursor: default; }
  .row:hover .pill { box-shadow: var(--shadow-sm); }
  .row.excluded { opacity: .55; }
  .more { display: inline-flex; align-items: center; justify-content: center; width: 23px; height: 23px; border-radius: 7px; color: var(--faint); opacity: 0; transition: opacity .15s; }
  .row:hover .more { opacity: 1; }
  .more:hover { background: var(--bg3); color: var(--ink); }
  @media (hover: none) { .row { cursor: pointer; } .more { opacity: .8; } }
  `;

  SL.MAIN_CSS = TOKENS + PILLS + `
  /* ---------- sidebar card ---------- */
  .card {
    position: relative; margin: 0 0 18px; padding: 16px 15px 14px; border-radius: 16px;
    background: linear-gradient(180deg, #ffffff 0%, #fbfbff 100%);
    border: 1px solid var(--line); box-shadow: var(--shadow-sm);
    overflow: hidden;
  }
  .card::before {
    content: ""; position: absolute; inset: 0 0 auto 0; height: 3px; background: var(--brand); opacity: .95;
  }
  .hdr { display: flex; align-items: center; gap: 9px; }
  .logo { width: 24px; height: 24px; border-radius: 7px; background: var(--brand); display: grid; place-items: center; box-shadow: 0 4px 10px -4px rgba(99,102,241,.6); flex: none; }
  .logo svg { width: 14px; height: 14px; }
  .brand { display: flex; flex-direction: column; line-height: 1.15; min-width: 0; }
  .brand b { font-size: 14px; font-weight: 750; letter-spacing: -.01em; color: var(--ink); }
  .brand small { font-size: 10.5px; letter-spacing: .06em; text-transform: uppercase; color: var(--muted); font-weight: 650; margin-top: 2px; }
  .sp { flex: 1; }
  .icon-btn { width: 28px; height: 28px; border-radius: 8px; display: grid; place-items: center; color: var(--muted); transition: background .15s, color .15s; }
  .icon-btn:hover { background: var(--bg3); color: var(--ink); }
  .icon-btn svg { width: 16px; height: 16px; }
  .spin svg { animation: spin 1s linear infinite; }
  @keyframes spin { to { transform: rotate(360deg); } }

  .seg {
    display: grid; grid-template-columns: repeat(3, 1fr); gap: 3px; padding: 3px;
    border-radius: 10px; background: #eef2f6; border: 1px solid var(--line); margin-top: 11px;
  }
  .seg button {
    height: 26px; border-radius: 7px; font-size: 11.5px; font-weight: 650; color: var(--muted);
    transition: all .15s ease; white-space: nowrap; padding: 0 6px;
  }
  .seg button:hover { color: var(--ink); }
  .seg button.on { background: #ffffff; color: var(--ink); box-shadow: 0 1px 3px rgba(15,23,42,.12); }

  .progress { height: 4px; border-radius: 4px; background: var(--bg3); margin: 10px 0 2px; overflow: hidden; }
  .progress i { display: block; height: 100%; background: var(--brand); border-radius: 4px; transition: width .4s ease; }
  .status { font-size: 11.5px; color: var(--muted); margin-top: 4px; display: flex; justify-content: space-between; font-weight: 500; }

  .tiles { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; margin-top: 12px; }
  .tile {
    border-radius: 11px; padding: 9px 4px 8px; text-align: center; background: var(--tbg); border: 1px solid var(--tb);
    transition: transform .15s ease, box-shadow .15s ease; cursor: pointer;
  }
  .tile:hover { transform: translateY(-1px); box-shadow: var(--shadow-sm); }
  .tile .v { font-size: 20px; font-weight: 760; letter-spacing: -.03em; color: var(--tc); line-height: 1; }
  .tile .v sup { font-size: 10.5px; font-weight: 700; margin-left: 1px; letter-spacing: 0; opacity: .9; vertical-align: 6px; }
  .tile .l { font-size: 10px; letter-spacing: .06em; text-transform: uppercase; font-weight: 700; color: var(--tc); opacity: 1; margin-top: 4px; }
  .tile.scie { --tc:#5b21b6; --tbg:#f5f3ff; --tb:#ddd6fe; }
  .tile.esci { --tc:#3730a3; --tbg:#eef2ff; --tb:#c7d2fe; }
  .tile.scopus { --tc:#9a3412; --tbg:#fff7ed; --tb:#fed7aa; }
  .tile.jif { --tc:#0f766e; --tbg:#f0fdfa; --tb:#99f6e4; }
  .tile.q1 { --tc:#065f46; --tbg:#ecfdf5; --tb:#a7f3d0; }
  .tile.q2 { --tc:#3f6212; --tbg:#f7fee7; --tb:#bef264; }
  .tile.qn { --tc:#334155; --tbg:#f8fafc; --tb:#cbd5e1; }

  .bars { margin-top: 12px; display: grid; gap: 10px; }
  .bar-row { display: grid; grid-template-columns: 38px 1fr; gap: 8px; align-items: center; }
  .bar-label { font-size: 11px; font-weight: 750; letter-spacing: .05em; color: var(--ink2); }
  .bar { display: flex; height: 10px; border-radius: 99px; overflow: hidden; background: var(--bg3); gap: 2px; }
  .bar i { display: block; height: 100%; min-width: 0; transition: flex-grow .5s ease, filter .15s ease; }
  .bar i[data-filter] { cursor: pointer; }
  .bar i[data-filter]:hover { filter: brightness(.92); }
  .bar i.Q1 { background: var(--q1); } .bar i.Q2 { background: var(--q2); } .bar i.Q3 { background: var(--q3); } .bar i.Q4 { background: var(--q4); } .bar i.QN { background: var(--qn); }
  .legend { display: flex; gap: 4px 8px; margin-top: 5px; font-size: 11.5px; color: var(--ink2); flex-wrap: wrap; }
  .legend span { display: inline-flex; align-items: center; gap: 4px; padding: 1px 4px; border-radius: 5px; transition: background .15s, color .15s; }
  .legend span[data-filter] { cursor: pointer; }
  .legend span[data-filter]:hover { background: var(--bg3); color: var(--ink); }
  .legend b { color: var(--ink); font-weight: 700; }
  .dot { width: 8px; height: 8px; border-radius: 3px; display: inline-block; }
  .dot.Q1 { background: var(--q1); } .dot.Q2 { background: var(--q2); } .dot.Q3 { background: var(--q3); } .dot.Q4 { background: var(--q4); } .dot.QN { background: var(--qn); }

  .mix { margin-top: 12px; font-size: 12px; color: var(--muted); display: flex; flex-wrap: wrap; gap: 4px 10px; }
  .mix b { color: var(--ink); font-weight: 700; }
  .actions { display: flex; gap: 6px; margin-top: 12px; }
  .btn {
    flex: 1; height: 34px; border-radius: 9px; font-size: 12.5px; font-weight: 600; display: inline-flex; align-items: center; justify-content: center; gap: 6px;
    border: 1px solid var(--line2); background: #fff; color: var(--ink2); transition: all .15s ease;
  }
  .btn:hover { border-color: #a5b4fc; color: var(--accent); background: #fafaff; }
  .btn.primary { background: #1e1b4b; color: #fff; border-color: #1e1b4b; }
  .btn.primary:hover { background: #312e81; color: #fff; }
  .btn svg { width: 14px; height: 14px; }
  .banner { margin-top: 10px; padding: 9px 11px; border-radius: 10px; background: #fffbeb; border: 1px solid #fcd34d; color: #92400e; font-size: 12px; line-height: 1.45; }
  .banner a, .link { color: var(--accent); font-weight: 650; cursor: pointer; }
  .banner.info { background: #f5f7ff; border-color: #c7d2fe; color: #3730a3; }

  /* ---------- popover ---------- */
  .pop {
    position: fixed; z-index: 2147483000; width: 375px; max-width: calc(100vw - 24px); max-height: calc(100vh - 24px); overflow-y: auto;
    background: #ffffff;
    border: 1px solid rgba(15, 23, 42, .15); border-radius: 14px; box-shadow: var(--shadow-lg);
    padding: 16px; font-size: 13px; color: var(--ink2); line-height: 1.45;
    opacity: 0; transform: translateY(4px) scale(.98); pointer-events: none; transition: opacity .14s ease, transform .14s ease;
  }
  .pop.show { opacity: 1; transform: none; pointer-events: auto; }
  .pop .kicker { font-size: 11px; letter-spacing: .08em; text-transform: uppercase; color: var(--muted); font-weight: 700; display: flex; gap: 6px; align-items: center; }
  .pop-x { width: 24px; height: 24px; border-radius: 7px; display: grid; place-items: center; color: var(--muted); flex: none; }
  .pop-x:hover { background: var(--bg3); color: var(--ink); }
  .pop-x svg { width: 14px; height: 14px; }
  .pop h4 { margin: 5px 0 3px; font-size: 15.5px; font-weight: 750; color: var(--ink); letter-spacing: -.01em; line-height: 1.3; }
  .pop .meta { font-size: 12px; color: var(--muted); }
  .sec { margin-top: 11px; padding-top: 11px; border-top: 1px solid var(--line); }
  .sec-h { display: flex; align-items: center; gap: 8px; margin-bottom: 6px; }
  .sec-h .t { font-size: 11px; letter-spacing: .08em; text-transform: uppercase; font-weight: 750; color: var(--ink2); flex: 1; }
  .kv { display: grid; grid-template-columns: auto 1fr; gap: 4px 12px; font-size: 12.5px; }
  .kv dt { color: var(--muted); font-weight: 500; }
  .kv dd { margin: 0; color: var(--ink); }
  .cats { margin-top: 6px; display: flex; flex-wrap: wrap; gap: 5px; }
  .cat { font-size: 11.5px; padding: 3px 7px; border-radius: 6px; background: var(--bg2); border: 1px solid var(--line); color: var(--ink2); font-weight: 500; }
  .cat .sub { color: var(--muted); font-size: 10.5px; margin-left: 4px; }
  .cat .q { padding: 0 4px; border-radius: 3px; margin-left: 4px; font-size: 10.5px; }
  .why { font-size: 12px; color: var(--muted); margin-top: 4px; line-height: 1.45; }
  .warn-box { margin-top: 8px; padding: 8px 10px; border-radius: 8px; background: #fffbeb; border: 1px solid #fde68a; color: #92400e; font-size: 12px; }
  .links { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 12px; }
  .chip-link { font-size: 12px; font-weight: 600; padding: 5px 10px; border-radius: 7px; background: var(--bg3); color: var(--ink2); display: inline-flex; gap: 4px; align-items: center; }
  .chip-link:hover { background: #eef2ff; color: var(--accent); }
  .chip-link svg { width: 12px; height: 12px; }

  /* ---------- drawer ---------- */
  .scrim { position: fixed; inset: 0; z-index: 2147482990; background: rgba(15, 23, 42, .26); backdrop-filter: blur(2px); opacity: 0; pointer-events: none; transition: opacity .25s ease; }
  .scrim.open { opacity: 1; pointer-events: auto; }
  .drawer {
    position: fixed; z-index: 2147482995; top: 10px; right: 10px; bottom: 10px; width: min(660px, calc(100vw - 24px));
    background: #fff; border-radius: 20px; box-shadow: var(--shadow-lg); border: 1px solid var(--line);
    display: flex; flex-direction: column; overflow: hidden;
    transform: translateX(calc(100% + 30px)); transition: transform .38s cubic-bezier(.2,.8,.2,1);
  }
  .drawer.open { transform: none; }
  .d-head { padding: 18px 22px 0; background: linear-gradient(180deg, #faf9ff 0%, #ffffff 100%); border-bottom: 1px solid var(--line); }
  .d-title { display: flex; align-items: center; gap: 10px; }
  .d-title .logo { width: 34px; height: 34px; border-radius: 10px; }
  .d-title .logo svg { width: 19px; height: 19px; }
  .d-title h2 { margin: 0; font-size: 18.5px; font-weight: 760; letter-spacing: -.02em; color: var(--ink); }
  .d-title p { margin: 2px 0 0; font-size: 12.5px; color: var(--muted); }
  .d-head-row { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; margin-top: 12px; }
  .tabs { display: flex; gap: 2px; }
  .tab { padding: 9px 12px 10px; font-size: 13.5px; font-weight: 650; color: var(--muted); border-bottom: 2px solid transparent; transition: color .15s, border-color .15s; }
  .tab:hover { color: var(--ink); }
  .tab.on { color: var(--ink); border-bottom-color: var(--accent); }
  .tab .cnt { font-size: 11px; background: var(--bg3); border-radius: 99px; padding: 1px 7px; margin-left: 5px; color: var(--ink2); font-weight: 650; }
  .seg.d-seg { display: inline-grid; margin-top: 0; margin-bottom: 6px; padding: 3px; }
  .seg.d-seg button { height: 27px; font-size: 11.5px; padding: 0 9px; }

  .d-body { flex: 1; overflow-y: auto; padding: 20px 22px 28px; scroll-behavior: smooth; }
  .d-body::-webkit-scrollbar { width: 10px; }
  .d-body::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 10px; border: 3px solid #fff; }
  .d-foot { padding: 12px 22px; border-top: 1px solid var(--line); display: flex; gap: 8px; align-items: center; background: var(--bg2); }
  .d-foot .note { font-size: 11.5px; color: var(--muted); flex: 1; line-height: 1.4; }
  .d-foot .btn { flex: none; padding: 0 14px; }

  .h-sec { font-size: 11.5px; letter-spacing: .1em; text-transform: uppercase; font-weight: 750; color: var(--muted); margin: 22px 0 10px; display: flex; align-items: center; gap: 8px; }
  .h-sec:first-child { margin-top: 0; }
  .h-sec::after { content: ""; flex: 1; height: 1px; background: var(--line); }

  .stat-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; }
  .stat { border: 1px solid var(--line); border-radius: 14px; padding: 13px; background: #fff; }
  .stat .v { font-size: 26px; font-weight: 780; letter-spacing: -.03em; line-height: 1; color: var(--ink); }
  .stat .l { font-size: 12px; color: var(--ink2); margin-top: 6px; font-weight: 650; }
  .stat .s { font-size: 11.5px; color: var(--muted); margin-top: 2px; }

  .sum { display: grid; gap: 9px; }
  .sum-item { display: grid; grid-template-columns: 60px 1fr; gap: 14px; padding: 14px; border-radius: 14px; border: 1px solid var(--line); background: #fff; align-items: start; transition: border-color .15s; }
  .sum-item:hover { border-color: #c7d2fe; }
  .sum-num { height: 60px; border-radius: 12px; display: grid; place-items: center; background: var(--tbg); color: var(--tc); border: 1px solid var(--tb); }
  .sum-num b { font-size: 23px; font-weight: 780; letter-spacing: -.03em; line-height: 1; }
  .sum-num small { font-size: 10px; font-weight: 750; letter-spacing: .05em; text-transform: uppercase; opacity: 1; margin-top: -8px; }
  .sum-item h5 { margin: 1px 0 4px; font-size: 14px; font-weight: 750; color: var(--ink); letter-spacing: -.01em; }
  .sum-item p { margin: 0; font-size: 13px; color: var(--ink2); line-height: 1.55; }
  .sum-item .chips { display: flex; flex-wrap: wrap; gap: 5px; margin-top: 8px; }
  .vchip { font-size: 12px; padding: 3px 8px; border-radius: 6px; background: var(--bg2); border: 1px solid var(--line); color: var(--ink); font-weight: 550; }
  .vchip i { font-style: normal; color: var(--muted); margin-left: 4px; }
  .t-scie { --tc:#5b21b6; --tbg:#f5f3ff; --tb:#ddd6fe; }
  .t-esci { --tc:#3730a3; --tbg:#eef2ff; --tb:#c7d2fe; }
  .t-scopus { --tc:#9a3412; --tbg:#fff7ed; --tb:#fed7aa; }
  .t-sjr { --tc:#065f46; --tbg:#ecfdf5; --tb:#a7f3d0; }
  .t-jcr { --tc:#0f766e; --tbg:#f0fdfa; --tb:#99f6e4; }
  .t-ssci { --tc:#86198f; --tbg:#fae8ff; --tb:#f5d0fe; }

  .qcard { border: 1px solid var(--line); border-radius: 14px; padding: 15px; margin-bottom: 10px; }
  .qcard-h { display: flex; align-items: baseline; gap: 8px; margin-bottom: 10px; }
  .qcard-h b { font-size: 14px; font-weight: 750; color: var(--ink); }
  .qcard-h span { font-size: 12px; color: var(--muted); }
  .qcols { display: grid; grid-template-columns: repeat(5, 1fr); gap: 6px; }
  .qcol { border-radius: 10px; padding: 9px 6px; text-align: center; }
  .qcol .v { font-size: 22px; font-weight: 780; line-height: 1; letter-spacing: -.02em; }
  .qcol .l { font-size: 11px; font-weight: 750; margin-top: 4px; letter-spacing: .04em; }
  .qcol .e { font-size: 11px; margin-top: 2px; opacity: .95; min-height: 14px; font-weight: 600; }
  .qcol.Q1 { background:#d1fae5; color:#065f46; } .qcol.Q2 { background:#ecfccb; color:#3f6212; } .qcol.Q3 { background:#fef3c7; color:#92400e; } .qcol.Q4 { background:#ffe4e6; color:#9f1239; } .qcol.QN { background:#f1f5f9; color:#475569; }
  .qcard .bar { height: 10px; margin-top: 10px; }
  .breakdown { margin-top: 8px; font-size: 12.5px; color: var(--muted); }
  .breakdown b { color: var(--ink); font-weight: 650; }

  .split { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
  .panel { border: 1px solid var(--line); border-radius: 14px; padding: 15px; }
  .panel-h { font-size: 13px; font-weight: 750; margin-bottom: 10px; color: var(--ink); }
  .donut-wrap { display: flex; align-items: center; gap: 14px; }
  .donut-wrap svg { width: 92px; height: 92px; flex: none; }
  .dl { display: grid; gap: 5px; font-size: 12.5px; color: var(--ink2); }
  .dl span { display: flex; align-items: center; gap: 6px; }
  .dl b { margin-left: auto; padding-left: 8px; font-weight: 700; color: var(--ink); }
  .years svg { width: 100%; height: 115px; display: block; }
  .ylegend { display: flex; gap: 12px; font-size: 11.5px; color: var(--ink2); margin-top: 6px; flex-wrap: wrap; }

  .filters { display: flex; gap: 6px; flex-wrap: wrap; margin-bottom: 12px; }
  .fchip { font-size: 12px; font-weight: 600; padding: 5px 11px; border-radius: 99px; border: 1px solid var(--line2); color: var(--ink2); background: #fff; transition: all .15s; }
  .fchip:hover { border-color: #a5b4fc; }
  .fchip.on { background: #1e1b4b; border-color: #1e1b4b; color: #fff; }
  .fchip i { font-style: normal; opacity: .75; margin-left: 4px; font-weight: 500; }
  .search { width: 100%; height: 36px; border-radius: 10px; border: 1px solid var(--line2); padding: 0 12px; font: 13px var(--sl-font); color: var(--ink); margin-bottom: 10px; outline: none; background: var(--bg2); }
  .search:focus { border-color: #6366f1; background: #fff; box-shadow: 0 0 0 3px rgba(99,102,241,.14); }
  .plist { display: grid; gap: 8px; }
  .prow { border: 1px solid var(--line); border-radius: 12px; padding: 12px 14px; transition: border-color .15s, background .15s; }
  .prow:hover { border-color: #c7d2fe; background: #fcfcff; }
  .prow.excluded { opacity: .55; }
  .prow-top { display: flex; gap: 10px; align-items: flex-start; }
  .prow-t { flex: 1; min-width: 0; }
  .prow-t a { font-size: 13.5px; font-weight: 650; color: var(--ink); line-height: 1.38; display: block; }
  .prow-t a:hover { color: var(--accent); }
  .prow-v { font-size: 12px; color: var(--muted); margin-top: 3px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .prow-c { text-align: right; font-size: 12px; color: var(--muted); white-space: nowrap; }
  .prow-c b { display: block; font-size: 14px; color: var(--ink); font-weight: 700; }
  .prow .pills { margin-top: 8px; }
  .edit-btn { font-size: 12px; font-weight: 650; color: var(--accent); padding: 3px 8px; border-radius: 6px; margin-left: auto; }
  .edit-btn:hover { background: #eef2ff; }
  .editor { margin-top: 10px; padding: 12px; border-radius: 10px; background: var(--bg2); border: 1px solid var(--line); display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
  .editor label { font-size: 10.5px; font-weight: 700; letter-spacing: .05em; text-transform: uppercase; color: var(--muted); display: grid; gap: 4px; }
  .editor select { height: 30px; border-radius: 7px; border: 1px solid var(--line2); background: #fff; font: 12.5px var(--sl-font); color: var(--ink); padding: 0 6px; text-transform: none; letter-spacing: 0; }
  .editor .row2 { grid-column: 1 / -1; display: flex; align-items: center; gap: 10px; font-size: 12.5px; color: var(--ink2); }
  .editor .row2 label { display: flex; align-items: center; gap: 6px; text-transform: none; letter-spacing: 0; font-size: 12.5px; font-weight: 500; color: var(--ink2); }
  .empty { text-align: center; color: var(--muted); font-size: 13px; padding: 30px 0; }

  .src { display: grid; gap: 8px; }
  .src-item { display: flex; gap: 12px; align-items: flex-start; border: 1px solid var(--line); border-radius: 12px; padding: 13px; }
  .src-dot { width: 9px; height: 9px; border-radius: 50%; margin-top: 5px; flex: none; }
  .src-dot.ok { background: #10b981; box-shadow: 0 0 0 3px #d1fae5; } .src-dot.no { background: #f59e0b; box-shadow: 0 0 0 3px #fef3c7; } .src-dot.off { background: #cbd5e1; box-shadow: 0 0 0 3px #f1f5f9; }
  .src-item b { font-size: 13.5px; display: block; color: var(--ink); }
  .src-item p { margin: 3px 0 0; font-size: 12.5px; color: var(--muted); line-height: 1.5; }
  .prose { font-size: 13px; color: var(--ink2); line-height: 1.6; }
  .prose b { color: var(--ink); }
  .copytext { white-space: pre-wrap; font: 12.5px/1.6 ui-monospace, "SF Mono", Menlo, Consolas, monospace; color: var(--ink2); background: var(--bg2); border: 1px solid var(--line); border-radius: 12px; padding: 14px; }

  .toast { position: fixed; z-index: 2147483001; left: 50%; bottom: 24px; transform: translate(-50%, 20px); background: #1e1b4b; color: #fff; font: 600 12.5px var(--sl-font); padding: 10px 16px; border-radius: 10px; box-shadow: var(--shadow); opacity: 0; transition: all .25s ease; pointer-events: none; }
  .toast.show { opacity: 1; transform: translate(-50%, 0); }

  .fab {
    position: fixed; z-index: 2147482980; right: 18px; bottom: 18px; height: 42px; padding: 0 15px 0 9px; border-radius: 99px;
    background: #fff; border: 1px solid var(--line2); box-shadow: var(--shadow); display: none; align-items: center; gap: 8px; font-size: 12.5px; font-weight: 650; color: var(--ink);
  }
  .fab.show { display: inline-flex; }
  .fab .logo { width: 26px; height: 26px; border-radius: 99px; }

  @media (max-width: 640px) {
    .drawer { top: 0; right: 0; bottom: 0; left: 0; width: 100vw; border-radius: 0; }
    .d-head { padding: 14px 16px 0; }
    .d-body { padding: 16px 16px 24px; }
    .d-foot { padding: 10px 16px; flex-wrap: wrap; }
    .stat-grid { grid-template-columns: repeat(2, 1fr); }
    .qcol { padding: 7px 3px; }
    .qcol .l { font-size: 9.5px; }
    .split { grid-template-columns: 1fr; }
    .editor { grid-template-columns: 1fr 1fr; }
  }
  `;
})(typeof globalThis !== 'undefined' ? globalThis : this);
