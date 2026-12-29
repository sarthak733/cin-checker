// @ts-check

import { checkBatch, toCsv } from '../parser/index.js';

const PAGE_SIZE = 100;

const SAMPLE_LIST = [
  'L17110MH1973PLC019786',
  'AAA-1234',
  'l17110mh1973plc019786',
  'L17110MH1973PLC01978O',
  'AAB1234',
  'U72200KA2030XYZ000001',
  'U01631OR2012PTC015432',
  'L01631KA2010PTC096843',
  'llpin: acp–0042',
  '27AAACM1234F1Z5',
  'L17110MH1973PLC019786',
].join('\n');

/**
 * @template {keyof HTMLElementTagNameMap} K
 * @param {K} tag
 * @param {string} [className]
 * @param {string} [text]
 * @returns {HTMLElementTagNameMap[K]}
 */
function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

/**
 * Renders an identifier string with 1-based error positions highlighted via <mark>.
 * Never uses innerHTML — strictly creates text nodes and <mark> elements.
 *
 * @param {HTMLElement} parent
 * @param {string} displayText
 * @param {number[]} errorPositions
 */
function appendHighlightedId(parent, displayText, errorPositions) {
  if (!errorPositions || errorPositions.length === 0) {
    parent.appendChild(document.createTextNode(displayText));
    return;
  }

  const errSet = new Set(errorPositions);
  let buffer = '';
  let inError = false;

  const flush = () => {
    if (!buffer) return;
    if (inError) {
      parent.appendChild(el('mark', 'char-error', buffer));
    } else {
      parent.appendChild(document.createTextNode(buffer));
    }
    buffer = '';
  };

  for (let i = 0; i < displayText.length; i += 1) {
    const isErr = errSet.has(i + 1);
    if (isErr !== inError) {
      flush();
      inError = isErr;
    }
    buffer += displayText[i];
  }
  flush();
}

/**
 * @param {string} status
 * @returns {{ label: string, className: string }}
 */
function getBadgeMeta(status) {
  if (status === 'valid') return { label: '✓ Valid', className: 'status-badge badge-valid' };
  if (status === 'valid_with_warnings') return { label: '⚠ Valid (warning)', className: 'status-badge badge-warn' };
  return { label: '✕ Invalid', className: 'status-badge badge-invalid' };
}

/**
 * @param {string} label
 * @param {string} value
 * @param {{ note?: string | null, valueClass?: string }} [opts]
 */
function createFieldCell(label, value, opts = {}) {
  const cell = el('div', 'cell cell-field');
  cell.appendChild(el('span', 'cell-label', label));
  const valueClass = opts.valueClass ? `field-value ${opts.valueClass}` : 'field-value';
  cell.appendChild(el('span', valueClass, value));
  if (opts.note) {
    cell.appendChild(el('span', 'field-note', opts.note));
  }
  return cell;
}

/**
 * Builds one responsive row/card DOM node safely without innerHTML.
 *
 * @param {ReturnType<typeof checkBatch>['results'][number]} r
 */
function createResultRow(r) {
  const row = el('article', `result-row status-${r.status}`);
  const badge = getBadgeMeta(r.status);

  // Column 1: Line number (+ status badge on mobile)
  const lineCell = el('div', 'cell cell-line');
  lineCell.appendChild(el('span', 'line-num', `#${r.lineNumber}`));
  lineCell.appendChild(el('span', badge.className, badge.label));
  row.appendChild(lineCell);

  // Column 2: Identifier, highlights, cleanup notes, suggested fix, issues
  const idCell = el('div', 'cell cell-id');
  const idTop = el('div', 'id-top');
  const idValue = el('span', 'id-value');
  const displayId = r.normalized || r.input;
  const highlightPositions = r.normalized ? r.errorPositions : [];
  appendHighlightedId(idValue, displayId, highlightPositions);
  idTop.appendChild(idValue);
  idTop.appendChild(el('span', badge.className, badge.label));
  if (r.isDuplicate) {
    idTop.appendChild(el('span', 'status-badge badge-neutral', `Duplicate of #${r.duplicateOfLine}`));
  }
  if (!r.entityType && r.identifierType && !['UNKNOWN', 'EMPTY', 'TOO_LONG'].includes(r.identifierType)) {
    idTop.appendChild(el('span', 'status-badge badge-neutral', r.identifierType));
  }
  idCell.appendChild(idTop);

  const meta = el('div', 'row-meta');
  if (r.adjustments.length > 0) {
    meta.appendChild(el('div', 'cleanup-line', `Cleaned: ${r.adjustments.join(', ')}`));
  }
  if (r.suggestedValue) {
    const sug = el('div', 'suggestion-line');
    sug.appendChild(document.createTextNode('Did you mean '));
    sug.appendChild(el('code', '', r.suggestedValue));
    sug.appendChild(document.createTextNode('?'));
    meta.appendChild(sug);
  }
  if (r.issues.length > 0) {
    const list = el('ul', 'issue-list');
    for (const issue of r.issues) {
      const li = el('li', `issue-item issue-${issue.severity}`, issue.message);
      list.appendChild(li);
    }
    meta.appendChild(list);
  }
  if (r.nicCode && r.identifierType === 'CIN') {
    meta.appendChild(el('div', 'cleanup-line', `NIC code: ${r.nicCode} · ROC serial: ${r.rocSerial ?? '—'}`));
  }
  if (r.llpinPrefix && r.llpinSerial) {
    meta.appendChild(el('div', 'cleanup-line', `Prefix: ${r.llpinPrefix} · Serial: ${r.llpinSerial}`));
  }
  if (meta.childNodes.length > 0) {
    idCell.appendChild(meta);
  }
  row.appendChild(idCell);

  // Columns 3-7 wrapped in .fields-grid (grid on mobile, display: contents on desktop)
  const fields = el('div', 'fields-grid');

  fields.appendChild(
    createFieldCell('Entity', r.entityType ?? '—', {
      note: r.identifierType && !['UNKNOWN', 'EMPTY'].includes(r.identifierType) ? r.identifierType : null,
      valueClass: r.entityType ? '' : 'value-muted',
    }),
  );

  const listedText = r.listed ?? '—';
  const listedClass =
    listedText === 'Invalid'
      ? 'value-invalid'
      : listedText === 'Not applicable' || listedText === '—'
        ? 'value-muted'
        : '';
  fields.appendChild(
    createFieldCell('Listed', listedText, {
      note: r.listedReason,
      valueClass: listedClass,
    }),
  );

  const stateText = r.state
    ? r.stateCode
      ? `${r.state} (${r.stateCode})`
      : r.state
    : r.stateCode
      ? `${r.stateCode} (invalid)`
      : '—';
  const stateClass =
    !r.state && r.stateCode
      ? 'value-invalid'
      : r.state === 'Not encoded' || stateText === '—'
        ? 'value-muted'
        : '';
  fields.appendChild(
    createFieldCell('State', stateText, {
      note: r.stateReason,
      valueClass: stateClass,
    }),
  );

  const yearText = r.year === null ? '—' : String(r.year);
  const yearClass =
    yearText.includes('(invalid)')
      ? 'value-invalid'
      : yearText === 'Not encoded' || yearText === '—'
        ? 'value-muted'
        : '';
  fields.appendChild(
    createFieldCell('Year', yearText, {
      note: r.yearReason,
      valueClass: yearClass,
    }),
  );

  const typeText = r.companyType
    ? r.companyTypeCode
      ? `${r.companyType} (${r.companyTypeCode})`
      : r.companyType
    : r.companyTypeCode
      ? `${r.companyTypeCode} (invalid)`
      : '—';
  const typeClass =
    !r.companyType && r.companyTypeCode
      ? 'value-invalid'
      : typeText === '—'
        ? 'value-muted'
        : '';
  fields.appendChild(createFieldCell('Company Type', typeText, { valueClass: typeClass }));

  row.appendChild(fields);
  return row;
}

// --- DOM references ---
const inputEl = /** @type {HTMLTextAreaElement} */ (document.getElementById('id-input'));
const lineCounterEl = /** @type {HTMLElement} */ (document.getElementById('line-counter'));
const checkBtn = /** @type {HTMLButtonElement} */ (document.getElementById('check-btn'));
const sampleBtn = /** @type {HTMLButtonElement} */ (document.getElementById('sample-btn'));
const clearBtn = /** @type {HTMLButtonElement} */ (document.getElementById('clear-btn'));
const inlineFeedbackEl = /** @type {HTMLElement} */ (document.getElementById('inline-feedback'));
const emptyStateEl = /** @type {HTMLElement} */ (document.getElementById('empty-state'));
const resultsSectionEl = /** @type {HTMLElement} */ (document.getElementById('results-section'));
const summaryStripEl = /** @type {HTMLElement} */ (document.getElementById('summary-strip'));
const noticeBannerEl = /** @type {HTMLElement} */ (document.getElementById('notice-banner'));
const allInvalidBannerEl = /** @type {HTMLElement} */ (document.getElementById('all-invalid-banner'));
const filterAllBtn = /** @type {HTMLButtonElement} */ (document.getElementById('filter-all-btn'));
const filterInvalidBtn = /** @type {HTMLButtonElement} */ (document.getElementById('filter-invalid-btn'));
const perfMetaEl = /** @type {HTMLElement} */ (document.getElementById('perf-meta'));
const csvBtn = /** @type {HTMLButtonElement} */ (document.getElementById('csv-btn'));
const filterEmptyEl = /** @type {HTMLElement} */ (document.getElementById('filter-empty'));
const resultsWrapEl = /** @type {HTMLElement} */ (document.getElementById('results-table-wrap'));
const resultsListEl = /** @type {HTMLElement} */ (document.getElementById('results-list'));
const paginationBarEl = /** @type {HTMLElement} */ (document.getElementById('pagination-bar'));
const paginationInfoEl = /** @type {HTMLElement} */ (document.getElementById('pagination-info'));
const loadMoreBtn = /** @type {HTMLButtonElement} */ (document.getElementById('load-more-btn'));

/** @type {ReturnType<typeof checkBatch> | null} */
let lastBatch = null;
let invalidOnly = false;
let visibleLimit = PAGE_SIZE;
let lastDurationMs = 0;

function updateLineCounter() {
  const val = inputEl.value;
  clearBtn.hidden = val.length === 0;
  if (!val.trim()) {
    lineCounterEl.textContent = '0 lines';
    return;
  }
  const count = val.split(/\r\n|\n|\r/).filter((l) => l.trim().length > 0).length;
  lineCounterEl.textContent = `${count.toLocaleString('en-US')} ${count === 1 ? 'line' : 'lines'}`;
}

/**
 * @param {string} label
 * @param {number} value
 * @param {string} [modClass]
 */
function createStatCard(label, value, modClass = '') {
  const card = el('div', `stat-card ${modClass}`.trim());
  card.appendChild(el('div', 'stat-label', label));
  card.appendChild(el('div', 'stat-value', value.toLocaleString('en-US')));
  return card;
}

function renderSummary() {
  if (!lastBatch) return;
  const { summary } = lastBatch;
  summaryStripEl.replaceChildren();
  summaryStripEl.appendChild(createStatCard('Checked', summary.checked));
  summaryStripEl.appendChild(createStatCard('Valid', summary.valid, 'stat-valid'));
  summaryStripEl.appendChild(createStatCard('Warnings', summary.validWithWarnings, 'stat-warn'));
  summaryStripEl.appendChild(createStatCard('Invalid', summary.invalid, 'stat-invalid'));
  if (summary.duplicates > 0) {
    summaryStripEl.appendChild(createStatCard('Duplicates', summary.duplicates));
  }
  if (summary.blankLines > 0) {
    summaryStripEl.appendChild(createStatCard('Blank skipped', summary.blankLines));
  }

  filterAllBtn.textContent = `All (${summary.checked.toLocaleString('en-US')})`;
  filterInvalidBtn.textContent = `Invalid only (${summary.invalid.toLocaleString('en-US')})`;
  filterAllBtn.setAttribute('aria-pressed', String(!invalidOnly));
  filterInvalidBtn.setAttribute('aria-pressed', String(invalidOnly));

  perfMetaEl.textContent = `Checked in ${lastDurationMs} ms`;

  if (summary.truncated && summary.truncatedMessage) {
    noticeBannerEl.textContent = summary.truncatedMessage;
    noticeBannerEl.hidden = false;
  } else {
    noticeBannerEl.hidden = true;
  }

  const allInvalid =
    summary.checked > 0 && summary.valid === 0 && summary.validWithWarnings === 0;
  if (allInvalid) {
    allInvalidBannerEl.textContent =
      `None of the ${summary.checked.toLocaleString('en-US')} checked line(s) matched a valid CIN or LLPIN format. ` +
      'Review the highlighted characters below, or check whether you pasted a GSTIN, PAN, DIN, or FCRN.';
    allInvalidBannerEl.hidden = false;
  } else {
    allInvalidBannerEl.hidden = true;
  }
}

function renderResultsRows() {
  if (!lastBatch) return;
  const filtered = invalidOnly
    ? lastBatch.results.filter((r) => !r.valid)
    : lastBatch.results;

  resultsListEl.replaceChildren();

  if (filtered.length === 0 && invalidOnly) {
    resultsWrapEl.hidden = true;
    paginationBarEl.hidden = true;
    filterEmptyEl.textContent =
      `No invalid entries — all ${lastBatch.summary.checked.toLocaleString('en-US')} checked line(s) passed format checks.`;
    filterEmptyEl.hidden = false;
    return;
  }

  filterEmptyEl.hidden = true;
  resultsWrapEl.hidden = false;

  const sliceEnd = Math.min(filtered.length, visibleLimit);
  const frag = document.createDocumentFragment();
  for (let i = 0; i < sliceEnd; i += 1) {
    frag.appendChild(createResultRow(filtered[i]));
  }
  resultsListEl.appendChild(frag);

  if (filtered.length > PAGE_SIZE) {
    paginationBarEl.hidden = false;
    paginationInfoEl.textContent = `Showing 1–${sliceEnd.toLocaleString('en-US')} of ${filtered.length.toLocaleString('en-US')}`;
    const remaining = filtered.length - sliceEnd;
    if (remaining > 0) {
      const nextCount = Math.min(PAGE_SIZE, remaining);
      loadMoreBtn.textContent = `Show ${nextCount.toLocaleString('en-US')} more`;
      loadMoreBtn.hidden = false;
    } else {
      loadMoreBtn.hidden = true;
    }
  } else {
    paginationBarEl.hidden = true;
  }
}

function runCheck() {
  inlineFeedbackEl.hidden = true;
  const text = inputEl.value;
  if (!text.trim()) {
    lastBatch = null;
    resultsSectionEl.hidden = true;
    emptyStateEl.hidden = false;
    inlineFeedbackEl.textContent = 'Paste at least one CIN or LLPIN above, or click "Try sample list".';
    inlineFeedbackEl.hidden = false;
    inputEl.focus();
    return;
  }

  const start = performance.now();
  lastBatch = checkBatch(text);
  lastDurationMs = Math.max(1, Math.round(performance.now() - start));

  if (lastBatch.summary.checked === 0) {
    resultsSectionEl.hidden = true;
    emptyStateEl.hidden = false;
    inlineFeedbackEl.textContent = 'No non-blank lines found. Paste a CIN or LLPIN and try again.';
    inlineFeedbackEl.hidden = false;
    return;
  }

  visibleLimit = PAGE_SIZE;
  invalidOnly = false;
  emptyStateEl.hidden = true;
  resultsSectionEl.hidden = false;
  renderSummary();
  renderResultsRows();
}

function downloadCsv() {
  if (!lastBatch || lastBatch.results.length === 0) return;
  const csvContent = toCsv(lastBatch.results);
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const today = new Date().toISOString().slice(0, 10);
  const link = document.createElement('a');
  link.href = url;
  link.download = `cin-llpin-check-${today}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

// --- Events ---
inputEl.addEventListener('input', () => {
  updateLineCounter();
  if (!inlineFeedbackEl.hidden) inlineFeedbackEl.hidden = true;
});

inputEl.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
    e.preventDefault();
    runCheck();
  }
});

checkBtn.addEventListener('click', runCheck);

sampleBtn.addEventListener('click', () => {
  inputEl.value = SAMPLE_LIST;
  invalidOnly = false;
  updateLineCounter();
  runCheck();
});

clearBtn.addEventListener('click', () => {
  inputEl.value = '';
  lastBatch = null;
  invalidOnly = false;
  visibleLimit = PAGE_SIZE;
  inlineFeedbackEl.hidden = true;
  resultsSectionEl.hidden = true;
  emptyStateEl.hidden = false;
  updateLineCounter();
  inputEl.focus();
});

filterAllBtn.addEventListener('click', () => {
  if (!invalidOnly) return;
  invalidOnly = false;
  visibleLimit = PAGE_SIZE;
  renderSummary();
  renderResultsRows();
});

filterInvalidBtn.addEventListener('click', () => {
  if (invalidOnly) return;
  invalidOnly = true;
  visibleLimit = PAGE_SIZE;
  renderSummary();
  renderResultsRows();
});

loadMoreBtn.addEventListener('click', () => {
  visibleLimit += PAGE_SIZE;
  renderResultsRows();
});

csvBtn.addEventListener('click', downloadCsv);

updateLineCounter();
