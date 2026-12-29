# CIN & LLPIN Checker

Zero-build, offline-first static web app for validating and decoding Indian company **CIN** (21 characters) and **LLPIN** (`AAA-1234`) lists — built for CAs, lawyers, and business owners on desktop and mobile.

## Preview locally

Because the app uses native ES modules (`<script type="module">`), serve the folder over HTTP:

```bash
python -m http.server 8000
```

Then open `http://localhost:8000`. (Alternatively: `npx serve .`.)

## Run unit tests

```bash
node --test
```

No `npm install` or build step is required (Node 18+).

## Structure

- `index.html`, `styles.css`, `src/ui/app.js` — responsive UI (table on desktop, stacked cards on 360px phone, chunked 100-row pagination for 5,000-line batches, strict `textContent` rendering with zero `innerHTML`).
- `src/parser/` — pure, DOM-free parsing, normalization, lookalike detection, batch processing, and formula-injection-safe CSV export.
- `src/data/` — state/UT/sub-ROC codes and company type codes.
- `tests/parser.test.js` — unit tests via `node --test`.

## Assumptions & limitations

- **Format check only:** Neither CIN nor LLPIN has a check digit. A valid format does not confirm an active entity — verify live records on [mca.gov.in](https://www.mca.gov.in/).
- **NIC codes (CIN positions 2–6):** Validated for 5-digit format only; no NIC lookup table is bundled because NIC 2004 and NIC 2008 assign different meanings to some codes depending on incorporation year.
- **Minimum incorporation year (1850):** Assumed lower bound (not verified against an official MCA floor).
- **Source verification:** State, split-ROC, and company-type tables come from third-party references and non-MCA government abbreviation lists, not a downloadable official `mca.gov.in` schema or `data.gov.in` dump.
- **Other IDs:** Inputs matching FCRN, GSTIN, PAN, or DIN are identified only and never decoded.
