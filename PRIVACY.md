# Privacy Policy — ScholarRank for Google Scholar

**Last updated:** December 1, 2026

ScholarRank for Google Scholar ("ScholarRank") respects your privacy and does not collect, sell, rent, share, or transmit any personal information, browsing history, analytics, or telemetry.

## What Data ScholarRank Processes

1. **Local Page Processing (In-Browser Only)**
   When you visit a Google Scholar author profile (`scholar.google.*/citations*`), ScholarRank reads the visible publication metadata (titles, venue strings, publication years, and citation counts) locally inside your browser to match venues against its bundled SCImago/Scopus and Clarivate Web of Science/JCR reference tables.

2. **Public Scholarly Metadata APIs**
   For publications that cannot be matched locally from the bundled tables, ScholarRank sends only the publication title (and, if you optionally configure them in Settings, your Crossref/OpenAlex polite-pool contact email or API keys) directly from your browser to:
   - **Crossref API** (`api.crossref.org`)
   - **OpenAlex API** (`api.openalex.org`)
   - **Elsevier Scopus API** (`api.elsevier.com`) — *only if you manually enter your own Elsevier API key in Settings.*

3. **Local Browser Storage**
   Your display preferences (such as ranking view mode and badge toggles), optional API keys, metadata lookup cache, custom CSV imports, and manual per-paper classification overrides are stored exclusively on your device using `chrome.storage.local` / `browser.storage.local`. You can clear the cache or reset overrides at any time in Settings.

## Data Sharing & Tracking
- ScholarRank uses **no** third-party analytics, crash reporters, trackers, or advertising SDKs.
- ScholarRank operates **no** developer backend servers; no data is ever sent to the developer.

## Contact
For questions or privacy requests, please open an issue at:
https://github.com/NairUlIslam/scholarrank-google-scholar/issues
