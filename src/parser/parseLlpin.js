// @ts-check

import { findLlpinLookalikes } from './lookalikes.js';
import { FORMAT_ONLY_DISCLAIMER } from './parseCin.js';

export const LLPIN_FIELD_DEFAULTS = Object.freeze({
  listed: 'Not applicable',
  listedReason: 'LLPs do not carry a Listed/Unlisted flag in their LLPIN.',
  state: 'Not encoded',
  stateReason: 'LLPINs are sequential IDs and do not encode the state of registration.',
  year: 'Not encoded',
  yearReason: 'LLPINs are sequential IDs and do not encode the year of incorporation.',
  companyType: 'Limited Liability Partnership (LLP)',
});

/**
 * @typedef {{ severity: 'error' | 'warning' | 'info', field: string, message: string }} Issue
 */

/**
 * Parses and validates a normalized LLPIN candidate.
 * Missing hyphen (e.g., AAB1234) is marked INVALID with a suggested fix (AAB-1234).
 *
 * @param {string} raw
 * @param {string} normalized
 * @param {string[]} adjustments
 */
export function parseLlpin(raw, normalized, adjustments) {
  /** @type {Issue[]} */
  const issues = [];
  /** @type {Set<number>} */
  const errorPositionSet = new Set();
  /** @type {string | null} */
  let suggestedValue = null;
  /** @type {string | null} */
  let llpinPrefix = null;
  /** @type {string | null} */
  let llpinSerial = null;

  // Missing hyphen: 3 letters + 4 digits (e.g., AAB1234) -> INVALID + suggest fix
  if (/^[A-Z]{3}\d{4}$/.test(normalized)) {
    suggestedValue = `${normalized.slice(0, 3)}-${normalized.slice(3)}`;
    issues.push({
      severity: 'error',
      field: 'format',
      message: `Missing hyphen in LLPIN. Expected format AAA-1234 (3 letters, hyphen, 4 digits) — did you mean "${suggestedValue}"?`,
    });
  } else if (/^[A-Z0-9]{3}-[A-Z0-9]{4}$/.test(normalized)) {
    const prefix = normalized.slice(0, 3);
    const serial = normalized.slice(4, 8);
    llpinPrefix = prefix;
    llpinSerial = serial;

    const lookalikes = findLlpinLookalikes(normalized);
    if (lookalikes.issues.length > 0) {
      suggestedValue = lookalikes.suggestedValue;
      for (const issue of lookalikes.issues) {
        errorPositionSet.add(issue.position);
        issues.push({
          severity: 'error',
          field: issue.position <= 3 ? 'llpinPrefix' : 'llpinSerial',
          message: issue.message,
        });
      }
    }

    if (!/^[A-Z]{3}$/.test(prefix)) {
      for (let i = 0; i < 3; i += 1) {
        if (!/[A-Z]/.test(prefix[i])) errorPositionSet.add(i + 1);
      }
      const hasPrefixLookalike = lookalikes.issues.some((x) => x.position <= 3);
      if (!hasPrefixLookalike) {
        issues.push({
          severity: 'error',
          field: 'llpinPrefix',
          message: `LLPIN prefix "${prefix}" at positions 1–3 must be 3 letters (A–Z).`,
        });
      }
    }

    if (!/^\d{4}$/.test(serial)) {
      for (let i = 0; i < 4; i += 1) {
        if (!/\d/.test(serial[i])) errorPositionSet.add(i + 5);
      }
      const hasSerialLookalike = lookalikes.issues.some((x) => x.position >= 5);
      if (!hasSerialLookalike) {
        issues.push({
          severity: 'error',
          field: 'llpinSerial',
          message: `LLPIN serial "${serial}" at positions 5–8 must be 4 digits (0–9).`,
        });
      }
    } else if (serial === '0000') {
      issues.push({
        severity: 'warning',
        field: 'llpinSerial',
        message: 'LLPIN serial number "0000" at positions 5–8 looks like a placeholder.',
      });
    }
  } else {
    const hyphenCount = (normalized.match(/-/g) || []).length;
    if (hyphenCount > 1) {
      for (let i = 0; i < normalized.length; i += 1) {
        if (normalized[i] === '-') errorPositionSet.add(i + 1);
      }
      issues.push({
        severity: 'error',
        field: 'format',
        message: `LLPIN must contain a single hyphen in format AAA-1234 (found ${hyphenCount} hyphens).`,
      });
    } else {
      issues.push({
        severity: 'error',
        field: 'format',
        message: `Invalid LLPIN format "${normalized}". Expected 3 letters, a hyphen, and 4 digits (e.g., AAA-1234).`,
      });
    }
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
    entityType: 'LLP',
    identifierType: 'LLPIN',
    listed: LLPIN_FIELD_DEFAULTS.listed,
    listedReason: LLPIN_FIELD_DEFAULTS.listedReason,
    nicCode: null,
    stateCode: null,
    state: LLPIN_FIELD_DEFAULTS.state,
    stateReason: LLPIN_FIELD_DEFAULTS.stateReason,
    year: LLPIN_FIELD_DEFAULTS.year,
    yearReason: LLPIN_FIELD_DEFAULTS.yearReason,
    companyTypeCode: null,
    companyType: LLPIN_FIELD_DEFAULTS.companyType,
    rocSerial: null,
    llpinPrefix,
    llpinSerial,
    suggestedValue,
    errorPositions,
    issues,
    disclaimer: FORMAT_ONLY_DISCLAIMER,
  };
}
