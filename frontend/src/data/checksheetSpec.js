/**
 * checksheetSpec.js - FORM DETAILS AND DEFAULT SPEC (FR-QM-016(c) rev 5)
 *
 * Fixed form facts (company, form number, effective date, revision history), limits (max 140 pieces,
 * 20 per row, 10 visual checkpoints, 8 dimensions) and DEFAULT_SPEC for PAD 4 FELT (HEV).
 * NOTE: the printed weight limits (0.018 - 0.218) do not match "0.118kg +/- 10%" (0.106 - 0.130).
 * They are kept as printed. Confirm, then correct in Catalog.
 */
/* Static form metadata, revision history, limits, and default spec for FR-QM-016(c) rev 5 */

export const FORM_INFO = {
  company: 'Sugihara Grand Industries Sdn. Bhd.',
  formNo: 'FR-QM-016(c) rev 5',
  title: ['INCOMING MATERIAL TEST', 'INSPECTION REPORT'],
  subtitle: 'CHILDPART',
  effectiveDate: '07/10/2026',
};

export const REVISIONS = [
  { no: 4 },
  { no: 3 },
  { no: 2 },
  { no: 1 },
  { no: 0, date: '07.10.2026', content: 'New Establish', preparedBy: 'Zulfikri', approvedBy: 'Afida' },
];

export const MAX_PIECES = 140;
export const PIECES_PER_ROW = 20;
export const MAX_VISUAL = 10; // a to j on the form
export const MAX_DIMS = 8;

// Standard template taken from the PAD 4, FELT (HEV) checksheet.
// NOTE: the printed weight limits (0.018 - 0.218) do not match "0.118kg +/- 10%" (0.106 - 0.130).
// They are kept as printed. Confirm them, then correct them in Catalog.
export const DEFAULT_SPEC = {
  aql: '1.5',
  eciNumber: '-',
  eciDate: '-',
  visual: [
    { id: 'a', spec: 'No Torn (ID-011)', short: 'Torn' },
    { id: 'b', spec: 'No Dirty (ID-012)', short: 'Dirty' },
    { id: 'c', spec: 'No Loose/ fluffy (ID-006)', short: 'Loose / fluffy' },
    { id: 'd', spec: 'No Uneven (ID-039)', short: 'Uneven' },
  ],
  dims: [
    { key: 'length', name: 'Length', unit: 'mm', nominal: '465mm ± 3mm', min: 462, max: 468, tool: 'Measuring Tape' },
    { key: 'width', name: 'Width', unit: 'mm', nominal: '72mm ± 3mm', min: 69, max: 75, tool: 'Measuring Tape' },
    { key: 'thickness', name: 'Thickness', unit: 'mm', nominal: '16mm ± 3mm', min: 13, max: 19, tool: 'Caliper / Steel Ruler' },
    { key: 'weight', name: 'Part Weight', unit: 'kg', nominal: '0.118kg ± 10%', min: 0.018, max: 0.218, tool: 'Weighing Scale' },
  ],
};
