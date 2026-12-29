# CIN / LLPIN Checker — Research & Implementation Plan

> [!IMPORTANT]
> **Project workspace:** `C:\Users\sarth\OneDrive\Desktop\cin-checker` (`git init` done, `ai-chats/` created, `brief.md` contains the full FileSure take-home brief, **no app code written yet**).
>
> **Deadline & Scope:** FileSure take-home brief ([brief.md](file:///C:/Users/sarth/OneDrive/Desktop/cin-checker/brief.md)) — ~3-hour build, due **Thursday, 31 December 2026 at 11:59 pm IST**.
> **Rubric:** AI steering (**35**), System architecture (**20**), Functionality (**20**), Presentation (**15**), Design (**10**).

## Goal Description

Build a fast, mobile-first, **static** batch CIN & LLPIN checker designed as if going live on **filesure.in** tomorrow for **CAs, lawyers, and business owners**. Users paste a **list of CINs and LLPINs (one per line)** — with zero instructions needed — and get clear per-line validation, decoded meaning, exact error explanations, summary counts, and a **CSV download**. Because **neither CIN nor LLPIN includes a check digit**, every valid result explicitly states that *valid format ≠ active, registered entity* on MCA.

---

## Brief Audit: What the Previous Plan Missed or Got Wrong

| # | Requirement in `brief.md` | Previous `plan.md` Status | Fix Applied Here |
| :- | :--- | :--- | :--- |
| 1 | **Batch input** — paste a *list*, one per line | **Wrong / Missed** — designed single-input checker | Switched core API & UI to `checkBatch(rawText)` + one-per-line textarea, summary bar, filters, and results table/cards |
| 2 | **CSV download** (user decision) | **Missing** | Added pure `src/parser/toCsv.js` with proper RFC 4180 quoting **and** Excel formula-injection neutralization |
| 3 | **Share links / print view** | **Wrong** — included Share & Print | **Removed** share links and print stylesheet per decision |
| 4 | **Exact FileSure sample CIN** `L17110MH1973PLC019786` (+ `AAA-1234`) | **Missing** | Included as primary sample example and test fixture |
| 5 | **Consistent per-row output columns** (Valid?, Company/LLP, Listed/Unlisted, State, Year, Company Type, exact error) | **Partial** — LLPIN lacked explicit N/A row fields | Standardized uniform result record shape; for **LLPIN rows**, Listed = `"Not applicable"`, State = `"Not encoded"`, Year = `"Not encoded"`, each with a one-line reason |
| 6 | **`filesure.in` production feel + first-time usability with no instructions** | **Missed** | Added visual direction (calm legal-fintech polish), instant "Load examples" action, zero-instruction UX |
| 7 | **Very long input handling** (large lists, blank lines, duplicates, DOM perf) | **Partial** — only covered 100 KB single string | Added explicit line/byte caps, blank-line handling, duplicate indicator, pagination/lazy rendering strategy, and very-long-line truncation |
| 8 | **Normalization rules updated** (Unicode dashes, missing LLPIN hyphen, invisible chars, `CIN:`/`LLPIN:` prefix) | **Pending / Open** | Locked every rule in **Locked Decisions** below |
| 9 | **Year bounds** (`< 1850` / `> currentYear`, lower bound labeled as assumption) | **Wrong** — used `1857` | Updated lower bound to **`1850`** and labeled it explicitly as **our assumption** |
| 10 | **Deliverables checklist:** public live link (no login), public GitHub repo, unedited `.md` chats in `ai-chats/`, 5–10 min unscripted camera-on video, submit via `careers.filesure.in/project/send` | **Mostly missing** | Added dedicated **Submission & Deliverables Checklist** (note: **no AI-written video script** and **no AI-rewritten chats**) |
| 11 | **Rubric & live follow-up round** (30-min live edit with AI tools) | **Missing** | Kept codebase intentionally small, flat, and easy to explain end-to-end |
| 12 | **Outdated `brief.md` warning** | **Stale** | Removed placeholder warning |
| 13 | **`data.gov.in` check requested** | **Not attempted** | Attempted & documented honestly in **Source Verification** below |
| 14 | **Additional third-party error (`NGA`)** | **Missing** | Added `NGA` (wrongly cited on `dev.to` instead of `NPL`) to §2 Disagreements |

---

## Locked Decisions

| # | Area | Decision |
| :- | :--- | :--- |
| 1 | **Batch input & CSV export** | Paste a **list, one per line**; support **CSV download**. **No share links.** **No print view.** |
| 2 | **Whitespace, case, invisible chars & label prefixes** | Auto-trim, uppercase, remove stray spaces (including `\u00A0`), strip invisible characters (`\u200B`, `\u200C`, `\u200D`, `\uFEFF`, `\u2060`), and strip a leading `CIN:` or `LLPIN:` prefix (case-insensitive, optional whitespace after `:`). **Always show a notice listing what was cleaned.** |
| 3 | **Unicode dashes** | Convert Unicode dashes (`–`, `—`, `−`, `‒`, `‑`) to a normal ASCII hyphen `-` and **show a notice**. |
| 4 | **LLPIN missing hyphen (e.g., `AAB1234`)** | Mark **invalid** and **suggest** the corrected form (`AAB-1234`). Do **not** auto-insert the hyphen. |
| 5 | **Lookalike characters (`O`↔`0`, `I`/`l`↔`1`)** | **Never** silently replace them. Flag exact character position(s) and suggest the fix. |
| 6 | **NIC 5-digit industry code** | Check format (`^\d{5}$`) and display as string (preserving leading zeros). **Do not bundle NIC tables.** Keep a short caveat that NIC 2004 vs NIC 2008 meanings differ by incorporation year. |
| 7 | **State / ROC codes** | Accept documented legacy, alternate, and split-ROC codes **with a note**. Unknown 2-letter codes are **invalid**, with a clear reason. |
| 8 | **Year of incorporation** | Reject anything **`> currentYear`** or **`< 1850`**. Explicitly label **`1850` as our assumption** (unverified MCA minimum; oldest cited digitized records ~1857). |
| 9 | **FCRN, GSTIN, PAN, DIN** | **Do not decode them.** Just say what the input looks like and that it isn't a CIN or LLPIN. |
| 10 | **Architecture** | **Option A — Zero-build ES modules** (plain HTML, CSS, JS ES modules, JSDoc `@ts-check`, `node --test`). **`file://` support is not required.** |

---

## `data.gov.in` Check Result

> [!WARNING]
> **Could not access `data.gov.in` directly.**
>
> - Attempting `Invoke-WebRequest -Uri "https://data.gov.in/" -Method Head` inside the sandbox failed with: `The remote name could not be resolved: 'data.gov.in'`.
> - Web search did **not** expose a published list of distinct CIN state codes or company type codes extracted from live `data.gov.in` MCA Company Master Data CSVs.
> - **Therefore, I cannot report which codes appear in `data.gov.in`, which don't, or whether any codes were missed.**
> - If you download one or more MCA Company Master Data CSVs from `data.gov.in` into a local folder (or explicitly approve network access + an API key for `api.data.gov.in`), I can run a quick read-only script to compare distinct state codes, company type codes, and min/max incorporation years against our tables.

---

## Source Reliability: Official vs. Third-Party

> [!CAUTION]
> **No official `mca.gov.in` downloadable master table, FAQ PDF, or schema specification was directly retrieved.** Every CIN/LLPIN segment rule, state code mapping, sub-ROC code, and company-type code below currently relies on **third-party sites** (or non-MCA government sources noted explicitly).

### Confirmed by an Official Government Source (Non-MCA Only)

| Source | Authority | What It *Actually* Confirms | Limitation (Not an MCA CIN Spec) |
| :--- | :--- | :--- | :--- |
| [mospi.gov.in](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQEmcSQZobE7cnviuwF6ePlTci7Sz0bs9AktLv07MvauF6-JjqcZKLGcny2vxu75heDFRiVe2kBxwkKrstq7I6ZJsJARw7PdvelHEQKAvueOKpMjqlGHr-XCfrqCejKJh2j0jSCSUw9uFvV_v0uL2JkHaYNDtyTkdKyZyS_-OfdNyCwiGsPrXX75nLtI6xzLtLT-n4S_MKyv27ObqZ6d_jQJZhstPgULnK3UsQt-nlfoVaCCxcHkNEkunDC-AXa3gSstSdUOZlE=) | MoSPI | NIC framework exists, is periodically revised (NIC 2004 → NIC 2008), and classifies economic activities | Does **not** specify CIN layout or MCA's NIC version per year |
| [nsws.gov.in](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQFg2RpPzpBUxjA35UE-_1q-3LExPJ03COjR8hLzHUotKFbdeDlWSwf5RoBlyOrtwhkuaDAnRRlqwikaOwefMQLDzpxuG8FSJrdnWhKvhInReMX0LseYtV1Aib6LUeQ55JG-cSkIkRr3xLB9Alcb5ta5tQt3nmzNHwQ23iTVdUdy1aXZ8LobCoUSsATtrvOxSkIIgmgs7EDpNVOLDmgY7ymQlxXvEnDWOQPmeUt4FpjKIM6CeSW6DUuP3X1z7i7SGtVHZOEPL7ELKvIfdoNzOY7NZO772VobpVSok6xtYRrPXStsSTJcRyTWtnM6iTZwaTwrKnnZ5bjhUw==) | National Single Window System (GoI) | Foreign LLPs register under the LLP Act, 2008 and receive an FLLPIN | Does **not** publish the exact FLLPIN regex or length |
| [da.gov.in](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQEnFNZARphIKuSqhgb4p8UoLbt15qIoeJ9B93Lfm-KeJac4a5A5rXlWBBrshNFtXXS4W6noj4hKNC07PSLajyc0EiCFqr1QuwDpqa5NnM3YH_pAqwaNBvWo7nJPGo7bavSdUkDuful1uTDoOIxSWvtP_TewYE78qIn458c=) | GoI abbreviation list | Standard 2-letter abbreviations for 17 states/UTs (`AR`, `AS`, `GA`, `GJ`, `HR`, `HP`, `JH`, `KA`, `KL`, `LD`, `MP`, `MN`, `NL`, `RJ`, `SK`, `TR`, etc.) | General table — **not** an MCA CIN code list |
| [ddvat.gov.in](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQHfOwPr9qDvju0fqqbaH5NHw3mY1qyL2NaBWuFZYYevsI2Ya93T0Wv-N3LJtlAkz9olN8f5OLvmlpWMW7d1T3ShygDnkWjJc9amYJiNpHJJphs89wXt0sjUVBXrBuuvp5TmziUukH_B6TnojCk=) | VAT/TIN tax portal | Tax/TIN state abbreviations (`ME`, `MI`, `BH`, `CT`, `DN`, `DD`, `AN`, `CH`, `DL`, `PY`, `UT`, etc.) | **VAT/TIN list, NOT MCA CIN** — explains `ME`/`ML`, `MI`/`MZ`, `BH`/`BR` confusion |
| [ewaybillgst.gov.in](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQHE-b6EJ7ogUKa2N7KDMPXpCT-aB9SS5CzMzX8DEfr-u9fsY6ldUKpxpXqWI1BHs7LRFcEufPfghQOqvjmcSvHT4V_KQKaDw0Q_-NZdLZgAAmZHrlYrYCKAlcmwbrj3alMtjuPsN_OGrEznmMhA) | GST E-Way Bill portal | Confirms `OR` (Orissa) → `OD` (Odisha) update | **GST portal, NOT MCA CIN** |

### Found Only on Third-Party Sites (Not Confirmed by Official MCA Docs)

- Exact 21-character CIN 6-segment layout & regex
- Exact LLPIN `AAA-NNNN` regex, prefix progression (`AAA`–`ACP`), and permanence claims
- Absence of any mathematical checksum / check digit in CIN or LLPIN
- MCA-specific state code distinctions (`ML`/`ME`, `MZ`/`MI`, `BR`/`BH`, `TG`/`TS`, `OD`/`OR`, `UT`/`UR`, `CT`/`CG`, `LA`/`LH`, `DN`/`DD`/`DH`)
- Split-ROC sub-codes (`DC`, `MR`, `ME`, `PN`, `TZ`, `UW`, `WR`)
- All 12 company type codes (`PTC`, `PLC`, `OPC`, `GOI`, `SGC`, `NPL`, `FTC`, `FLC`, `GAP`, `GAT`, `ULL`, `ULT`) plus invalid shorthand notes (`ULC`, `NGA`)
- FCRN examples (`F04662`, `F04781`) and conflicting FLLPIN format claims
- Oldest cited digitized incorporation year (~1857); our `< 1850` cutoff is explicitly an **assumption**

---

## 1. Research: CIN & LLPIN Formats, Codes & Sources

### 1.1 CIN Structure (21 Characters, 6 Segments)

Brief's example CIN: **`L17110MH1973PLC019786`** (also reference: `L01631KA2010PTC096843`)
Regex skeleton: `^([LU])(\d{5})([A-Z]{2})(\d{4})([A-Z]{3})(\d{6})$`

| # | Positions (1-based) | Length | Pattern | Meaning | Example | Source Tier | Sources |
| :- | :-: | :-: | :-: | :--- | :-: | :-: | :--- |
| 1 | `1` | 1 | `[LU]` | **Listing Status** — `L` = Listed; `U` = Unlisted | `L` | Third-Party Only | [cspratik.com](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQGMUhYSHo6f9PoSQMgaS2YCjc2ZuFQdxp3-Re_RsPItWWmQJflQYVldYKuLUzkdT9xbyMDXSwUyXm4uliGqt_CXQPkFX9uy8UXElmk-DEGhhiqb995xNdD-fwd1-iLbktP8cUiAzcJtTIJcB68-ZCGjZgmqraOGZQzHwmJi5g==), [wikipedia.org](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQGDlcJCQxCHLYIg_GFSN4WwPwJN_UFeCj5NghxtgzkV2UFm2IxEC9W9db5Sn3yI_hJBMA9ptg9wj-HK8h66VPFJzVC_LOeV1AvnXtv5A78xR3VrmVWlMFfTcoTu-FEkEq2PsllCjkyJ-EXhhnY1UOZLz_Mj) |
| 2 | `2–6` | 5 | `[0-9]{5}` | **Industry Code (NIC)** — format-checked & displayed only (no bundled lookup tables) | `17110` | Official (non-MCA) for NIC + Third-Party Only for CIN placement | [mospi.gov.in](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQEmcSQZobE7cnviuwF6ePlTci7Sz0bs9AktLv07MvauF6-JjqcZKLGcny2vxu75heDFRiVe2kBxwkKrstq7I6ZJsJARw7PdvelHEQKAvueOKpMjqlGHr-XCfrqCejKJh2j0jSCSUw9uFvV_v0uL2JkHaYNDtyTkdKyZyS_-OfdNyCwiGsPrXX75nLtI6xzLtLT-n4S_MKyv27ObqZ6d_jQJZhstPgULnK3UsQt-nlfoVaCCxcHkNEkunDC-AXa3gSstSdUOZlE=), [falconebiz.com](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQHKN05TMziCLHNMt4I6sdEZYDmvO0xyh-NTaYuxxAwWgAeVovwF1rDijY677OsIi5XTutv1F0abkXdCoeJpfyy65c-_Gy-1lFVeQGq9sol_mMSoHxzooRkwj89e3dHkesgVVSVikJd2LW7vSElHgV52q7pKKihii6xxMHasyd7tQcjtL5tr9_HcbcJXaaHhBBK) |
| 3 | `7–8` | 2 | `[A-Z]{2}` | **State / ROC Code** — State/UT or split-ROC sub-code | `MH` | Third-Party Only | [cspratik.com](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQGMUhYSHo6f9PoSQMgaS2YCjc2ZuFQdxp3-Re_RsPItWWmQJflQYVldYKuLUzkdT9xbyMDXSwUyXm4uliGqt_CXQPkFX9uy8UXElmk-DEGhhiqb995xNdD-fwd1-iLbktP8cUiAzcJtTIJcB68-ZCGjZgmqraOGZQzHwmJi5g==), [falconebiz.com](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQHMs2m-8acY0JguJjmFosCu8zThTDdKWEvya9j0EXu-sNBhkuXpOCPpD-vdnDlmklC5yZgkFBEG2Acb8z1MOIozJGtejby3albEcyTkjMFtDloaG4xzxz9bcMPQqNKfc4bQ8GRLA_UCx8Xk7LytaGVZfBLRGNL2uhBGblUYShwKJXeUXzMDq_W8PPeM5Ev) |
| 4 | `9–12` | 4 | `[0-9]{4}` | **Year of Incorporation** — valid range `1850` (assumption) to `currentYear` | `1973` | Third-Party Only | [ujjivansfb.bank.in](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQFz1GlhJdl4fvvMxmhAlMChLUr9Izuc7yfX_Duex_XWsO3L9K9UWra0SEjoh1s773yqLrwvlM_ctNtS5EjEUdYBvM2s0BG0q73V9l7Yh3QVPc1zTfTvwzp6dcdstfWdVtiNSMWhR-69APFE8iaKxZhQNGtk8PhG211WlFbAPelWm2N5OxeoJS3fNMUmI5ezSXLOggfk), [dataful.in](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQFz9H2iqVLo68FPpKW8SfcTOkkRy7a9rZehZlPnDWSuL0GTFva8CN3oPac9RWPJU9MLQTsmxNNnk4M7DRIPhdzHR_92swNacdceCre1UJCCFERklTHPJph) |
| 5 | `13–15` | 3 | `[A-Z]{3}` | **Company Type / Class & Ownership Code** (12 codes) | `PLC` | Third-Party Only | [cspratik.com](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQF_Qy1jHPc0cAlW7RzBSEH_QpJV5qbs8Ut5UXROjEs0lRwG_g6EQtU4ytjCcbqKRg50QLcet6C35xM-Y0edPfWS5DD9OcBKk9FyXZ6Pkw9CmXaDNURQAnO-9t267YJZ-hxXSLK1RT0BzOAovzG5AKvxmr0LAvL4sG7WOYJV), [taxguru.in](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQGrnldaDNiIyqOxTCzfx5ez-k3OSMNYSuH24ARiJcypZClMoSQDKQpB1iEd-0fBeeVGH9gpdet8y_D7LTXgYZmDnNBgt38IsSxam1DPdx8I1R5bj63J-JIlZcgG3zk-C7LnB8uJcaYm86hZ8NkOv1vu4u0oaf3L2FF0LE=) |
| 6 | `16–21` | 6 | `[0-9]{6}` | **ROC Registration Serial Number** — 6-digit sequential serial | `019786` | Third-Party Only | [cspratik.com](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQGMUhYSHo6f9PoSQMgaS2YCjc2ZuFQdxp3-Re_RsPItWWmQJflQYVldYKuLUzkdT9xbyMDXSwUyXm4uliGqt_CXQPkFX9uy8UXElmk-DEGhhiqb995xNdD-fwd1-iLbktP8cUiAzcJtTIJcB68-ZCGjZgmqraOGZQzHwmJi5g==), [fundraksha.com](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQHvguYiG_qRjrseCAj3dEOeQy1HMWHl_3LSgDFPFn-PCmEW9V4OHVfWc1hHyBjxJNxDmZazcF4ztqUw_4_Ha4D7cVENf6traeuRfbJIXR5MKAP8NVjeFz1zT68vWRKAhId4GFlN) |

**No checksum** *(Third-Party Only)*: [stripe.com](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQGLp5yJTEyN1Q4qKoTWiXMow6Kz_2wEv5tT8ebFT6TPkYEeTA7baLAszGrmNnMc9CyM7cheXW0qwqOBe8iqjTMXTWTj03sUF5KGLD87Gb51qIYtOS78lpUGExg70AzeAYPRJCcbf9QSgIZeSIbHQmThYFBBF70vFT9bKy7fABXcxNIroQElk1rq3ezh8-hRhU5R2U2Pi_qMQPF13k=), [geeksforgeeks.org](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQFPeIq_gB5LZkFMYGRarfoFg-I175AxQWcNad0pOyAQ4Wp-0_s_SSBRbRN9WfrTlIcHywQb0TxKm5LJzAg74pO9FTxgDv0qmudTLIu558zvJFWCuc5OvowvNofrfN8UHu4L1aUV61mNCBqyJpbhJJ4A9vIEVj_tBp9KTnfN3HpmoyWDlILQskHHYocwqA6MMhcltm0dTGOEHJ4f4m9hNg==).

### 1.2 LLPIN Structure (7 Alphanumeric Characters; 8 Typed Characters With Hyphen)

Brief's example LLPIN: **`AAA-1234`** — regex skeleton: `^([A-Z]{3})-([0-9]{4})$`

| # | Positions (1-based) | Length | Pattern | Meaning | Example | Source Tier | Sources |
| :- | :-: | :-: | :-: | :--- | :-: | :-: | :--- |
| 1 | `1–3` | 3 | `[A-Z]{3}` | Sequential alphabetic prefix/series (`AAA`–`ACP` in recent years). Does **not** encode state, year, or industry. | `AAA` | Third-Party Only | [indiafilings.com](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQHqMTJD-HsueyRx91RsYPdx0cJ409vxJAfGC3nGKU91vAnXRLKGvePlpXmWyHaYdicpV1az3A3XdMC7XGMqTRsul2mIh6V-54dhUbwLJi9ihPRSzeGZL7Wkk6ChW_B2c5arIwSm5JC7edPj5psJ9Ku4POD_mBg5-A==), [restthecase.com](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQGMTfhLY8c8cPEyp2e_fOoJ8Lo6z2QbI5hcJpUqYktE4dwbgahTr9f_UCEPQk6g6BAXgmckfUmd5wJrvxZDBFTBa4G_alW5RChNa6F73CHTmOHShtuji5xkToXraWezODxJ-EbK8y5FG_s2FZcWk4SJVDF9cz-69wMFZyKkJbremmT6M4yJnJgslInha8_-B6x67Y7Ylp4dBQ==) |
| 2 | `4` | 1 | `-` | Required ASCII hyphen separator (Unicode dashes converted w/ notice; missing hyphen = **invalid** w/ suggested fix) | `-` | Third-Party Only | [fundraksha.com](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQGXoqhbP8wtwQOpwLXOPk7vak-w14UOJQgWebavBHpu92z76Q2GYBXvX2DaLVGadqNe_OQOx0eBq4tJRkrZfhHWdi9YBLB66eeemFEQTi6ODdW9_UIkSPE0m3AZPsHz01o7oMu3pLY=), [kanakkupillai.com](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQHQ_pZglRTeRcmU9tqUVyABKBS1ljuQJDjJegwMc_vcmgIJOtAIOG4ZdaTxaKhzf0Nsf0w9y3a3hmtDZ5Cj5Dhq6bYKwcynOxZTtEb-H2kqNjfmYLXqi0RdU4MXLe6_zQyxGAxCLsnDKimyzVs5M-a5X6Gsdht5JoZhBKd) |
| 3 | `5–8` | 4 | `[0-9]{4}` | 4-digit serial number within prefix batch | `1234` | Third-Party Only | [kanakkupillai.com](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQHRsXv-QZr0TaBd16vrSKhBecExsg-98_der5ZwkrU9FklVpWcvWpv1jfilA5qIV-cgDQK3-E_nXCtuCIxPAz3r4lnPHjCMAzGdMZ_7cEHXqV2xknGmlFniZFTTVHap43nUzM-idnty7K51s59G3ET1sgOwGqUCEMrjLCUHg==), [ujjivansfb.bank.in](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQHJuTIYNrswEbSRPn3EGndX1DMLH4AmHpgB82DabawxXSu11AaAzyZ_Dw6pvHAeubca5JiY9-W5vySbnq7iqBuFOOjrfdig_pLzR4RVBjC5BrE76adr3wsY9Sq78jSLjXKksQjKmKAml22Reze6Cq40QOG6jlPIik7ADompFpnlKR25Sm7fzEyLSL-hvYw=) |

**Other identifiers (detected only — NOT decoded per Decision #9):** `FCRN` (`^F\d{5,6}$` third-party example `F04662`), `GSTIN` (`^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$`), `PAN` (`^[A-Z]{5}\d{4}[A-Z]$`), `DIN` (`^\d{8}$`). `FLLPIN` format remains unverified/conflicting (not claimed).

### 1.3 State / UT & Sub-ROC Code Table (CIN Characters 7–8)

*(All 28 States + 8 UTs. Accepted legacy/alternate/sub-ROC codes show an explanatory note; unknown codes are marked **invalid** with a clear reason. No entry was pulled directly from `mca.gov.in`.)*

| State / Union Territory | Primary | Accepted Legacy / Alt / Sub-ROC | Source Tier (for MCA CIN) | Sources |
| :--- | :-: | :-: | :-: | :--- |
| Andaman & Nicobar Islands | `AN` | — | Official (non-MCA, VAT) | [ddvat.gov.in](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQHfOwPr9qDvju0fqqbaH5NHw3mY1qyL2NaBWuFZYYevsI2Ya93T0Wv-N3LJtlAkz9olN8f5OLvmlpWMW7d1T3ShygDnkWjJc9amYJiNpHJJphs89wXt0sjUVBXrBuuvp5TmziUukH_B6TnojCk=) |
| Andhra Pradesh | `AP` | — | Official (non-MCA, VAT) + 3rd-party | [ddvat.gov.in](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQHfOwPr9qDvju0fqqbaH5NHw3mY1qyL2NaBWuFZYYevsI2Ya93T0Wv-N3LJtlAkz9olN8f5OLvmlpWMW7d1T3ShygDnkWjJc9amYJiNpHJJphs89wXt0sjUVBXrBuuvp5TmziUukH_B6TnojCk=), [unicommerce.com](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQEraI0UgTK-YHzaQy2cclM4pKqBNkOdZDboE9KcYQaFkCdygB6Q_emyzdkC0Jzg6hvfE01s0fjs-lyx4FY30L4i-2_j1DxxnVg4R-oIT5oyYFddndYsh9asDJEdUldQWqp3k-dF5TbUUrwmhsvJPQ7tsQ==) |
| Arunachal Pradesh | `AR` | — | Official (non-MCA) | [da.gov.in](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQEnFNZARphIKuSqhgb4p8UoLbt15qIoeJ9B93Lfm-KeJac4a5A5rXlWBBrshNFtXXS4W6noj4hKNC07PSLajyc0EiCFqr1QuwDpqa5NnM3YH_pAqwaNBvWo7nJPGo7bavSdUkDuful1uTDoOIxSWvtP_TewYE78qIn458c=) |
| Assam | `AS` | — | Official (non-MCA) | [da.gov.in](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQEnFNZARphIKuSqhgb4p8UoLbt15qIoeJ9B93Lfm-KeJac4a5A5rXlWBBrshNFtXXS4W6noj4hKNC07PSLajyc0EiCFqr1QuwDpqa5NnM3YH_pAqwaNBvWo7nJPGo7bavSdUkDuful1uTDoOIxSWvtP_TewYE78qIn458c=) |
| Bihar ⚠️ | `BR` | `BH` | 3rd-party (`BR`) / Official non-MCA VAT (`BH`) | [bullseyelocations.com](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQHE-68L0y9Q0Ppoy4Gwkn3vJ9U-slRj6L7Dz45pPSUn95mKPMIQQWr-PIFfnyEdk3yZebSlhps8tJEtL_gN047jG2eeN-wEjPlalUv2nLvW573k-wgnQ4WtgmQcbyXayalnl31TaV4Vlg7TCgrTDxXupSvj), [ddvat.gov.in](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQHfOwPr9qDvju0fqqbaH5NHw3mY1qyL2NaBWuFZYYevsI2Ya93T0Wv-N3LJtlAkz9olN8f5OLvmlpWMW7d1T3ShygDnkWjJc9amYJiNpHJJphs89wXt0sjUVBXrBuuvp5TmziUukH_B6TnojCk=) |
| Chandigarh | `CH` | — | Official (non-MCA, VAT) | [ddvat.gov.in](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQHfOwPr9qDvju0fqqbaH5NHw3mY1qyL2NaBWuFZYYevsI2Ya93T0Wv-N3LJtlAkz9olN8f5OLvmlpWMW7d1T3ShygDnkWjJc9amYJiNpHJJphs89wXt0sjUVBXrBuuvp5TmziUukH_B6TnojCk=) |
| Chhattisgarh ⚠️ | `CT` | `CG` | Official non-MCA VAT (`CT`) + 3rd-party (`CT`/`CG`) | [ddvat.gov.in](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQGZQMFVFNEf0RzQ5DUpgvuijxrbq-1QISbfBXhnyflPIs0H7gshMBoXp8ip-Do-zL-_aNlGopCDu4GPxTa1kXBp4ALWT8O2505IYIVevRFJsU9aEYxVMBFujMiAsuxuipMhOPKamtNL-2b0eA==), [cspratik.com](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQExQbWwa9Xt76v1a7jIlTqgWMPdX84uO3Jd88QUQOaAOwiJKOXoceBng_ng7ke2EuZ1ZLZU3F7cTTpIsQv4jpMx3EzBVKd5TuC3aw03jOBfDPOya84yn03rtjd14oR_t4UPrViyRkMcogPLG3-BkdEBaCACwhDB3qurRzD9) |
| DNH & Daman & Diu ⚠️ | `DN` | `DD`, `DH` | Official non-MCA VAT (`DN`/`DD`) + 3rd-party (`DH`) | [zaubacorp.com](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQGt9ocroCu3GuLd6IiVfVxrc2YI4rrKjqzLifbZHnecu2_ilWT-ksVMfO6TJdjxmJmYCziwlH7H0TJESgyBYNs6oFP2n21yps3TycuvrTAMmgGwTKaDHND8oPUUrOQPdB1eRtoYKSV5QYv4Fo-498Gi30T4WyUOx2jTK8m8V6YbzcyuaiqqDCvGMRwxRo_1Rp4UXEu8NBIFyynr7d24D9zje70g3JadFW8bagteeuVnAzrYt4=), [falconebiz.com](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQHMs2m-8acY0JguJjmFosCu8zThTDdKWEvya9j0EXu-sNBhkuXpOCPpD-vdnDlmklC5yZgkFBEG2Acb8z1MOIozJGtejby3albEcyTkjMFtDloaG4xzxz9bcMPQqNKfc4bQ8GRLA_UCx8Xk7LytaGVZfBLRGNL2uhBGblUYShwKJXeUXzMDq_W8PPeM5Ev) |
| Delhi ⚠️ | `DL` | `DC` (ROC Delhi-II) | Official non-MCA (`DL`) + 3rd-party (`DC`) | [falconebiz.com](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQHMs2m-8acY0JguJjmFosCu8zThTDdKWEvya9j0EXu-sNBhkuXpOCPpD-vdnDlmklC5yZgkFBEG2Acb8z1MOIozJGtejby3albEcyTkjMFtDloaG4xzxz9bcMPQqNKfc4bQ8GRLA_UCx8Xk7LytaGVZfBLRGNL2uhBGblUYShwKJXeUXzMDq_W8PPeM5Ev), [salarybox.in](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQHqtdTm3qtVdJXoX3CCEfgnajlQufERK89W7ekaRRxcJ7m970hE7TUzfTlaSCSJdqv6NJxOmjrtZi7FYbsQxlx2-z16BboJfqJSxdvO4yw6FPGAjdTDl4kw6j1PgOND9CZ298y2MFuJwYpOhDA-xnVoDzqspRTp3A57OJ5PjA==) |
| Goa | `GA` | — | Official (non-MCA) | [da.gov.in](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQEnFNZARphIKuSqhgb4p8UoLbt15qIoeJ9B93Lfm-KeJac4a5A5rXlWBBrshNFtXXS4W6noj4hKNC07PSLajyc0EiCFqr1QuwDpqa5NnM3YH_pAqwaNBvWo7nJPGo7bavSdUkDuful1uTDoOIxSWvtP_TewYE78qIn458c=) |
| Gujarat | `GJ` | — | Official (non-MCA) | [da.gov.in](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQEnFNZARphIKuSqhgb4p8UoLbt15qIoeJ9B93Lfm-KeJac4a5A5rXlWBBrshNFtXXS4W6noj4hKNC07PSLajyc0EiCFqr1QuwDpqa5NnM3YH_pAqwaNBvWo7nJPGo7bavSdUkDuful1uTDoOIxSWvtP_TewYE78qIn458c=) |
| Haryana | `HR` | — | Official (non-MCA) | [da.gov.in](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQEnFNZARphIKuSqhgb4p8UoLbt15qIoeJ9B93Lfm-KeJac4a5A5rXlWBBrshNFtXXS4W6noj4hKNC07PSLajyc0EiCFqr1QuwDpqa5NnM3YH_pAqwaNBvWo7nJPGo7bavSdUkDuful1uTDoOIxSWvtP_TewYE78qIn458c=) |
| Himachal Pradesh | `HP` | — | Official (non-MCA) | [da.gov.in](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQEnFNZARphIKuSqhgb4p8UoLbt15qIoeJ9B93Lfm-KeJac4a5A5rXlWBBrshNFtXXS4W6noj4hKNC07PSLajyc0EiCFqr1QuwDpqa5NnM3YH_pAqwaNBvWo7nJPGo7bavSdUkDuful1uTDoOIxSWvtP_TewYE78qIn458c=) |
| Jammu & Kashmir | `JK` | — | Third-Party Only | [payglocal.in](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQFSOsbEFZGIkngnN6KyYf8NeAxHUSbh3gbgt9zwiVYM6h-DCkTvd7lb3O0pwEZnREsihMW2lvQQ_-e42_SQeTh5_OYyF1zaJRQzQnkDp4Yoqp4_R6EiA_LPWn-jCW2QewA80rzuA==) |
| Jharkhand | `JH` | — | Official (non-MCA) | [da.gov.in](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQEnFNZARphIKuSqhgb4p8UoLbt15qIoeJ9B93Lfm-KeJac4a5A5rXlWBBrshNFtXXS4W6noj4hKNC07PSLajyc0EiCFqr1QuwDpqa5NnM3YH_pAqwaNBvWo7nJPGo7bavSdUkDuful1uTDoOIxSWvtP_TewYE78qIn458c=) |
| Karnataka | `KA` | — | Official (non-MCA) | [da.gov.in](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQEnFNZARphIKuSqhgb4p8UoLbt15qIoeJ9B93Lfm-KeJac4a5A5rXlWBBrshNFtXXS4W6noj4hKNC07PSLajyc0EiCFqr1QuwDpqa5NnM3YH_pAqwaNBvWo7nJPGo7bavSdUkDuful1uTDoOIxSWvtP_TewYE78qIn458c=) |
| Kerala | `KL` | — | Official (non-MCA) | [da.gov.in](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQEnFNZARphIKuSqhgb4p8UoLbt15qIoeJ9B93Lfm-KeJac4a5A5rXlWBBrshNFtXXS4W6noj4hKNC07PSLajyc0EiCFqr1QuwDpqa5NnM3YH_pAqwaNBvWo7nJPGo7bavSdUkDuful1uTDoOIxSWvtP_TewYE78qIn458c=) |
| Ladakh ⚠️ | `LA` | `LH` | Third-Party Only | [companysregistration.com](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQHi-X1QcBKDwkpNOdBG4pXQ_MjmksAZjqktHVmQEDf8Tq4zhaM6rmHCZ-_iNJLapXPcWZxzqj4qTMwAc-xRVp38RiB7lKMO182cDIkmHJXDwK8QKeqzu41ECIWUClKSb6QSP9XzVszeULO0lJft3Ji4uyoSTU7pF_cZmFbGNgxbcv2RWFb0nUZFEJnVTb-cFzfao37BfTbLvF1hT0MWHt6-A08=), [github.com](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQFKKbzsED6TU0vYHEkgErEOGXQmypTbkvXa5rNC1deptD8XXO2X6v5S2rxJs3sg9r4NDUJ9hLQDk2hW6wGnf_EE19TBJtylxctiAByF3UgNIcbQXfBf0ZC2whU-XwAIWqTYAE_RGWZXwIMfqTVUlwpN1TZwuGGo6pn50Oh0ZPru_UpwfGiKJblnipGNQbLP2h9RlfO) |
| Lakshadweep | `LD` | — | Official (non-MCA) | [da.gov.in](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQEnFNZARphIKuSqhgb4p8UoLbt15qIoeJ9B93Lfm-KeJac4a5A5rXlWBBrshNFtXXS4W6noj4hKNC07PSLajyc0EiCFqr1QuwDpqa5NnM3YH_pAqwaNBvWo7nJPGo7bavSdUkDuful1uTDoOIxSWvtP_TewYE78qIn458c=) |
| Madhya Pradesh | `MP` | — | Official (non-MCA) | [da.gov.in](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQEnFNZARphIKuSqhgb4p8UoLbt15qIoeJ9B93Lfm-KeJac4a5A5rXlWBBrshNFtXXS4W6noj4hKNC07PSLajyc0EiCFqr1QuwDpqa5NnM3YH_pAqwaNBvWo7nJPGo7bavSdUkDuful1uTDoOIxSWvtP_TewYE78qIn458c=) |
| Maharashtra ⚠️ | `MH` | `PN` (Pune), `MR` (Mumbai-II), `ME` (Nagpur sub-ROC — collides w/ Meghalaya VAT!) | Third-Party Only (`PN`/`MR`/`ME`) | [falconebiz.com](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQHMs2m-8acY0JguJjmFosCu8zThTDdKWEvya9j0EXu-sNBhkuXpOCPpD-vdnDlmklC5yZgkFBEG2Acb8z1MOIozJGtejby3albEcyTkjMFtDloaG4xzxz9bcMPQqNKfc4bQ8GRLA_UCx8Xk7LytaGVZfBLRGNL2uhBGblUYShwKJXeUXzMDq_W8PPeM5Ev), [salarybox.in](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQHqtdTm3qtVdJXoX3CCEfgnajlQufERK89W7ekaRRxcJ7m970hE7TUzfTlaSCSJdqv6NJxOmjrtZi7FYbsQxlx2-z16BboJfqJSxdvO4yw6FPGAjdTDl4kw6j1PgOND9CZ298y2MFuJwYpOhDA-xnVoDzqspRTp3A57OJ5PjA==), [apify.com](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQHiGRkZMEQFZIpGnqJEazVy7GA84h_BzrqhIOx13pkXJ41lJGeuGstNnPAABuTgp7NsJ7RRwT72yHYJ1bbchUhwWaLCCVLWEQTJ-SGOjSPJi4RVaD5a8Qazw7HJ5pYvSA4PQ7BEfZHKuWWHz0-0IcCq_-s) |
| Manipur | `MN` | — | Official (non-MCA) | [da.gov.in](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQEnFNZARphIKuSqhgb4p8UoLbt15qIoeJ9B93Lfm-KeJac4a5A5rXlWBBrshNFtXXS4W6noj4hKNC07PSLajyc0EiCFqr1QuwDpqa5NnM3YH_pAqwaNBvWo7nJPGo7bavSdUkDuful1uTDoOIxSWvtP_TewYE78qIn458c=) |
| Meghalaya ⚠️ | `ML` | `ME` (VAT/TIN note) | 3rd-party (`ML`) / Official non-MCA VAT (`ME`) | [falconebiz.com](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQFkPb9RHFj_WDZ4y7YCgBpAIOnkuWSLI14ICZuBriIqfOxlK17ZrUrypTnwGkIk5ZzL4XKW8VLQnuV0t35fm-j5683YMZMGQxr4BqxD_asJQRlc90X3-ZZ1k_ML7QXKnmFtZ4kmFi2K4ev_eXHr_0kMAgw2fD2C9Sl4n-afo2jKGY-pETHlJOJxb2Jw3GFc), [ddvat.gov.in](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQFn7GVIqJ9tYd8QJV14Ie5cd7R7Fny-V65zuF6zQEnZIcAZqICe25qJFx7fUwjsktZY7Eo3oITQH81XNKDcYg3hIDr8Y4adAbDk17wFR-1gn56TtdYWSFoXGxyAZj33mSeE3eEjqutLCuFMDQ==) |
| Mizoram ⚠️ | `MZ` | `MI` (VAT/TIN note) | 3rd-party (`MZ`) / Official non-MCA VAT (`MI`) | [falconebiz.com](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQFkPb9RHFj_WDZ4y7YCgBpAIOnkuWSLI14ICZuBriIqfOxlK17ZrUrypTnwGkIk5ZzL4XKW8VLQnuV0t35fm-j5683YMZMGQxr4BqxD_asJQRlc90X3-ZZ1k_ML7QXKnmFtZ4kmFi2K4ev_eXHr_0kMAgw2fD2C9Sl4n-afo2jKGY-pETHlJOJxb2Jw3GFc), [ddvat.gov.in](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQFn7GVIqJ9tYd8QJV14Ie5cd7R7Fny-V65zuF6zQEnZIcAZqICe25qJFx7fUwjsktZY7Eo3oITQH81XNKDcYg3hIDr8Y4adAbDk17wFR-1gn56TtdYWSFoXGxyAZj33mSeE3eEjqutLCuFMDQ==) |
| Nagaland | `NL` | — | Official (non-MCA) | [da.gov.in](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQEnFNZARphIKuSqhgb4p8UoLbt15qIoeJ9B93Lfm-KeJac4a5A5rXlWBBrshNFtXXS4W6noj4hKNC07PSLajyc0EiCFqr1QuwDpqa5NnM3YH_pAqwaNBvWo7nJPGo7bavSdUkDuful1uTDoOIxSWvtP_TewYE78qIn458c=) |
| Odisha ⚠️ | `OD` | `OR` (legacy) | Official non-MCA GST (`OR`→`OD`) + 3rd-party | [companysregistration.com](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQEMaDC_HZucyTiyP-C0AIbPH-hEW_HBBGxb7ww4eJUBDYJukI20pjXEF_WuvGVgG-bpUEm8Sky340rILp-GByN6DtHHso3p0qkYrkf7fnEV9fWsgTOYj5RXOgEaas5-2y_wS0JgS_JTrsw0Ae3Y2TT0-9PgGwZSHPjS23KO62gyfBiacWHemaPMTEZcmCCQ9ZUTiqSKkFT38COd6dqyODIDPA==), [ewaybillgst.gov.in](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQHE-b6EJ7ogUKa2N7KDMPXpCT-aB9SS5CzMzX8DEfr-u9fsY6ldUKpxpXqWI1BHs7LRFcEufPfghQOqvjmcSvHT4V_KQKaDw0Q_-NZdLZgAAmZHrlYrYCKAlcmwbrj3alMtjuPsN_OGrEznmMhA) |
| Puducherry | `PY` | — | Third-Party Only | [cspratik.com](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQGAAv9s0WyXC5aViSZawbINzXYzV-MJnj93qWwTilZDfppefhzMg0TqWUJAvds8c3nxGisaedalgvu8TbRjND2xcdFgGLzILkP4njc8aEIhYatrBD69Jf9ZZdJWy-8RUNuCYYjVhZlMkeltOnbObwV42rsyK7upzytmgsIA) |
| Punjab ⚠️ | `PB` | `PN` (collides w/ Pune) | Third-Party Only | [falconebiz.com](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQHMs2m-8acY0JguJjmFosCu8zThTDdKWEvya9j0EXu-sNBhkuXpOCPpD-vdnDlmklC5yZgkFBEG2Acb8z1MOIozJGtejby3albEcyTkjMFtDloaG4xzxz9bcMPQqNKfc4bQ8GRLA_UCx8Xk7LytaGVZfBLRGNL2uhBGblUYShwKJXeUXzMDq_W8PPeM5Ev), [apify.com](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQHiGRkZMEQFZIpGnqJEazVy7GA84h_BzrqhIOx13pkXJ41lJGeuGstNnPAABuTgp7NsJ7RRwT72yHYJ1bbchUhwWaLCCVLWEQTJ-SGOjSPJi4RVaD5a8Qazw7HJ5pYvSA4PQ7BEfZHKuWWHz0-0IcCq_-s) |
| Rajasthan | `RJ` | — | Official (non-MCA) | [da.gov.in](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQEnFNZARphIKuSqhgb4p8UoLbt15qIoeJ9B93Lfm-KeJac4a5A5rXlWBBrshNFtXXS4W6noj4hKNC07PSLajyc0EiCFqr1QuwDpqa5NnM3YH_pAqwaNBvWo7nJPGo7bavSdUkDuful1uTDoOIxSWvtP_TewYE78qIn458c=) |
| Sikkim | `SK` | — | Official (non-MCA) | [da.gov.in](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQEnFNZARphIKuSqhgb4p8UoLbt15qIoeJ9B93Lfm-KeJac4a5A5rXlWBBrshNFtXXS4W6noj4hKNC07PSLajyc0EiCFqr1QuwDpqa5NnM3YH_pAqwaNBvWo7nJPGo7bavSdUkDuful1uTDoOIxSWvtP_TewYE78qIn458c=) |
| Tamil Nadu | `TN` | `TZ` (ROC Coimbatore) | Third-Party Only (`TZ`) | [falconebiz.com](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQHMs2m-8acY0JguJjmFosCu8zThTDdKWEvya9j0EXu-sNBhkuXpOCPpD-vdnDlmklC5yZgkFBEG2Acb8z1MOIozJGtejby3albEcyTkjMFtDloaG4xzxz9bcMPQqNKfc4bQ8GRLA_UCx8Xk7LytaGVZfBLRGNL2uhBGblUYShwKJXeUXzMDq_W8PPeM5Ev), [apify.com](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQHiGRkZMEQFZIpGnqJEazVy7GA84h_BzrqhIOx13pkXJ41lJGeuGstNnPAABuTgp7NsJ7RRwT72yHYJ1bbchUhwWaLCCVLWEQTJ-SGOjSPJi4RVaD5a8Qazw7HJ5pYvSA4PQ7BEfZHKuWWHz0-0IcCq_-s) |
| Telangana ⚠️ | `TG` / `TS` | `AP` (pre-2014) | Third-Party Only | [companysregistration.com](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQEMaDC_HZucyTiyP-C0AIbPH-hEW_HBBGxb7ww4eJUBDYJukI20pjXEF_WuvGVgG-bpUEm8Sky340rILp-GByN6DtHHso3p0qkYrkf7fnEV9fWsgTOYj5RXOgEaas5-2y_wS0JgS_JTrsw0Ae3Y2TT0-9PgGwZSHPjS23KO62gyfBiacWHemaPMTEZcmCCQ9ZUTiqSKkFT38COd6dqyODIDPA==), [makeitlegit.in](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQHpZF8yUUA4yN8_bs50QPdO_4p9veWyH89uOQbJUJdjR1JzJHBsdqLLRAn1erlC5HSTQ9BiYklRvNBK5CGk3TkbAmqe1UBeS37Gf1UZKpzuQmD1iLSPUORrhYbQoqHHReIxB2k_5Mq3XIkW1lROQanzb11Aw19-IQtxzgxsSkQUC7wxRnwykjX2d0kf2oU=) |
| Tripura | `TR` | — | Official (non-MCA) | [da.gov.in](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQEnFNZARphIKuSqhgb4p8UoLbt15qIoeJ9B93Lfm-KeJac4a5A5rXlWBBrshNFtXXS4W6noj4hKNC07PSLajyc0EiCFqr1QuwDpqa5NnM3YH_pAqwaNBvWo7nJPGo7bavSdUkDuful1uTDoOIxSWvtP_TewYE78qIn458c=) |
| Uttar Pradesh | `UP` | `UW` (ROC UP-II / Noida) | Third-Party Only (`UW`) | [falconebiz.com](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQHMs2m-8acY0JguJjmFosCu8zThTDdKWEvya9j0EXu-sNBhkuXpOCPpD-vdnDlmklC5yZgkFBEG2Acb8z1MOIozJGtejby3albEcyTkjMFtDloaG4xzxz9bcMPQqNKfc4bQ8GRLA_UCx8Xk7LytaGVZfBLRGNL2uhBGblUYShwKJXeUXzMDq_W8PPeM5Ev), [salarybox.in](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQHqtdTm3qtVdJXoX3CCEfgnajlQufERK89W7ekaRRxcJ7m970hE7TUzfTlaSCSJdqv6NJxOmjrtZi7FYbsQxlx2-z16BboJfqJSxdvO4yw6FPGAjdTDl4kw6j1PgOND9CZ298y2MFuJwYpOhDA-xnVoDzqspRTp3A57OJ5PjA==) |
| Uttarakhand ⚠️ | `UT` | `UR` (legacy) | Third-Party Only | [companysregistration.com](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQEMaDC_HZucyTiyP-C0AIbPH-hEW_HBBGxb7ww4eJUBDYJukI20pjXEF_WuvGVgG-bpUEm8Sky340rILp-GByN6DtHHso3p0qkYrkf7fnEV9fWsgTOYj5RXOgEaas5-2y_wS0JgS_JTrsw0Ae3Y2TT0-9PgGwZSHPjS23KO62gyfBiacWHemaPMTEZcmCCQ9ZUTiqSKkFT38COd6dqyODIDPA==), [falconebiz.com](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQFU847efSmFR6FAlubmZtAhfviaWHU7W6DuSgVtVmlAj_hKSQIm_cCoOP042IoijkIG8Tj2eZAG-Tz3GeB9FgigzK25RHLW4Mf3uzNzGcLjNI7B1fDYgUqz6Cdd1T6TvZ4q_mTyqIzSu-isLG6Maj5OIhWCUyIh-gWIDcowort7G5NDRkm5uXafcGJJrom3) |
| West Bengal | `WB` | `WR` (ROC Kolkata-II) | Third-Party Only (`WR`) | [falconebiz.com](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQHMs2m-8acY0JguJjmFosCu8zThTDdKWEvya9j0EXu-sNBhkuXpOCPpD-vdnDlmklC5yZgkFBEG2Acb8z1MOIozJGtejby3albEcyTkjMFtDloaG4xzxz9bcMPQqNKfc4bQ8GRLA_UCx8Xk7LytaGVZfBLRGNL2uhBGblUYShwKJXeUXzMDq_W8PPeM5Ev), [salarybox.in](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQHqtdTm3qtVdJXoX3CCEfgnajlQufERK89W7ekaRRxcJ7m970hE7TUzfTlaSCSJdqv6NJxOmjrtZi7FYbsQxlx2-z16BboJfqJSxdvO4yw6FPGAjdTDl4kw6j1PgOND9CZ298y2MFuJwYpOhDA-xnVoDzqspRTp3A57OJ5PjA==) |

### 1.4 Company Type Code Table (CIN Characters 13–15) — *All Third-Party Only*

| Code | Meaning | Notes | Sources |
| :-: | :--- | :--- | :--- |
| `PTC` | Private Limited Company | Cannot be Listed (`L`) | [cspratik.com](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQF_Qy1jHPc0cAlW7RzBSEH_QpJV5qbs8Ut5UXROjEs0lRwG_g6EQtU4ytjCcbqKRg50QLcet6C35xM-Y0edPfWS5DD9OcBKk9FyXZ6Pkw9CmXaDNURQAnO-9t267YJZ-hxXSLK1RT0BzOAovzG5AKvxmr0LAvL4sG7WOYJV), [taxguru.in](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQGrnldaDNiIyqOxTCzfx5ez-k3OSMNYSuH24ARiJcypZClMoSQDKQpB1iEd-0fBeeVGH9gpdet8y_D7LTXgYZmDnNBgt38IsSxam1DPdx8I1R5bj63J-JIlZcgG3zk-C7LnB8uJcaYm86hZ8NkOv1vu4u0oaf3L2FF0LE=) |
| `PLC` | Public Limited Company | Can be `L` or `U` | [cspratik.com](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQF_Qy1jHPc0cAlW7RzBSEH_QpJV5qbs8Ut5UXROjEs0lRwG_g6EQtU4ytjCcbqKRg50QLcet6C35xM-Y0edPfWS5DD9OcBKk9FyXZ6Pkw9CmXaDNURQAnO-9t267YJZ-hxXSLK1RT0BzOAovzG5AKvxmr0LAvL4sG7WOYJV), [taxguru.in](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQGrnldaDNiIyqOxTCzfx5ez-k3OSMNYSuH24ARiJcypZClMoSQDKQpB1iEd-0fBeeVGH9gpdet8y_D7LTXgYZmDnNBgt38IsSxam1DPdx8I1R5bj63J-JIlZcgG3zk-C7LnB8uJcaYm86hZ8NkOv1vu4u0oaf3L2FF0LE=) |
| `OPC` | One Person Company | Cannot be Listed (`L`) | [myhq.in](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQHRQpSRRwcdnTxiSElx31Gz2Zl1FCHLAI9K1d4bA5ObBF352LvDswthwfqGtTKu3t83iagSSF14Y_vgc7EreoAH-HRlNP7PVL7dB8ZWsXPj1jb4871), [taxguru.in](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQGrnldaDNiIyqOxTCzfx5ez-k3OSMNYSuH24ARiJcypZClMoSQDKQpB1iEd-0fBeeVGH9gpdet8y_D7LTXgYZmDnNBgt38IsSxam1DPdx8I1R5bj63J-JIlZcgG3zk-C7LnB8uJcaYm86hZ8NkOv1vu4u0oaf3L2FF0LE=) |
| `GOI` | Government of India Company | Central govt ≥51% | [myhq.in](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQHRQpSRRwcdnTxiSElx31Gz2Zl1FCHLAI9K1d4bA5ObBF352LvDswthwfqGtTKu3t83iagSSF14Y_vgc7EreoAH-HRlNP7PVL7dB8ZWsXPj1jb4871), [taxguru.in](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQGrnldaDNiIyqOxTCzfx5ez-k3OSMNYSuH24ARiJcypZClMoSQDKQpB1iEd-0fBeeVGH9gpdet8y_D7LTXgYZmDnNBgt38IsSxam1DPdx8I1R5bj63J-JIlZcgG3zk-C7LnB8uJcaYm86hZ8NkOv1vu4u0oaf3L2FF0LE=) |
| `SGC` | State Government Company | State govt ≥51% | [quicko.com](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQGsNczDZNls3mcxYtQ1CDgC98iWd423UKwI7ZqzdeMTU8TP628IEv9dGl3bM4c5BPrlxbn-sfuu9w5UanVzQnPVSMZYMwORMD8krKkHiuKh6bwWXMflhbEbh4=), [taxguru.in](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQGrnldaDNiIyqOxTCzfx5ez-k3OSMNYSuH24ARiJcypZClMoSQDKQpB1iEd-0fBeeVGH9gpdet8y_D7LTXgYZmDnNBgt38IsSxam1DPdx8I1R5bj63J-JIlZcgG3zk-C7LnB8uJcaYm86hZ8NkOv1vu4u0oaf3L2FF0LE=) |
| `NPL` | Not-for-Profit / Section 8 Company | Formerly Section 25 | [cspratik.com](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQEqPRvBJixzgaJm1ImRC2eWQldKpkR18dm_VKMmP4kDVu6N1tOY5X0wcMqnU2qid_xJehxKqB6KXKWHbq_-Gj8HHwRcH2lcQV8WgkBVNjOlqIw61PuQhwY32pnRu86PrSAWwMFZ0MjidLschepM_77mhjR6Hu7VGcTWoGOwLg==), [taxguru.in](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQGrnldaDNiIyqOxTCzfx5ez-k3OSMNYSuH24ARiJcypZClMoSQDKQpB1iEd-0fBeeVGH9gpdet8y_D7LTXgYZmDnNBgt38IsSxam1DPdx8I1R5bj63J-JIlZcgG3zk-C7LnB8uJcaYm86hZ8NkOv1vu4u0oaf3L2FF0LE=) |
| `FTC` | Subsidiary of a Foreign Company | Private Indian subsidiary | [capreetiaggarwal.com](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQERUMjqpuRCrb1dUTKkNvic0NWSjfPen0gZOmceFJnelr5Hpl3WgJOK7XjWdUv48YJr3KzXqxVxdxSX_Al57itxZM4f5N79qCr8tZhnRIp1BsZmtfCKtjLk43rbbRfRYT-1FdmfP06xCaAl8h84zCNk9l6Ad8iBTMyel4SCc_KdJOTiZg2OIeOhiHbgLw==), [taxguru.in](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQGrnldaDNiIyqOxTCzfx5ez-k3OSMNYSuH24ARiJcypZClMoSQDKQpB1iEd-0fBeeVGH9gpdet8y_D7LTXgYZmDnNBgt38IsSxam1DPdx8I1R5bj63J-JIlZcgG3zk-C7LnB8uJcaYm86hZ8NkOv1vu4u0oaf3L2FF0LE=) |
| `FLC` ⚠️ | Financial Lease Company (Public) | Often confused w/ foreign co. | [razorpay.com](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQFFy2Mm-tDJeW8tyzpi7FKP1HpAfHHGx7T1lXg7BcZQS2nAhCePjADSCqh4l71hgC1F2QOv0IpakYbBsHzIB9WXKPsQG2rMzpx-7YGaBSF0QZb6hOe71jz-PczYCFl491v550J9L2nyGcy11QM6xTVapJEWaRvM), [taxguru.in](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQGrnldaDNiIyqOxTCzfx5ez-k3OSMNYSuH24ARiJcypZClMoSQDKQpB1iEd-0fBeeVGH9gpdet8y_D7LTXgYZmDnNBgt38IsSxam1DPdx8I1R5bj63J-JIlZcgG3zk-C7LnB8uJcaYm86hZ8NkOv1vu4u0oaf3L2FF0LE=) |
| `GAP` | General Association — Public | Also described as Limited by Guarantee (Public) | [cspratik.com](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQEqPRvBJixzgaJm1ImRC2eWQldKpkR18dm_VKMmP4kDVu6N1tOY5X0wcMqnU2qid_xJehxKqB6KXKWHbq_-Gj8HHwRcH2lcQV8WgkBVNjOlqIw61PuQhwY32pnRu86PrSAWwMFZ0MjidLschepM_77mhjR6Hu7VGcTWoGOwLg==), [taxguru.in](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQGrnldaDNiIyqOxTCzfx5ez-k3OSMNYSuH24ARiJcypZClMoSQDKQpB1iEd-0fBeeVGH9gpdet8y_D7LTXgYZmDnNBgt38IsSxam1DPdx8I1R5bj63J-JIlZcgG3zk-C7LnB8uJcaYm86hZ8NkOv1vu4u0oaf3L2FF0LE=) |
| `GAT` | General Association — Private | Also described as Limited by Guarantee (Private) | [cspratik.com](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQEqPRvBJixzgaJm1ImRC2eWQldKpkR18dm_VKMmP4kDVu6N1tOY5X0wcMqnU2qid_xJehxKqB6KXKWHbq_-Gj8HHwRcH2lcQV8WgkBVNjOlqIw61PuQhwY32pnRu86PrSAWwMFZ0MjidLschepM_77mhjR6Hu7VGcTWoGOwLg==), [taxguru.in](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQGrnldaDNiIyqOxTCzfx5ez-k3OSMNYSuH24ARiJcypZClMoSQDKQpB1iEd-0fBeeVGH9gpdet8y_D7LTXgYZmDnNBgt38IsSxam1DPdx8I1R5bj63J-JIlZcgG3zk-C7LnB8uJcaYm86hZ8NkOv1vu4u0oaf3L2FF0LE=) |
| `ULL` | Public Company with Unlimited Liability | Very rare | [taxguru.in](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQGrnldaDNiIyqOxTCzfx5ez-k3OSMNYSuH24ARiJcypZClMoSQDKQpB1iEd-0fBeeVGH9gpdet8y_D7LTXgYZmDnNBgt38IsSxam1DPdx8I1R5bj63J-JIlZcgG3zk-C7LnB8uJcaYm86hZ8NkOv1vu4u0oaf3L2FF0LE=) |
| `ULT` | Private Company with Unlimited Liability | Very rare | [taxguru.in](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQGrnldaDNiIyqOxTCzfx5ez-k3OSMNYSuH24ARiJcypZClMoSQDKQpB1iEd-0fBeeVGH9gpdet8y_D7LTXgYZmDnNBgt38IsSxam1DPdx8I1R5bj63J-JIlZcgG3zk-C7LnB8uJcaYm86hZ8NkOv1vu4u0oaf3L2FF0LE=) |
| *`ULC` / `NGA`* ⚠️ | *Invalid CIN 3-letter codes* | `ULC` is colloquial shorthand (`ULL`/`ULT`); `NGA` appears wrongly in a `dev.to` post (`NPL` is Section 8) | [thomsonreuters.com](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQFtE5osApj6ho5UhLb9mceIA1ztw7pgOzRQnbTmMIeM6e2S340TaV4R5oXLAIlFTE00yKD0WhckyDYlBDjpFJdpViNgboja8zlaXUxaFtvs9FJFFYG0EopDNqTKThSumTwESNq6k27lSCLEQjzNSdDs1aej5Z8PRxwcLwvgnzU3vYbO2do9jM6_wIMQZIuSnTpaRGSreQxSHjiTcQ==), [taxguru.in](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQE3sp9oahmjsfx8is3Zg3evEadMj-6KQ5nERGmUTsJXbTAnNiWbCi9V1Fj89ROy7EpvzNRBrXXQaRBmgXSppRToLlpgbKs61batHYE6QZgvr9V46FH-ju6hEfgSTmoZm9vb5ykmHR5zyaXntZm_lmGymY7YLTyaa2kg-PKKRkx9xyUWaGgf) |

---

## 2. Disagreements, Ambiguities & Uncertainties

| # | Area | Disagreement / Uncertainty | Planned Handling |
| :- | :--- | :--- | :--- |
| 1 | `TG` vs `TS` (Telangana) | Third-party sources disagree which is active; pre-2014 entities may carry `AP` | Accept both with note |
| 2 | `OR` vs `OD` (Odisha) | Legacy `OR` vs updated `OD` | Accept both; note `OR` as legacy |
| 3 | `UT` vs `UR` (vs `UK`) | `UT` standard, `UR` legacy; `UK` is GST/ISO | Accept `UT`/`UR` with note; mark `UK` **invalid** hinting `UT` |
| 4 | `CT` vs `CG` (Chhattisgarh) | Both appear in third-party/tax tables | Accept both with note |
| 5 | `ME`/`ML`, `MI`/`MZ`, `BH`/`BR` | `ddvat.gov.in` (VAT) ≠ MCA CIN; `ME` collides w/ Nagpur sub-ROC | `ML`/`MZ`/`BR` primary; accept `ME`/`BH`/`MI` with explicit ambiguity/legacy note |
| 6 | `DN`/`DD`/`DH`, `LA`/`LH` | Merged UT & Ladakh mapping uncertain | Accept documented alternates with note; unknown = invalid |
| 7 | Split-ROC `DC`/`MR`/`ME`/`PN`/`TZ`/`UW`/`WR` | Third-party only; `PN` collides w/ old Punjab notes & Pune sub-ROC | Accept with "Regional ROC sub-code / verify on MCA V3" note |
| 8 | `FLC`/`FTC`/`ULC`/`NGA` | Blogs confuse `FLC` w/ `FTC`, cite `ULC` (`ULL`/`ULT`), or `NGA` (`NPL` — `dev.to` error) | Enforce consensus codes; give targeted hints for `ULC`/`NGA` |
| 9 | NIC 2004 vs NIC 2008 | `7020` = *Real Estate* (2004) vs *Management Consultancy* (2008) | Validate `^\d{5}$` only + display raw string + caveat (**no NIC table**) |
| 10 | LLPIN length & prefix | "7 alphanumeric" vs 8 typed chars w/ hyphen; prefix progression `AAA`–`ACP` | Accept `[A-Z]{3}-[0-9]{4}` without restricting prefix |
| 11 | FLLPIN format | Conflict: `AAA-NNNN` vs `F`-prefixed | Do not validate as FLLPIN; detect `F\d{5,6}` as likely FCRN |
| 12 | Min year **`1850`** | Digitized records cited from ~1857; exact MCA floor unverified | Reject `< 1850` & **`> currentYear`**; **label `1850` as our assumption** |
| 13 | CIN mutability | Not verified directly from MCA V3 FAQs | Avoid overclaiming mutability rules in UI copy |
| 14 | No checksum | Valid format ≠ real/active entity | Always show *"Format check only — verify on mca.gov.in"* |

---

## 3. Edge Cases (Batch List + Individual Inputs)

- **Normalization (auto-clean + show notice):** lowercase, leading/trailing whitespace, tabs, stray internal spaces (incl. `\u00A0`), invisible chars (`\u200B`/`\u200C`/`\u200D`/`\uFEFF`/`\u2060`), leading `CIN:`/`LLPIN:` prefix, Unicode dashes (`–`, `—`, `−`, `‒`, `‑`) converted to ASCII `-`.
- **Flag & suggest (never silently fix):** `O`↔`0` and `I`/`l`↔`1` in wrong positions; LLPIN missing hyphen (`AAB1234` → **invalid**, suggest `AAB-1234`).
- **Batch / very long lists:** empty textarea, whitespace-only lines, mixed blank lines (ignored cleanly with count), duplicates (flagged with count/badge), **very long paste** (e.g., 5,000+ lines or >200 KB total / >200 chars single line — safe guard + clear message), mixed valid + invalid + FCRN/GSTIN/PAN/DIN rows in one batch.
- **CIN semantics:** brief's `L17110MH1973PLC019786`, 20/22 chars, invalid listing char (`F`/`X`/`P`), `L`+`PTC`/`OPC` logical mismatch warning, leading-zero NIC (`01631`, `00110`), all-zero NIC `00000`, all-zero serial `000000`, legacy/disputed/sub-ROC state codes vs unknown (`XX`, `UK`, `PO`), years (`0000`, `1849`, `1850`, `1956`, `2008`–`2013`, `currentYear`, `currentYear+1`), all 12 company types + invalid (`PVT`, `LTD`, `LLP`, `ULC`, `NGA`).
- **Other IDs (detect only, no decode):** `FCRN` (`F04662`), `GSTIN` (`27AAACM1234F1Z5`), `PAN` (`AAACM1234F`), `DIN` (`01234567`).
- **Security & robustness:** `<script>alert(1)</script>`, `' OR 1=1 --`, Excel CSV injection payloads (`=CMD|' /C calc'!A0`, `+1+1`, `@SUM(1+1)`), emoji/RTL/Devanagari.
- **Mobile & desktop UX:** 360 px viewport, zero horizontal overflow, ≥44 px touch targets, `autocapitalize="characters"`, `spellcheck="false"`, `aria-live="polite"`, keyboard-accessible filter tabs & CSV button.

---

## 4. Static Architecture: Option A (Zero-Build ES Modules)

Plain HTML, CSS, and JavaScript ES modules (JSDoc `@ts-check` + `node --test`). Zero runtime dependencies, zero build step, **`file://` not required**.

### Architecture Diagram

```mermaid
flowchart LR
  subgraph UI["UI Layer (index.html + styles.css + src/ui/)"]
    Input["Batch Textarea<br/>(one per line + Load examples)"]
    Summary["Summary Bar & Filter Tabs<br/>(All / Valid / Invalid / Warnings)"]
    Results["Responsive Table / Mobile Cards<br/>(textContent only, safe DOM)"]
    Export["CSV Download Button<br/>(formula-injection safe)"]
  end

  subgraph Core["Pure Parsing Engine (src/parser/ — NO DOM imports)"]
    Batch["checkBatch.js<br/>(split lines, caps, duplicates, summary)"]
    Norm["normalize.js<br/>(trim, upper, spaces, invisible,<br/>CIN:/LLPIN:, unicode dashes)"]
    Lookalike["lookalikes.js<br/>(flag O/0, I/1 — never silent fix)"]
    Detect["detect.js<br/>(CIN / LLPIN / FCRN / GSTIN / PAN / DIN)"]
    Cin["parseCin.js<br/>(6 segments, year >=1850 assumption,<br/>L+PTC/OPC check)"]
    Llp["parseLlpin.js<br/>(AAA-NNNN; missing hyphen = invalid + suggest)"]
    Csv["toCsv.js<br/>(RFC 4180 + formula neutralization)"]
  end

  subgraph Data["Reference Tables (src/data/)"]
    States["stateCodes.js<br/>(active, legacy, alt, sub-ROC)"]
    Types["companyTypes.js<br/>(12 codes + invalid hints)"]
  end

  Tests["node --test (tests/parser.test.js)"]

  Input --> Batch
  Batch --> Norm --> Lookalike --> Detect
  Detect --> Cin
  Detect --> Llp
  Cin --> States
  Cin --> Types
  Batch --> Summary
  Batch --> Results
  Batch --> Csv --> Export
  Tests --> Core
```

### Design & UX Direction (`filesure.in`-ready)
- **Calm, authoritative legal/finance aesthetic:** clean off-white canvas, deep slate/navy ink, crisp monospace for IDs & segments, muted emerald/amber/crimson status pills (color + icon + text for accessibility), generous whitespace.
- **Zero-instruction first load:** concise one-line subtitle, large paste box with real example placeholder, subtle **"Try sample list"** button (includes `L17110MH1973PLC019786`, `AAA-1234`, legacy state, typo `O`/`0`, missing hyphen, `GSTIN`, invalid code), clear format-only disclaimer + link to `mca.gov.in`.
- **Responsive:** desktop = compact scannable table with expandable segment/note details; phone (360 px) = stacked cards with no horizontal overflow.
- **No share links. No print view.**

### Planned Folder Layout (`C:\Users\sarth\OneDrive\Desktop\cin-checker\`)
- `brief.md`, `plan.md`, `ai-chats/` *(exist)*
- `index.html`, `styles.css` *(to build)*
- `src/data/stateCodes.js`, `src/data/companyTypes.js` *(to build)*
- `src/parser/normalize.js`, `lookalikes.js`, `detect.js`, `parseCin.js`, `parseLlpin.js`, `checkBatch.js`, `toCsv.js`, `index.js` *(to build)*
- `src/ui/app.js` *(to build)*
- `tests/parser.test.js` *(to build)*
- `README.md` *(to build — local run, deploy steps, assumptions & source limits)*

---

## 5. Verification Plan

### Automated Tests (`node --test`)
- Single & batch parsing (`checkBatch`), blank lines, duplicate tracking, line/size caps (e.g., 5,000+ lines, >200 KB)
- Normalization notices: lowercase, stray spaces/`\u00A0`, invisible chars, leading `CIN:`/`LLPIN:`, Unicode dashes → `-`
- Non-silent errors: `O`↔`0`, `I`/`l`↔`1` suggestions, `AAB1234` missing hyphen invalid + suggest `AAB-1234`
- All CIN segments, `L17110MH1973PLC019786`, all active/legacy/alt/sub-ROC state codes + unknown rejection (`XX`, `UK`, `PO`), all 12 company types + `ULC`/`NGA`/`PVT`/`LTD`/`LLP` hints, `L`+`PTC`/`OPC` warning, NIC leading zeros & `00000`, serial `000000`, year bounds (`1849`, `1850`, `currentYear`, `currentYear+1` w/ injectable `currentYear`)
- Non-decoded `FCRN`, `GSTIN`, `PAN`, `DIN` detection
- `toCsv.js`: quoting commas/quotes/newlines + Excel formula-injection prefixing (`=`, `+`, `-`, `@`)
- Security inputs: XSS/SQLi/emoji/RTL

### Manual Verification
- Local HTTP server test on desktop and **360 px mobile** viewport (empty, valid, invalid, mixed batch, 1,000+ line paste, filter tabs, CSV opened cleanly with formula payloads safe, zero horizontal scroll, zero network requests, `aria-live` announcements).
- Live deployment smoke test (public URL opens signed-out).

---

## 6. Submission & Deliverables Checklist (from `brief.md`)

- [ ] **Live public URL** (GitHub Pages, Netlify, or Vercel — opens with no login)
- [ ] **Public GitHub repo** with all code pushed
- [ ] **Unedited Markdown AI chats** saved as `.md` in `ai-chats/` (must show your own messages in full — **do not** ask AI to rewrite them, no PDF/screenshots)
- [ ] **5–10 min unscripted camera-on walkthrough video** covering: what you built, tracing one example end-to-end, decisions & trade-offs, how you steered AI, **a real example of what AI got wrong**, and how you fixed it (**talk naturally, no AI script**)
- [ ] **Submit** via the **Send your work** tab at `careers.filesure.in/project/send` before **Thu, 31 Dec 2026, 11:59 pm IST**
