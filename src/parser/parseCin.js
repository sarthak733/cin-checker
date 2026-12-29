// @ts-check

import { STATE_CODES, INVALID_STATE_HINTS } from '../data/stateCodes.js';
import { COMPANY_TYPES, INVALID_COMPANY_TYPE_HINTS } from '../data/companyTypes.js';
import { findCinLookalikes } from './lookalikes.js';

export const MIN_INCORPORATION_YEAR = 1850;
export const FORMAT_ONLY_DISCLAIMER =
  'Format check only — CIN and LLPIN have no check digit. Verify live registration status on mca.gov.in.';

/**
 * @typedef {{ severity: 'error' | 'warning' | 'info', field: string, message: string }} Issue
 */

/**
 * Parses and validates a normalized CIN candidate.
 *
 * @param {string} raw
 * @param {string} normalized
 * @param {string[]} adjustments
 * @param {{ currentYear?: number }} [options]
 */
export function parseCin(raw, normalized, adjustments, options = {}) {
  const currentYear = options.currentYear ?? new Date().getFullYear();
  /** @type {Issue[]} */
  const issues = [];

  if (normalized.length !== 21) {
    const diff = normalized.length - 21;
    const detail = diff < 0 ? `${Math.abs(diff)} character(s) too short` : `${diff} character(s) too long`;
    issues.push({
      severity: 'error',
      field: 'length',
      message: `CIN must be exactly 21 characters (got ${normalized.length}, ${detail}).`,
    });
    return {
      input: raw,
      normalized,
      adjustments,
      valid: false,
      status: 'invalid',
      entityType: 'Company',
      identifierType: 'CIN',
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
      issues,
      disclaimer: FORMAT_ONLY_DISCLAIMER,
    };
  }

  const listingChar = normalized.slice(0, 1);
  const nicCode = normalized.slice(1, 6);
  const stateCode = normalized.slice(6, 8);
  const yearStr = normalized.slice(8, 12);
  const companyTypeCode = normalized.slice(12, 15);
  const rocSerial = normalized.slice(15, 21);

  // Track 1-based character positions to highlight directly in the UI
  /** @type {Set<number>} */
  const errorPositionSet = new Set();
  const markRange = (/** @type {number} */ start, /** @type {number} */ end) => {
    for (let pos = start; pos <= end; pos += 1) {
      errorPositionSet.add(pos);
    }
  };

  const lookalikes = findCinLookalikes(normalized);
  for (const issue of lookalikes.issues) {
    errorPositionSet.add(issue.position);
    const field =
      issue.position >= 2 && issue.position <= 6
        ? 'nicCode'
        : issue.position >= 7 && issue.position <= 8
          ? 'stateCode'
          : issue.position >= 9 && issue.position <= 12
            ? 'year'
            : issue.position >= 13 && issue.position <= 15
              ? 'companyType'
              : 'rocSerial';
    issues.push({ severity: 'error', field, message: issue.message });
  }

  // 1. Listing status (position 1)
  /** @type {string | null} */
  let listed = null;
  if (listingChar === 'L') {
    listed = 'Listed';
  } else if (listingChar === 'U') {
    listed = 'Unlisted';
  } else {
    listed = 'Invalid';
    errorPositionSet.add(1);
    issues.push({
      severity: 'error',
      field: 'listed',
      message: `Listing status "${listingChar}" at position 1 is invalid. Expected L (Listed) or U (Unlisted).`,
    });
  }

  // 2. NIC 5-digit industry code (positions 2-6) — format only, no bundled lookup tables.
  // NIC 2004 vs NIC 2008 caveat is explained once in the UI help section (not per row).
  if (!/^\d{5}$/.test(nicCode)) {
    const hasLookalike = lookalikes.issues.some((x) => x.position >= 2 && x.position <= 6);
    if (!hasLookalike) {
      markRange(2, 6);
      issues.push({
        severity: 'error',
        field: 'nicCode',
        message: `Industry (NIC) code "${nicCode}" at positions 2–6 must be 5 digits.`,
      });
    }
  } else if (nicCode === '00000') {
    issues.push({
      severity: 'warning',
      field: 'nicCode',
      message: 'NIC code "00000" at positions 2–6 is unusual and may be a placeholder.',
    });
  }

  // 3. State / ROC code (positions 7-8)
  /** @type {string | null} */
  let state = null;
  /** @type {string | null} */
  let stateReason = null;
  if (!/^[A-Z]{2}$/.test(stateCode)) {
    const hasLookalike = lookalikes.issues.some((x) => x.position >= 7 && x.position <= 8);
    if (!hasLookalike) {
      markRange(7, 8);
      issues.push({
        severity: 'error',
        field: 'stateCode',
        message: `State code "${stateCode}" at positions 7–8 must be 2 letters.`,
      });
    }
  } else if (stateCode in STATE_CODES) {
    const entry = STATE_CODES[stateCode];
    state = entry.name;
    if (entry.status !== 'active') {
      const note = entry.note ?? `Documented ${entry.status} code for ${entry.name}.`;
      stateReason = note;
      issues.push({
        severity: 'info',
        field: 'stateCode',
        message: `State/ROC code "${stateCode}" at positions 7–8 (${entry.name}) — ${note}`,
      });
    } else if (entry.note) {
      stateReason = entry.note;
      issues.push({
        severity: 'info',
        field: 'stateCode',
        message: entry.note,
      });
    }
  } else {
    markRange(7, 8);
    const hint = INVALID_STATE_HINTS[stateCode];
    issues.push({
      severity: 'error',
      field: 'stateCode',
      message: hint
        ? `Invalid state/ROC code "${stateCode}" at positions 7–8. ${hint}`
        : `Unknown state/ROC code "${stateCode}" at positions 7–8.`,
    });
  }

  // 4. Year of incorporation (positions 9-12) — keep invalid years visible, e.g. "2030 (invalid)"
  /** @type {number | string | null} */
  let year = null;
  /** @type {string | null} */
  let yearReason = null;
  if (!/^\d{4}$/.test(yearStr)) {
    year = `${yearStr} (invalid)`;
    const hasLookalike = lookalikes.issues.some((x) => x.position >= 9 && x.position <= 12);
    if (!hasLookalike) {
      markRange(9, 12);
      issues.push({
        severity: 'error',
        field: 'year',
        message: `Year of incorporation "${yearStr}" at positions 9–12 must be 4 digits.`,
      });
    }
  } else {
    const parsedYear = Number(yearStr);
    if (parsedYear < MIN_INCORPORATION_YEAR) {
      year = `${yearStr} (invalid)`;
      markRange(9, 12);
      issues.push({
        severity: 'error',
        field: 'year',
        message: `Year ${parsedYear} at positions 9–12 is before ${MIN_INCORPORATION_YEAR} (lower limit is our assumption — earliest official MCA year is unverified).`,
      });
    } else if (parsedYear > currentYear) {
      year = `${yearStr} (invalid)`;
      markRange(9, 12);
      issues.push({
        severity: 'error',
        field: 'year',
        message: `Year ${parsedYear} at positions 9–12 is in the future (after ${currentYear}).`,
      });
    } else {
      year = parsedYear;
      if (parsedYear < 1956) {
        yearReason = 'Pre-1956 legacy incorporation (1850 lower limit is our assumption).';
        issues.push({
          severity: 'info',
          field: 'year',
          message: `Year ${parsedYear} at positions 9–12 precedes the Companies Act, 1956 (note: 1850 lower limit is our assumption).`,
        });
      }
    }
  }

  // 5. Company type code (positions 13-15)
  /** @type {string | null} */
  let companyType = null;
  if (!/^[A-Z]{3}$/.test(companyTypeCode)) {
    const hasLookalike = lookalikes.issues.some((x) => x.position >= 13 && x.position <= 15);
    if (!hasLookalike) {
      markRange(13, 15);
      issues.push({
        severity: 'error',
        field: 'companyType',
        message: `Company type code "${companyTypeCode}" at positions 13–15 must be 3 letters.`,
      });
    }
  } else if (companyTypeCode in COMPANY_TYPES) {
    const entry = COMPANY_TYPES[companyTypeCode];
    companyType = entry.name;
    if (entry.note) {
      issues.push({
        severity: 'info',
        field: 'companyType',
        message: `${companyTypeCode}: ${entry.note}`,
      });
    }
    if (listingChar === 'L' && !entry.canBeListed) {
      issues.push({
        severity: 'warning',
        field: 'listed',
        message: `Company type "${companyTypeCode}" at positions 13–15 (${entry.name}) is a private structure, so listing status "L" (Listed) at position 1 is unusual — verify the first character or company type.`,
      });
    }
  } else {
    markRange(13, 15);
    const hint = INVALID_COMPANY_TYPE_HINTS[companyTypeCode];
    issues.push({
      severity: 'error',
      field: 'companyType',
      message: hint
        ? `Invalid company type code "${companyTypeCode}" at positions 13–15. ${hint}`
        : `Unknown company type code "${companyTypeCode}" at positions 13–15.`,
    });
  }

  // 6. ROC registration serial number (positions 16-21)
  if (!/^\d{6}$/.test(rocSerial)) {
    const hasLookalike = lookalikes.issues.some((x) => x.position >= 16 && x.position <= 21);
    if (!hasLookalike) {
      markRange(16, 21);
      issues.push({
        severity: 'error',
        field: 'rocSerial',
        message: `ROC serial number "${rocSerial}" at positions 16–21 must be 6 digits.`,
      });
    }
  } else if (rocSerial === '000000') {
    issues.push({
      severity: 'warning',
      field: 'rocSerial',
      message: 'ROC serial number "000000" at positions 16–21 looks like a placeholder.',
    });
  }

  const hasErrors = issues.some((i) => i.severity === 'error');
  const hasWarnings = issues.some((i) => i.severity === 'warning');
  const errorPositions = Array.from(errorPositionSet).sort((a, b) => a - b);

  return {
    input: raw,
    normalized,
    adjustments,
    valid: !hasErrors,
    status: hasErrors ? 'invalid' : hasWarnings ? 'valid_with_warnings' : 'valid',
    entityType: 'Company',
    identifierType: 'CIN',
    listed,
    listedReason: null,
    nicCode,
    stateCode,
    state,
    stateReason,
    year,
    yearReason,
    companyTypeCode,
    companyType,
    rocSerial,
    llpinPrefix: null,
    llpinSerial: null,
    suggestedValue: lookalikes.suggestedValue,
    errorPositions,
    issues,
    disclaimer: FORMAT_ONLY_DISCLAIMER,
  };
}
