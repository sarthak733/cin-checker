// @ts-check

const CSV_HEADERS = [
  'Line',
  'Input',
  'Normalized',
  'Valid',
  'Status',
  'Entity Type',
  'Identifier Type',
  'Listed',
  'Listed Reason',
  'NIC Code',
  'State Code',
  'State',
  'State Note',
  'Year',
  'Year Note',
  'Company Type Code',
  'Company Type',
  'ROC Serial',
  'LLPIN Prefix',
  'LLPIN Serial',
  'Duplicate',
  'Cleaned Adjustments',
  'Suggested Fix',
  'Issues',
];

const FORMULA_PREFIX_RE = /^[=+\-@\t\r]/;

/**
 * Escapes a single value for RFC 4180 CSV and neutralizes Excel formula injection.
 *
 * @param {unknown} value
 * @returns {string}
 */
export function escapeCsvCell(value) {
  let str = value == null ? '' : String(value);
  if (FORMULA_PREFIX_RE.test(str)) {
    str = `'${str}`;
  }
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Converts batch check results into a formula-injection-safe CSV string.
 *
 * @param {ReturnType<typeof import('./checkBatch.js').checkBatch>['results']} results
 * @returns {string}
 */
export function toCsv(results) {
  const rows = [CSV_HEADERS.map(escapeCsvCell).join(',')];

  for (const r of results) {
    const issueText = r.issues.map((i) => `[${i.severity.toUpperCase()}] ${i.message}`).join(' | ');
    const duplicateText = r.isDuplicate ? `Yes (same as line ${r.duplicateOfLine})` : 'No';
    rows.push(
      [
        r.lineNumber,
        r.input,
        r.normalized,
        r.valid ? 'Yes' : 'No',
        r.status,
        r.entityType ?? '',
        r.identifierType ?? '',
        r.listed ?? '',
        r.listedReason ?? '',
        r.nicCode ?? '',
        r.stateCode ?? '',
        r.state ?? '',
        r.stateReason ?? '',
        r.year ?? '',
        r.yearReason ?? '',
        r.companyTypeCode ?? '',
        r.companyType ?? '',
        r.rocSerial ?? '',
        r.llpinPrefix ?? '',
        r.llpinSerial ?? '',
        duplicateText,
        r.adjustments.join('; '),
        r.suggestedValue ?? '',
        issueText,
      ]
        .map(escapeCsvCell)
        .join(','),
    );
  }

  return rows.join('\r\n');
}
