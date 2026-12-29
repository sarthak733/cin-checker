// @ts-check

/**
 * @typedef {{ name: string, canBeListed: boolean, note?: string }} CompanyTypeEntry
 */

/**
 * Company type / ownership codes for CIN positions 13-15.
 * Note: Compiled from third-party corporate-compliance references (not directly
 * verified against a downloadable official mca.gov.in master table).
 *
 * @type {Readonly<Record<string, CompanyTypeEntry>>}
 */
export const COMPANY_TYPES = Object.freeze({
  PTC: { name: 'Private Limited Company', canBeListed: false },
  PLC: { name: 'Public Limited Company', canBeListed: true },
  OPC: { name: 'One Person Company', canBeListed: false },
  GOI: { name: 'Government of India Company', canBeListed: true },
  SGC: { name: 'State Government Company', canBeListed: true },
  NPL: {
    name: 'Not-for-Profit / Section 8 Company',
    canBeListed: true,
    note: 'Licensed charitable/non-profit company (formerly Section 25).',
  },
  FTC: {
    name: 'Subsidiary of a Foreign Company',
    canBeListed: false,
    note: 'Indian-incorporated private subsidiary of a foreign parent.',
  },
  FLC: {
    name: 'Financial Lease Company (Public)',
    canBeListed: true,
    note: 'Public financial leasing classification (distinct from FTC, foreign subsidiary).',
  },
  GAP: {
    name: 'General Association — Public',
    canBeListed: true,
    note: 'Also described as a public company limited by guarantee.',
  },
  GAT: {
    name: 'General Association — Private',
    canBeListed: false,
    note: 'Also described as a private company limited by guarantee.',
  },
  ULL: {
    name: 'Public Company with Unlimited Liability',
    canBeListed: true,
    note: 'Rare structure where member liability is unlimited.',
  },
  ULT: {
    name: 'Private Company with Unlimited Liability',
    canBeListed: false,
    note: 'Rare structure where member liability is unlimited.',
  },
});

/**
 * Helpful hints for commonly mistyped or colloquial invalid 3-letter codes.
 * @type {Readonly<Record<string, string>>}
 */
export const INVALID_COMPANY_TYPE_HINTS = Object.freeze({
  ULC: 'ULC is colloquial shorthand, not a CIN company type code. Official codes are ULL (Public) or ULT (Private).',
  NGA: 'NGA is not an MCA CIN company type code. Section 8 non-profit companies use NPL.',
  PVT: 'PVT is not a valid CIN company type code. Did you mean PTC (Private Limited Company)?',
  LTD: 'LTD is not a valid CIN company type code. Use PTC (Private) or PLC (Public).',
  LLP: 'LLP is not a valid CIN company type code. LLPs use an LLPIN (format AAA-1234), not a CIN.',
  SEC: 'SEC is not a valid CIN company type code. Section 8 non-profit companies use NPL.',
});
