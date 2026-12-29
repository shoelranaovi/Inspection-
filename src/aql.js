// ISO 2859-1 / ANSI Z1.4: single sampling, normal inspection, General Level II.
export const MAJOR_AQLS = ['1.5', '2.5'];
export const MINOR_AQL = '4.0';

const LOTS = [[8, 'A'], [15, 'B'], [25, 'C'], [50, 'D'], [90, 'E'], [150, 'F'], [280, 'G'], [500, 'H'], [1200, 'J'], [3200, 'K'], [10000, 'L'], [35000, 'M'], [150000, 'N'], [500000, 'P'], [Infinity, 'Q']];
const CODES = 'ABCDEFGHJKLMNPQ';
const SIZE = [2, 3, 5, 8, 13, 20, 32, 50, 80, 125, 200, 315, 500, 800, 1250];
const AC = [1, 2, 3, 5, 7, 10, 14, 21];
// Each AQL: the letter that accepts 0. Below it the table's arrows lead back to that letter.
const ZERO = { '1.5': 'D', '2.5': 'C', '4.0': 'B' };

function plan(code, aql) {
  const zero = CODES.indexOf(ZERO[aql]);
  let step = CODES.indexOf(code) - zero; // rows below the Ac 0 row
  if (step <= 1) step = 0;               // arrow up to Ac 0
  else if (step === 2) step = 3;         // arrow down to Ac 1
  step = Math.min(step, AC.length + 2);  // end of table: arrow up to Ac 21
  return { n: SIZE[zero + step], ac: step ? AC[step - 3] : 0 };
}

export const lotSize = (r) => Number(String(r.shipQty || r.orderQty || '').match(/\d[\d,]*/)?.[0].replace(/,/g, '') || 0);

export function aqlPlan(r) {
  const lot = lotSize(r);
  if (!r.majorAql || lot < 2) return null;
  const code = LOTS.find(([max]) => lot <= max)[1];
  const cap = (p) => ({ ...p, n: Math.min(p.n, lot), re: p.ac + 1 });
  const major = cap(plan(code, r.majorAql)), minor = cap(plan(code, MINOR_AQL));
  return { lot, code, major, minor, sample: Math.max(major.n, minor.n) };
}

// Fills the limit fields that the printed report already uses.
export function withAql(r) {
  if (!r.majorAql) return r;
  const p = aqlPlan(r);
  return {
    ...r,
    aqlStandard: `${r.majorAql} / ${MINOR_AQL}  Level II`,
    majorLimit: p ? String(p.major.ac) : '',
    minorLimit: p ? String(p.minor.ac) : '',
    sampleSize: p ? String(p.sample) : '',
  };
}

export const total = (r, k) => r.defects.reduce((n, d) => n + Number(d[k] || 0), 0);
