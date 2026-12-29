// @ts-check

const INVISIBLE_CHARS_RE = /[\u200B\u200C\u200D\uFEFF\u2060]/g;
const UNICODE_DASHES_RE = /[\u2010\u2011\u2012\u2013\u2014\u2015\u2212\uFE58\uFE63\uFF0D]/g;
const LEADING_LABEL_RE = /^(CIN|LLPIN)\s*:\s*/i;
const STRAY_SPACES_RE = /[\s\u00A0]+/g;

/**
 * Normalizes a single raw identifier line WITHOUT silently fixing lookalike
 * characters (O/0, I/1) or inserting a missing hyphen in an LLPIN.
 *
 * @param {unknown} rawInput
 * @returns {{ raw: string, normalized: string, adjustments: string[] }}
 */
export function normalizeInput(rawInput) {
  const raw = typeof rawInput === 'string' ? rawInput : String(rawInput ?? '');
  /** @type {string[]} */
  const adjustments = [];
  let value = raw;

  if (INVISIBLE_CHARS_RE.test(value)) {
    INVISIBLE_CHARS_RE.lastIndex = 0;
    value = value.replace(INVISIBLE_CHARS_RE, '');
    adjustments.push('Removed invisible characters');
  }

  const trimmed = value.trim();
  if (trimmed !== value) {
    value = trimmed;
    adjustments.push('Trimmed leading/trailing whitespace');
  }

  const labelMatch = value.match(LEADING_LABEL_RE);
  if (labelMatch) {
    const label = labelMatch[1].toUpperCase();
    value = value.slice(labelMatch[0].length);
    adjustments.push(`Removed leading label "${label}:"`);
  }

  if (UNICODE_DASHES_RE.test(value)) {
    UNICODE_DASHES_RE.lastIndex = 0;
    value = value.replace(UNICODE_DASHES_RE, '-');
    adjustments.push('Converted Unicode dash to standard hyphen (-)');
  }

  if (STRAY_SPACES_RE.test(value)) {
    STRAY_SPACES_RE.lastIndex = 0;
    value = value.replace(STRAY_SPACES_RE, '');
    adjustments.push('Removed stray spaces');
  }

  const upper = value.toUpperCase();
  if (upper !== value) {
    value = upper;
    adjustments.push('Converted to uppercase');
  }

  return { raw, normalized: value, adjustments };
}
