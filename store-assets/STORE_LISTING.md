# Store Submission Guide — ScholarRank for Google Scholar

Ready-to-paste copy, privacy disclosures, and permission justifications for the **Chrome Web Store** and **Firefox Add-ons (AMO)**.

---

## 1. Listing Details

- **Name**: `ScholarRank for Google Scholar`
- **Short Name**: `ScholarRank`
- **Category**:
  - Chrome Web Store: `Productivity` (or `Education`)
  - Firefox AMO: `Search Tools` / `Productivity`
- **Short Description / Summary** (107 chars — within both stores' limits):
  > Show SCIE, ESCI, Scopus, CiteScore, SJR & JCR quartiles (Q1–Q4) directly on Google Scholar author profiles.

- **Full Description**:
  ```
  ScholarRank adds clear, non-intrusive journal indexing and quartile analytics directly onto any author’s Google Scholar profile page.

  KEY FEATURES
  • Works Out of the Box — Includes built-in SCImago Journal Rank (SJR 2024, 31,753 Scopus sources), Scopus CiteScore (26,651 sources), and Clarivate Web of Science / JCR (2025, 22,643 journals across SCIE, SSCI, AHCI, and ESCI). No manual setup required.
  • Switch Between Ranking Systems — Toggle live between Both, SCImago (Scopus / CiteScore / SJR), and WoS · JCR (SCIE / ESCI / Impact Factor / JCR Quartiles) directly from the sidebar card, report drawer, or toolbar popup.
  • Fast Local-First Loading — Known journals are matched locally in milliseconds; unresolved venues and conference proceedings are enriched in parallel via Crossref and OpenAlex.
  • Compact Sidebar Analytics Card — Shows live counts for SCIE, ESCI, Scopus (including pending proceedings), and WoS Core Collection journals with a Journal Impact Factor, plus clickable SJR and JCR quartile bars (Q1–Q4 & Unranked).
  • Per-Paper Badges & Hover Popovers — Crisp badges next to every publication with a rich detail popover showing ISSNs, publisher, JCR category ranks, CiteScore, SJR score, H-index, and direct links to DOI, SCImago, Clarivate MJL, and Scopus.
  • Full Report Drawer & Export — Open the slide-over report for complete Summary Counts, publication-type & citation charts, yearly output breakdown, search/filter, manual per-paper overrides, 1-click plain-text summary copy, and CSV export.
  • Custom CSV Imports — Import newer official SCImago SJR or Clarivate MJL/JCR CSV exports anytime from Settings, or restore the built-in tables in one click.

  PRIVACY
  ScholarRank collects zero analytics, telemetry, or personal user data. All settings, lookup caches, custom CSV imports, and manual overrides stay strictly in local browser storage.

  DISCLAIMER
  ScholarRank is an independent, unofficial companion extension and is not affiliated with Google, Clarivate, or Elsevier.
  ```

---

## 2. Chrome Web Store Permission Justifications

- **`storage`**: Stores user preferences (ranking view mode, badge toggles, optional API keys), local metadata lookup cache, and user-created per-paper classification overrides.
- **`unlimitedStorage`**: Allows users who choose to import large official SCImago SJR or Clarivate JCR/MJL CSV exports to store those datasets locally without hitting the default 10 MB quota.
- **Host permissions (`https://api.crossref.org/*`, `https://api.openalex.org/*`, `https://api.elsevier.com/*`)**: Used solely to resolve paper titles on the opened Google Scholar profile to their DOI, ISSNs, venue name, and publication type (and optional document-level Scopus verification if the user supplies their own Elsevier API key).
- **Content scripts (`https://scholar.google.*/citations*`)**: Reads publication titles, venues, years, and citation counts on Google Scholar author profile pages to render the local analytics sidebar card and per-paper indexing badges.
- **Remote code**: `No, I am not using remote code.` (All JavaScript and bundled JSON lookup tables are packaged directly inside the extension.)

---

## 3. Privacy Policy (for both Chrome Web Store & Firefox AMO)

> **ScholarRank for Google Scholar Privacy Policy**
>
> ScholarRank does not collect, store, transmit, sell, or share any personal information, browsing history, analytics, or telemetry.
>
> When you open a Google Scholar author profile page (`scholar.google.*/citations*`), ScholarRank reads the visible publication metadata (titles, venues, years, and citation counts) locally in your browser to match venues against its bundled SCImago/Scopus and Web of Science/JCR reference tables. For publications that cannot be matched locally, ScholarRank sends the publication title (and optionally your configured polite-pool email or API key) directly from your browser to public scholarly metadata APIs (`api.crossref.org`, `api.openalex.org`, and `api.elsevier.com` only if you enter your own Scopus API key).
>
> All preferences, custom CSV datasets you import, metadata lookup caches, and manual per-paper overrides are stored exclusively on your device using browser local storage (`chrome.storage.local` / `browser.storage.local`) and can be cleared at any time in Settings.

---

## 4. Packaged Upload Files

- **Chrome Web Store (MV3)**: `store-assets/scholarrank-chrome-mv3.zip`
- **Firefox Add-ons / AMO (MV2)**: `store-assets/scholarrank-firefox-mv2.zip`
- **Chrome Store Icon (128×128)**: `store-assets/chrome-store-icon-128x128.png` (96×96 emblem with 16px transparent margin)
- **Firefox / Large Icon (512×512)**: `store-assets/icon-512.png` (optional for AMO)
- **Promo Tile (Chrome)**: `store-assets/promo-440x280.png` (440×280, 24-bit RGB PNG)
- **Screenshots (1280×800, 24-bit RGB PNG)**: `store-assets/screenshots/01-hinton-overview-both.png` through `05-settings-and-datasets.png`
