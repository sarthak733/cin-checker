// @ts-check

import { normalizeInput } from './normalize.js';
import { detectIdentifierKind, MAX_LINE_LENGTH } from './detect.js';
import { parseCin, FORMAT_ONLY_DISCLAIMER } from './parseCin.js';
import { parseLlpin } from './parseLlpin.js';

export const MAX_TOTAL_BYTES = 200_000;
export const MAX_LINES = 5_000;

/** @type {Readonly<Record<string, { label: string, message: string }>>} */
const OTHER_ID_MESSAGES = Object.freeze({
  GSTIN: {
    label: 'GSTIN',
    message: 'This looks like a GSTIN (15-character GST number), not a CIN or LLPIN.',
  },
  PAN: {
    label: 'PAN',
    message: 'This looks like a PAN (10-character tax number), not a CIN or LLPIN.',
  },
  DIN: {
    label: 'DIN',
    message: 'This looks like a DIN (8-digit Director Identification Number), not a CIN or LLPIN.',
  },
  FCRN: {
    label: 'FCRN',
    message: 'This looks like an FCRN (Foreign Company Registration Number), not a CIN or LLPIN.',
  },
});

/**
 * Checks a single CIN or LLPIN string.
 *
 * @param {unknown} rawInput
 * @param {{ currentYear?: number }} [options]
 */
export function checkIdentifier(rawInput, options = {}) {
  const rawStr = typeof rawInput === 'string' ? rawInput : String(rawInput ?? '');
  if (rawStr.length > MAX_LINE_LENGTH) {
    return {
      input: `${rawStr.slice(0, MAX_LINE_LENGTH)}…`,
      normalized: '',
      adjustments: [],
      valid: false,
      status: 'invalid',
      entityType: null,
      identifierType: 'TOO_LONG',
      listed: null,
      listedReason: null,
      nicCode: null,
      stateCode: null,
      state: null,
      stateReason: null,
      year: null,
      yearReason: null,
      companyTypeCode: null,
      companyType: null,
      rocSerial: null,
      llpinPrefix: null,
      llpinSerial: null,
      suggestedValue: null,
      errorPositions: [],
      issues: [
        {
          severity: 'error',
          field: 'length',
          message: `Input is too long (${rawStr.length} characters; max ${MAX_LINE_LENGTH} per line).`,
        },
      ],
      disclaimer: FORMAT_ONLY_DISCLAIMER,
    };
  }

  const { raw, normalized, adjustments } = normalizeInput(rawStr);
  const kind = detectIdentifierKind(normalized);

  if (kind === 'EMPTY') {
    return {
      input: raw,
      normalized,
      adjustments,
      valid: false,
      status: 'empty',
      entityType: null,
      identifierType: 'EMPTY',
      listed: null,
      listedReason: null,
      nicCode: null,
      stateCode: null,
      state: null,
      stateReason: null,
      year: null,
      yearReason: null,
      companyTypeCode: null,
      companyType: null,
      rocSerial: null,
      llpinPrefix: null,
      llpinSerial: null,
      suggestedValue: null,
      errorPositions: [],
      issues: [
        {
          severity: 'error',
          field: 'input',
          message: 'Input is empty. Enter a 21-character CIN or an LLPIN (format AAA-1234).',
        },
      ],
      disclaimer: FORMAT_ONLY_DISCLAIMER,
    };
  }

  if (kind === 'CIN') {
    return parseCin(raw, normalized, adjustments, options);
  }

  if (kind === 'LLPIN') {
    return parseLlpin(raw, normalized, adjustments);
  }

  if (kind in OTHER_ID_MESSAGES) {
    const info = OTHER_ID_MESSAGES[kind];
    return {
      input: raw,
      normalized,
      adjustments,
      valid: false,
      status: 'invalid',
      entityType: null,
      identifierType: info.label,
      listed: null,
      listedReason: null,
      nicCode: null,
      stateCode: null,
      state: null,
      stateReason: null,
      year: null,
      yearReason: null,
      companyTypeCode: null,
      companyType: null,
      rocSerial: null,
      llpinPrefix: null,
      llpinSerial: null,
      suggestedValue: null,
      errorPositions: [],
      issues: [{ severity: 'error', field: 'identifierType', message: info.message }],
      disclaimer: FORMAT_ONLY_DISCLAIMER,
    };
  }

  return {
    input: raw,
    normalized,
    adjustments,
    valid: false,
    status: 'invalid',
    entityType: null,
    identifierType: 'UNKNOWN',
    listed: null,
    listedReason: null,
    nicCode: null,
    stateCode: null,
    state: null,
    stateReason: null,
    year: null,
    yearReason: null,
    companyTypeCode: null,
    companyType: null,
    rocSerial: null,
    llpinPrefix: null,
    llpinSerial: null,
    suggestedValue: null,
    errorPositions: [],
    issues: [
      {
        severity: 'error',
        field: 'format',
        message: 'Does not match a 21-character CIN (e.g., L17110MH1973PLC019786) or an LLPIN (e.g., AAA-1234).',
      },
    ],
    disclaimer: FORMAT_ONLY_DISCLAIMER,
  };
}

/**
 * Checks a multi-line batch of CINs and LLPINs (one per line).
 * Skips blank lines, tracks duplicates, and enforces total byte and line caps.
 *
 * @param {unknown} rawText
 * @param {{ currentYear?: number, maxLines?: number, maxBytes?: number }} [options]
 */
export function checkBatch(rawText, options = {}) {
  const text = typeof rawText === 'string' ? rawText : String(rawText ?? '');
  const maxLines = options.maxLines ?? MAX_LINES;
  const maxBytes = options.maxBytes ?? MAX_TOTAL_BYTES;

  let truncated = false;
  /** @type {string | null} */
  let truncatedMessage = null;
  let boundedText = text;

  if (text.length > maxBytes) {
    boundedText = text.slice(0, maxBytes);
    truncated = true;
    truncatedMessage = `Input exceeded ${maxBytes.toLocaleString('en-US')} characters and was truncated to keep the browser responsive.`;
  }

  const lines = boundedText.split(/\r\n|\n|\r/);
  /** @type {Array<ReturnType<typeof checkIdentifier> & { lineNumber: number, isDuplicate: boolean, duplicateOfLine: number | null }>} */
  const results = [];
  /** @type {Map<string, number>} */
  const seen = new Map();

  let blankLines = 0;
  let duplicates = 0;
  let valid = 0;
  let validWithWarnings = 0;
  let invalid = 0;
  let companies = 0;
  let llps = 0;
  let otherIds = 0;

  for (let i = 0; i < lines.length; i += 1) {
    const rawLine = lines[i];
    if (rawLine.replace(/[\u200B\u200C\u200D\uFEFF\u2060]/g, '').trim() === '') {
      blankLines += 1;
      continue;
    }

    if (results.length >= maxLines) {
      truncated = true;
      truncatedMessage = `Only the first ${maxLines.toLocaleString('en-US')} non-blank lines were checked.`;
      break;
    }

    const lineNumber = i + 1;
    const parsed = checkIdentifier(rawLine, options);
    const key = parsed.normalized;
    let isDuplicate = false;
    /** @type {number | null} */
    let duplicateOfLine = null;

    if (key && seen.has(key)) {
      isDuplicate = true;
      duplicateOfLine = seen.get(key) ?? null;
      duplicates += 1;
    } else if (key) {
      seen.set(key, lineNumber);
    }

    if (parsed.status === 'valid') valid += 1;
    else if (parsed.status === 'valid_with_warnings') validWithWarnings += 1;
    else invalid += 1;

    if (parsed.entityType === 'Company') companies += 1;
    else if (parsed.entityType === 'LLP') llps += 1;
    else if (parsed.identifierType in OTHER_ID_MESSAGES) otherIds += 1;

    results.push({
      lineNumber,
      ...parsed,
      isDuplicate,
      duplicateOfLine,
    });
  }

  return {
    results,
    summary: {
      totalLines: lines.length === 1 && lines[0] === '' ? 0 : lines.length,
      checked: results.length,
      blankLines,
      valid,
      validWithWarnings,
      invalid,
      companies,
      llps,
      otherIds,
      duplicates,
      truncated,
      truncatedMessage,
    },
  };
}
