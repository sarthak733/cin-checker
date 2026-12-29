// @ts-check

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import {
  normalizeInput,
  findCinLookalikes,
  findLlpinLookalikes,
  detectIdentifierKind,
  checkIdentifier,
  checkBatch,
  toCsv,
  escapeCsvCell,
  LLPIN_FIELD_DEFAULTS,
  MIN_INCORPORATION_YEAR,
} from '../src/parser/index.js';
import { STATE_CODES } from '../src/data/stateCodes.js';
import { COMPANY_TYPES } from '../src/data/companyTypes.js';

const FIXED_YEAR = 2026;

describe('normalizeInput', () => {
  it('leaves clean uppercase CIN untouched with zero adjustments', () => {
    const res = normalizeInput('L17110MH1973PLC019786');
    assert.equal(res.normalized, 'L17110MH1973PLC019786');
    assert.deepEqual(res.adjustments, []);
  });

  it('trims, uppercases, strips invisible chars, label prefix, stray spaces, and reports each cleanup', () => {
    const res = normalizeInput('\u200B  cin: l17110 mh\u00A01973 plc 019786 \uFEFF');
    assert.equal(res.normalized, 'L17110MH1973PLC019786');
    assert.ok(res.adjustments.includes('Removed invisible characters'));
    assert.ok(res.adjustments.includes('Trimmed leading/trailing whitespace'));
    assert.ok(res.adjustments.includes('Removed leading label "CIN:"'));
    assert.ok(res.adjustments.includes('Removed stray spaces'));
    assert.ok(res.adjustments.includes('Converted to uppercase'));
  });

  it('strips leading LLPIN: label and converts Unicode dashes to ASCII hyphen', () => {
    for (const dash of ['\u2013', '\u2014', '\u2212', '\u2012', '\u2011']) {
      const res = normalizeInput(`llpin: aab${dash}1234`);
      assert.equal(res.normalized, 'AAB-1234');
      assert.ok(res.adjustments.includes('Removed leading label "LLPIN:"'));
      assert.ok(res.adjustments.includes('Converted Unicode dash to standard hyphen (-)'));
      assert.ok(res.adjustments.includes('Converted to uppercase'));
    }
  });

  it('never silently replaces O with 0 or I/l with 1', () => {
    const res = normalizeInput('L17110MH1973PLC01978O');
    assert.equal(res.normalized, 'L17110MH1973PLC01978O');
    const res2 = normalizeInput('U72200KA20l0PTC00000I');
    assert.equal(res2.normalized, 'U72200KA20L0PTC00000I');
  });
});

describe('lookalikes', () => {
  it('detects O/0 and I/L/1 in CIN numeric and alpha slots without mutating', () => {
    const res = findCinLookalikes('L17110M11973PLC01978O');
    assert.equal(res.issues.length, 2);
    assert.equal(res.issues[0].position, 8);
    assert.equal(res.issues[0].suggested, 'I');
    assert.equal(res.issues[1].position, 21);
    assert.equal(res.issues[1].suggested, '0');
    assert.equal(res.suggestedValue, 'L17110MI1973PLC019780');
  });

  it('detects lookalikes in LLPIN prefix and serial slots', () => {
    const res = findLlpinLookalikes('A0B-12O4');
    assert.equal(res.issues.length, 2);
    assert.equal(res.suggestedValue, 'AOB-1204');
  });
});

describe('checkIdentifier — CIN', () => {
  it('parses the brief sample CIN L17110MH1973PLC019786 as valid', () => {
    const res = checkIdentifier('L17110MH1973PLC019786', { currentYear: FIXED_YEAR });
    assert.equal(res.valid, true);
    assert.equal(res.status, 'valid');
    assert.equal(res.entityType, 'Company');
    assert.equal(res.identifierType, 'CIN');
    assert.equal(res.listed, 'Listed');
    assert.equal(res.nicCode, '17110');
    assert.equal(res.stateCode, 'MH');
    assert.equal(res.state, 'Maharashtra');
    assert.equal(res.year, 1973);
    assert.equal(res.companyTypeCode, 'PLC');
    assert.equal(res.companyType, 'Public Limited Company');
    assert.equal(res.rocSerial, '019786');
    assert.match(res.disclaimer, /no check digit/i);
  });

  it('cleans lowercase CIN and reports uppercase adjustment', () => {
    const res = checkIdentifier('l17110mh1973plc019786', { currentYear: FIXED_YEAR });
    assert.equal(res.valid, true);
    assert.equal(res.normalized, 'L17110MH1973PLC019786');
    assert.ok(res.adjustments.includes('Converted to uppercase'));
  });

  it('flags trailing letter O instead of 0, records position 21, and suggests fix without silently mutating', () => {
    const res = checkIdentifier('L17110MH1973PLC01978O', { currentYear: FIXED_YEAR });
    assert.equal(res.valid, false);
    assert.equal(res.normalized, 'L17110MH1973PLC01978O');
    assert.equal(res.suggestedValue, 'L17110MH1973PLC019780');
    assert.deepEqual(res.errorPositions, [21]);
    assert.ok(res.issues.some((i) => i.severity === 'error' && i.message.includes('Position 21')));
  });

  it('reports positions, keeps invalid year visible, and highlights errors on U72200KA2030XYZ000001', () => {
    const res = checkIdentifier('U72200KA2030XYZ000001', { currentYear: FIXED_YEAR });
    assert.equal(res.valid, false);
    assert.equal(res.year, '2030 (invalid)');
    assert.deepEqual(res.errorPositions, [9, 10, 11, 12, 13, 14, 15]);
    assert.ok(res.issues.some((i) => i.field === 'year' && /positions 9–12/.test(i.message) && /future/i.test(i.message)));
    assert.ok(res.issues.some((i) => i.field === 'companyType' && /positions 13–15/.test(i.message) && /XYZ/.test(i.message)));
  });

  it('preserves leading-zero NIC code as string without emitting a per-row NIC info note', () => {
    const res = checkIdentifier('U01631KA2010PTC096843', { currentYear: FIXED_YEAR });
    assert.equal(res.valid, true);
    assert.equal(res.nicCode, '01631');
    assert.equal(res.issues.filter((i) => i.field === 'nicCode' && i.severity === 'info').length, 0);
  });

  it('warns on placeholder NIC 00000 and ROC serial 000000', () => {
    const res = checkIdentifier('U00000MH2020PTC000000', { currentYear: FIXED_YEAR });
    assert.equal(res.valid, true);
    assert.equal(res.status, 'valid_with_warnings');
    assert.ok(res.issues.some((i) => i.severity === 'warning' && i.field === 'nicCode'));
    assert.ok(res.issues.some((i) => i.severity === 'warning' && i.field === 'rocSerial'));
  });

  it('warns on Listed + private company type mismatch (L + PTC / OPC)', () => {
    const ptc = checkIdentifier('L01631KA2010PTC096843', { currentYear: FIXED_YEAR });
    assert.equal(ptc.valid, true);
    assert.equal(ptc.status, 'valid_with_warnings');
    assert.ok(ptc.issues.some((i) => i.severity === 'warning' && /private structure/i.test(i.message)));

    const opc = checkIdentifier('L72200DL2020OPC123456', { currentYear: FIXED_YEAR });
    assert.equal(opc.valid, true);
    assert.equal(opc.status, 'valid_with_warnings');
  });

  it('accepts all documented state codes and attaches notes for non-active codes', () => {
    for (const [code, entry] of Object.entries(STATE_CODES)) {
      const res = checkIdentifier(`U72200${code}2020PTC123456`, { currentYear: FIXED_YEAR });
      assert.equal(res.valid, true, `Expected state code ${code} to be accepted`);
      assert.equal(res.state, entry.name);
      if (entry.status !== 'active') {
        assert.ok(res.stateReason && res.stateReason.length > 0, `Expected note for ${code}`);
      }
    }
  });

  it('rejects unknown state codes with clear reasons and hints for UK / PO', () => {
    const xx = checkIdentifier('U72200XX2020PTC123456', { currentYear: FIXED_YEAR });
    assert.equal(xx.valid, false);
    assert.ok(xx.issues.some((i) => i.field === 'stateCode' && /Unknown state/i.test(i.message)));

    const uk = checkIdentifier('U72200UK2020PTC123456', { currentYear: FIXED_YEAR });
    assert.equal(uk.valid, false);
    assert.deepEqual(uk.errorPositions, [7, 8]);
    assert.ok(uk.issues.some((i) => i.field === 'stateCode' && /positions 7–8/.test(i.message) && /UT \(Uttarakhand\)/.test(i.message)));

    const po = checkIdentifier('U72200PO2020PTC123456', { currentYear: FIXED_YEAR });
    assert.equal(po.valid, false);
    assert.deepEqual(po.errorPositions, [7, 8]);
    assert.ok(po.issues.some((i) => i.field === 'stateCode' && /positions 7–8/.test(i.message) && /PY \(Puducherry\)/.test(i.message)));
  });

  it('accepts all 12 documented company types and hints on ULC, NGA, PVT, LTD, LLP', () => {
    for (const [code, entry] of Object.entries(COMPANY_TYPES)) {
      const res = checkIdentifier(`U72200MH2020${code}123456`, { currentYear: FIXED_YEAR });
      assert.equal(res.valid, true, `Expected company type ${code} to be accepted`);
      assert.equal(res.companyType, entry.name);
    }

    for (const [bad, pattern] of [
      ['ULC', /ULL.*ULT/],
      ['NGA', /NPL/],
      ['PVT', /PTC/],
      ['LTD', /PTC.*PLC/],
      ['LLP', /LLPIN/],
    ]) {
      const res = checkIdentifier(`U72200MH2020${bad}123456`, { currentYear: FIXED_YEAR });
      assert.equal(res.valid, false);
      assert.deepEqual(res.errorPositions, [13, 14, 15]);
      assert.ok(res.issues.some((i) => i.field === 'companyType' && /positions 13–15/.test(i.message) && pattern.test(i.message)));
    }
  });

  it('enforces year bounds: <1850 rejected (assumption labeled), 1850 allowed w/ legacy note, currentYear allowed, currentYear+1 rejected', () => {
    assert.equal(MIN_INCORPORATION_YEAR, 1850);

    const y1849 = checkIdentifier('U72200MH1849PTC123456', { currentYear: FIXED_YEAR });
    assert.equal(y1849.valid, false);
    assert.equal(y1849.year, '1849 (invalid)');
    assert.deepEqual(y1849.errorPositions, [9, 10, 11, 12]);
    assert.ok(y1849.issues.some((i) => i.field === 'year' && /positions 9–12/.test(i.message) && /assumption/i.test(i.message)));

    const yLookalike = checkIdentifier('U72200MH2O20PTC123456', { currentYear: FIXED_YEAR });
    assert.equal(yLookalike.valid, false);
    assert.equal(yLookalike.year, '2O20 (invalid)');
    assert.deepEqual(yLookalike.errorPositions, [10]);

    const y1850 = checkIdentifier('U72200MH1850PTC123456', { currentYear: FIXED_YEAR });
    assert.equal(y1850.valid, true);
    assert.ok(y1850.yearReason && /assumption/i.test(y1850.yearReason));

    const yNow = checkIdentifier(`U72200MH${FIXED_YEAR}PTC123456`, { currentYear: FIXED_YEAR });
    assert.equal(yNow.valid, true);

    const yFuture = checkIdentifier(`U72200MH${FIXED_YEAR + 1}PTC123456`, { currentYear: FIXED_YEAR });
    assert.equal(yFuture.valid, false);
    assert.equal(yFuture.year, `${FIXED_YEAR + 1} (invalid)`);
    assert.deepEqual(yFuture.errorPositions, [9, 10, 11, 12]);
    assert.ok(yFuture.issues.some((i) => i.field === 'year' && /positions 9–12/.test(i.message)));
  });

  it('rejects near-miss CIN lengths (20 and 22 chars) and invalid listing char', () => {
    const c20 = checkIdentifier('L17110MH1973PLC01978', { currentYear: FIXED_YEAR });
    assert.equal(c20.valid, false);
    assert.ok(c20.issues.some((i) => /1 character\(s\) too short/.test(i.message)));

    const c22 = checkIdentifier('L17110MH1973PLC0197860', { currentYear: FIXED_YEAR });
    assert.equal(c22.valid, false);
    assert.ok(c22.issues.some((i) => /1 character\(s\) too long/.test(i.message)));

    const badL = checkIdentifier('F17110MH1973PLC019786', { currentYear: FIXED_YEAR });
    assert.equal(badL.valid, false);
    assert.ok(badL.issues.some((i) => i.field === 'listed'));
  });
});

describe('checkIdentifier — LLPIN', () => {
  it('parses valid LLPIN AAA-1234 with Not applicable / Not encoded labels and reasons', () => {
    const res = checkIdentifier('AAA-1234', { currentYear: FIXED_YEAR });
    assert.equal(res.valid, true);
    assert.equal(res.status, 'valid');
    assert.equal(res.entityType, 'LLP');
    assert.equal(res.identifierType, 'LLPIN');
    assert.equal(res.llpinPrefix, 'AAA');
    assert.equal(res.llpinSerial, '1234');
    assert.equal(res.listed, 'Not applicable');
    assert.equal(res.listedReason, LLPIN_FIELD_DEFAULTS.listedReason);
    assert.equal(res.state, 'Not encoded');
    assert.equal(res.stateReason, LLPIN_FIELD_DEFAULTS.stateReason);
    assert.equal(res.year, 'Not encoded');
    assert.equal(res.yearReason, LLPIN_FIELD_DEFAULTS.yearReason);
  });

  it('marks LLPIN missing hyphen (AAB1234) invalid and suggests AAB-1234', () => {
    const res = checkIdentifier('AAB1234', { currentYear: FIXED_YEAR });
    assert.equal(res.valid, false);
    assert.equal(res.entityType, 'LLP');
    assert.equal(res.suggestedValue, 'AAB-1234');
    assert.equal(res.listed, 'Not applicable');
    assert.equal(res.state, 'Not encoded');
    assert.equal(res.year, 'Not encoded');
    assert.ok(res.issues.some((i) => /Missing hyphen/i.test(i.message)));
  });

  it('converts Unicode dash in LLPIN with notice and accepts it', () => {
    const res = checkIdentifier('ACP\u20130042', { currentYear: FIXED_YEAR });
    assert.equal(res.valid, true);
    assert.equal(res.normalized, 'ACP-0042');
    assert.ok(res.adjustments.some((a) => /Unicode dash/.test(a)));
  });

  it('warns on placeholder serial 0000 and rejects lookalike/wrong-length LLPINs', () => {
    const zero = checkIdentifier('AAA-0000');
    assert.equal(zero.valid, true);
    assert.equal(zero.status, 'valid_with_warnings');

    const lookalike = checkIdentifier('AAB-12O4');
    assert.equal(lookalike.valid, false);
    assert.equal(lookalike.suggestedValue, 'AAB-1204');

    const multiHyphen = checkIdentifier('AA-B-1234');
    assert.equal(multiHyphen.valid, false);
    assert.ok(multiHyphen.issues.some((i) => /single hyphen/i.test(i.message)));

    const badLen = checkIdentifier('AAB-12345');
    assert.equal(badLen.valid, false);
  });
});

describe('non-decoded Indian IDs and robustness', () => {
  it('detects FCRN, GSTIN, PAN, DIN without decoding them', () => {
    assert.equal(detectIdentifierKind('F04662'), 'FCRN');
    assert.equal(detectIdentifierKind('27AAACM1234F1Z5'), 'GSTIN');
    assert.equal(detectIdentifierKind('AAACM1234F'), 'PAN');
    assert.equal(detectIdentifierKind('01234567'), 'DIN');

    for (const [sample, label] of [
      ['F04662', 'FCRN'],
      ['27AAACM1234F1Z5', 'GSTIN'],
      ['AAACM1234F', 'PAN'],
      ['01234567', 'DIN'],
    ]) {
      const res = checkIdentifier(sample);
      assert.equal(res.valid, false);
      assert.equal(res.identifierType, label);
      assert.equal(res.state, null);
      assert.equal(res.year, null);
      assert.match(res.issues[0].message, /not a CIN or LLPIN/i);
    }
  });

  it('handles empty, XSS, SQLi, emoji, and overlong single-line inputs safely', () => {
    assert.equal(checkIdentifier('   ').status, 'empty');
    assert.equal(checkIdentifier('<script>alert(1)</script>').valid, false);
    assert.equal(checkIdentifier("' OR 1=1 --").valid, false);
    assert.equal(checkIdentifier('🏢🇮🇳').valid, false);
    const huge = checkIdentifier('A'.repeat(500));
    assert.equal(huge.valid, false);
    assert.equal(huge.identifierType, 'TOO_LONG');
  });
});

describe('checkBatch', () => {
  it('handles empty input', () => {
    const out = checkBatch('');
    assert.equal(out.results.length, 0);
    assert.equal(out.summary.checked, 0);
  });

  it('skips blank lines, flags duplicates, and summarizes mixed batch', () => {
    const input = [
      'L17110MH1973PLC019786',
      '',
      'AAA-1234',
      '  l17110mh1973plc019786  ',
      'AAB1234',
      '27AAACM1234F1Z5',
      'U72200KA2030XYZ000001',
      'L01631KA2010PTC096843',
    ].join('\n');

    const out = checkBatch(input, { currentYear: FIXED_YEAR });
    assert.equal(out.summary.totalLines, 8);
    assert.equal(out.summary.blankLines, 1);
    assert.equal(out.summary.checked, 7);
    assert.equal(out.summary.duplicates, 1);
    assert.equal(out.summary.valid, 3);
    assert.equal(out.summary.validWithWarnings, 1);
    assert.equal(out.summary.invalid, 3);
    assert.equal(out.summary.companies, 4);
    assert.equal(out.summary.llps, 2);
    assert.equal(out.summary.otherIds, 1);

    const dupRow = out.results.find((r) => r.lineNumber === 4);
    assert.ok(dupRow);
    assert.equal(dupRow.isDuplicate, true);
    assert.equal(dupRow.duplicateOfLine, 1);
  });

  it('caps line count cleanly on very long batches', () => {
    const input = Array.from({ length: 12 }, () => 'AAA-1234').join('\n');
    const out = checkBatch(input, { maxLines: 5 });
    assert.equal(out.results.length, 5);
    assert.equal(out.summary.truncated, true);
    assert.match(out.summary.truncatedMessage ?? '', /first 5/);
  });
});

describe('toCsv', () => {
  it('escapes quotes/commas and neutralizes Excel formula injection', () => {
    assert.equal(escapeCsvCell('hello, "world"'), '"hello, ""world"""');
    assert.equal(escapeCsvCell('=CMD|"/C calc"!A0'), '"\'=CMD|""/C calc""!A0"');
    assert.equal(escapeCsvCell('+1+1'), "'+1+1");
    assert.equal(escapeCsvCell('-1+1'), "'-1+1");
    assert.equal(escapeCsvCell('@SUM(1+1)'), "'@SUM(1+1)");

    const out = checkBatch('L17110MH1973PLC019786\nAAA-1234\n=1+1', { currentYear: FIXED_YEAR });
    const csv = toCsv(out.results);
    const lines = csv.split('\r\n');
    assert.equal(lines.length, 4);
    assert.match(lines[1], /L17110MH1973PLC019786/);
    assert.match(lines[2], /Not applicable/);
    assert.match(lines[2], /Not encoded/);
    assert.match(lines[3], /'=1\+1/);
  });
});
