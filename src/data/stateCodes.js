// @ts-check

/**
 * @typedef {'active' | 'legacy' | 'disputed' | 'alternate' | 'sub-roc'} StateCodeStatus
 * @typedef {{ name: string, status: StateCodeStatus, note?: string }} StateCodeEntry
 */

/**
 * State/UT and split-ROC codes for CIN positions 7-8.
 * Note: Compiled from third-party corporate-registry references and non-MCA
 * government abbreviation lists (not directly verified against a downloadable
 * official mca.gov.in master table or data.gov.in dump).
 *
 * @type {Readonly<Record<string, StateCodeEntry>>}
 */
export const STATE_CODES = Object.freeze({
  AN: { name: 'Andaman and Nicobar Islands', status: 'active' },
  AP: {
    name: 'Andhra Pradesh',
    status: 'active',
    note: 'Pre-2014 registrations in Telangana may also carry AP.',
  },
  AR: { name: 'Arunachal Pradesh', status: 'active' },
  AS: { name: 'Assam', status: 'active' },
  BR: { name: 'Bihar', status: 'active' },
  CH: { name: 'Chandigarh', status: 'active' },
  CT: {
    name: 'Chhattisgarh',
    status: 'disputed',
    note: 'Third-party and VAT tables show both CT and CG for Chhattisgarh.',
  },
  DL: { name: 'Delhi', status: 'active' },
  DN: {
    name: 'Dadra and Nagar Haveli and Daman and Diu',
    status: 'active',
    note: 'Merged Union Territory; DN is predominantly used under ROC Ahmedabad.',
  },
  GA: { name: 'Goa', status: 'active' },
  GJ: { name: 'Gujarat', status: 'active' },
  HP: { name: 'Himachal Pradesh', status: 'active' },
  HR: { name: 'Haryana', status: 'active' },
  JH: { name: 'Jharkhand', status: 'active' },
  JK: { name: 'Jammu and Kashmir', status: 'active' },
  KA: { name: 'Karnataka', status: 'active' },
  KL: { name: 'Kerala', status: 'active' },
  LA: {
    name: 'Ladakh',
    status: 'disputed',
    note: 'Third-party sources disagree between LA and LH for Ladakh; verify on MCA V3.',
  },
  LD: { name: 'Lakshadweep', status: 'active' },
  MH: { name: 'Maharashtra', status: 'active' },
  ML: { name: 'Meghalaya', status: 'active' },
  MN: { name: 'Manipur', status: 'active' },
  MP: { name: 'Madhya Pradesh', status: 'active' },
  MZ: { name: 'Mizoram', status: 'active' },
  NL: { name: 'Nagaland', status: 'active' },
  OD: { name: 'Odisha', status: 'active' },
  PB: { name: 'Punjab', status: 'active' },
  PY: { name: 'Puducherry', status: 'active' },
  RJ: { name: 'Rajasthan', status: 'active' },
  SK: { name: 'Sikkim', status: 'active' },
  TG: {
    name: 'Telangana',
    status: 'disputed',
    note: 'Third-party sources list both TG and TS for Telangana; pre-2014 entities may carry AP.',
  },
  TN: { name: 'Tamil Nadu', status: 'active' },
  TR: { name: 'Tripura', status: 'active' },
  TS: {
    name: 'Telangana',
    status: 'disputed',
    note: 'Third-party sources list both TS and TG for Telangana; pre-2014 entities may carry AP.',
  },
  UP: { name: 'Uttar Pradesh', status: 'active' },
  UT: { name: 'Uttarakhand', status: 'active' },
  WB: { name: 'West Bengal', status: 'active' },

  // Documented legacy, alternate, and regional split-ROC codes (accepted with note)
  BH: {
    name: 'Bihar',
    status: 'legacy',
    note: 'Legacy/VAT-TIN code for Bihar; standard MCA CIN code is BR.',
  },
  CG: {
    name: 'Chhattisgarh',
    status: 'disputed',
    note: 'Common in GST/TIN and some third-party CIN tables; CT also appears for Chhattisgarh.',
  },
  DC: {
    name: 'Delhi (ROC Delhi-II)',
    status: 'sub-roc',
    note: 'Third-party sources report DC as a split-ROC code for Delhi-II; verify on MCA V3.',
  },
  DD: {
    name: 'Daman and Diu (merged UT)',
    status: 'legacy',
    note: 'Historical code prior to merger with Dadra and Nagar Haveli; newer entities typically use DN.',
  },
  DH: {
    name: 'Dadra and Nagar Haveli and Daman and Diu',
    status: 'alternate',
    note: 'Reported inconsistently in third-party tables; DN is predominantly used.',
  },
  LH: {
    name: 'Ladakh',
    status: 'alternate',
    note: 'Third-party alternate code for Ladakh; LA is also reported — verify on MCA V3.',
  },
  ME: {
    name: 'Maharashtra (Nagpur sub-ROC) / legacy Meghalaya VAT code',
    status: 'sub-roc',
    note: 'Ambiguous: third-party sources report ME for ROC Nagpur (Maharashtra), while older VAT/TIN lists use ME for Meghalaya (CIN uses ML). Verify on MCA V3.',
  },
  MI: {
    name: 'Mizoram',
    status: 'legacy',
    note: 'VAT/TIN abbreviation for Mizoram; third-party CIN sources specify MZ.',
  },
  MR: {
    name: 'Maharashtra (ROC Mumbai-II)',
    status: 'sub-roc',
    note: 'Third-party sources report MR as a split-ROC code for Mumbai-II; verify on MCA V3.',
  },
  OR: {
    name: 'Odisha',
    status: 'legacy',
    note: 'Legacy code for Orissa; updated code is OD.',
  },
  PN: {
    name: 'Maharashtra (ROC Pune) / legacy Punjab reference',
    status: 'sub-roc',
    note: 'Ambiguous: reported for ROC Pune (Maharashtra) and in older North/Punjab references. Verify on MCA V3.',
  },
  TZ: {
    name: 'Tamil Nadu (ROC Coimbatore)',
    status: 'sub-roc',
    note: 'Third-party sources report TZ as a split-ROC code for Coimbatore; verify on MCA V3.',
  },
  UR: {
    name: 'Uttarakhand',
    status: 'legacy',
    note: 'Legacy/cross-walk code for Uttarakhand; standard CIN code is UT.',
  },
  UW: {
    name: 'Uttar Pradesh (ROC UP-II / Noida)',
    status: 'sub-roc',
    note: 'Third-party sources report UW as a split-ROC code for Noida (UP-II); verify on MCA V3.',
  },
  WR: {
    name: 'West Bengal (ROC Kolkata-II)',
    status: 'sub-roc',
    note: 'Third-party sources report WR as a split-ROC code for Kolkata-II; verify on MCA V3.',
  },
});

/**
 * Helpful hints for commonly confused non-CIN 2-letter state abbreviations.
 * @type {Readonly<Record<string, string>>}
 */
export const INVALID_STATE_HINTS = Object.freeze({
  UK: 'UK is a GST/ISO abbreviation, not a CIN state code. Did you mean UT (Uttarakhand)?',
  PO: 'PO is not a CIN state code. Did you mean PY (Puducherry)?',
});
