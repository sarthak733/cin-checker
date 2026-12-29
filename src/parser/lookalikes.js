// @ts-check

/**
 * @typedef {{ position: number, found: string, suggested: string, message: string }} LookalikeIssue
 * @typedef {{ issues: LookalikeIssue[], suggestedValue: string | null }} LookalikeResult
 */

/** @type {Readonly<Record<string, string>>} */
const LETTER_TO_DIGIT = Object.freeze({ O: '0', I: '1', L: '1' });
/** @type {Readonly<Record<string, string>>} */
const DIGIT_TO_LETTER = Object.freeze({ 0: 'O', 1: 'I' });

/**
 * Detects lookalike characters in fixed slots WITHOUT modifying input.
 *
 * @param {string} value
 * @param {Array<{ start: number, end: number, expect: 'digit' | 'letter' }>} slots
 * @returns {LookalikeResult}
 */
function findLookalikes(value, slots) {
  /** @type {LookalikeIssue[]} */
  const issues = [];
  const chars = value.split('');

  for (const slot of slots) {
    for (let i = slot.start; i < slot.end; i += 1) {
      const ch = chars[i];
      if (slot.expect === 'digit' && ch in LETTER_TO_DIGIT) {
        const suggested = LETTER_TO_DIGIT[ch];
        chars[i] = suggested;
        issues.push({
          position: i + 1,
          found: ch,
          suggested,
          message: `Position ${i + 1} has letter "${ch}" where a digit is expected — did you mean "${suggested}"?`,
        });
      } else if (slot.expect === 'letter' && ch in DIGIT_TO_LETTER) {
        const suggested = DIGIT_TO_LETTER[ch];
        chars[i] = suggested;
        issues.push({
          position: i + 1,
          found: ch,
          suggested,
          message: `Position ${i + 1} has digit "${ch}" where a letter is expected — did you mean "${suggested}"?`,
        });
      }
    }
  }

  return {
    issues,
    suggestedValue: issues.length > 0 ? chars.join('') : null,
  };
}

/**
 * Checks a 21-character CIN candidate for O/0 and I/L/1 lookalike mistakes.
 *
 * @param {string} value
 * @returns {LookalikeResult}
 */
export function findCinLookalikes(value) {
  if (value.length !== 21) {
    return { issues: [], suggestedValue: null };
  }
  return findLookalikes(value, [
    { start: 1, end: 6, expect: 'digit' },
    { start: 6, end: 8, expect: 'letter' },
    { start: 8, end: 12, expect: 'digit' },
    { start: 12, end: 15, expect: 'letter' },
    { start: 15, end: 21, expect: 'digit' },
  ]);
}

/**
 * Checks an 8-character hyphenated LLPIN candidate (XXX-XXXX) for lookalikes.
 *
 * @param {string} value
 * @returns {LookalikeResult}
 */
export function findLlpinLookalikes(value) {
  if (value.length !== 8 || value[3] !== '-') {
    return { issues: [], suggestedValue: null };
  }
  return findLookalikes(value, [
    { start: 0, end: 3, expect: 'letter' },
    { start: 4, end: 8, expect: 'digit' },
  ]);
}
