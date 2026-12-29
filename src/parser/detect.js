// @ts-check

export const MAX_LINE_LENGTH = 200;

const GSTIN_RE = /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;
const PAN_RE = /^[A-Z]{5}\d{4}[A-Z]$/;
const DIN_RE = /^\d{8}$/;
const FCRN_RE = /^F\d{5,6}$/;
const LLPIN_HYPHEN_RE = /^[A-Z0-9]{2,5}-+[A-Z0-9-]{2,6}$/;
const LLPIN_MISSING_HYPHEN_RE = /^[A-Z]{3}\d{4}$/;

/**
 * @typedef {'EMPTY' | 'TOO_LONG' | 'CIN' | 'LLPIN' | 'GSTIN' | 'PAN' | 'DIN' | 'FCRN' | 'UNKNOWN'} DetectedKind
 */

/**
 * Classifies a normalized identifier string.
 * Non-CIN/LLPIN Indian identifiers (FCRN, GSTIN, PAN, DIN) are detected only
 * and never decoded.
 *
 * @param {string} normalized
 * @returns {DetectedKind}
 */
export function detectIdentifierKind(normalized) {
  if (normalized.length === 0) return 'EMPTY';
  if (normalized.length > MAX_LINE_LENGTH) return 'TOO_LONG';

  // Exact 21-char unhyphenated string: parse as CIN so every segment issue is reported
  if (normalized.length === 21 && !normalized.includes('-')) return 'CIN';

  // Missing hyphen LLPIN (e.g., AAB1234)
  if (LLPIN_MISSING_HYPHEN_RE.test(normalized)) return 'LLPIN';

  // Hyphenated LLPIN or near-miss (e.g., AAA-1234, AA-1234, AAB-12345, AAB--1234)
  if (LLPIN_HYPHEN_RE.test(normalized)) return 'LLPIN';

  // Detect other common Indian business IDs without decoding them
  if (GSTIN_RE.test(normalized)) return 'GSTIN';
  if (PAN_RE.test(normalized)) return 'PAN';
  if (DIN_RE.test(normalized)) return 'DIN';
  if (FCRN_RE.test(normalized)) return 'FCRN';

  // Near-miss CIN lengths starting with L or U (e.g., 19-23 chars, missing/extra digit)
  if (!normalized.includes('-') && /^[LU]/.test(normalized) && normalized.length >= 18 && normalized.length <= 24) {
    return 'CIN';
  }

  return 'UNKNOWN';
}
