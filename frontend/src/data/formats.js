/**
 * formats.js - THE THREE CHECKSHEET FORMATS (copied from your CHECKSHEET.xlsx)
 *
 *   backing    FR-QM-016(a) rev 5   Backing material
 *   fiber      FR-QM-016(b) rev 5   Fibre
 *   childpart  FR-QM-016(c) rev 5   Child part (the original form, PAD 4 FELT)
 *
 * Each catalog part picks one format. A format decides:
 *   - the title, form number, effective date and revision table printed at the top,
 *   - the LAYOUT of the printed form (see "layout" below), taken from the paper form,
 *   - the starter checkpoints and dimensions a new part begins with (editable in Catalog > Checksheet specs).
 *
 * layout:
 *   sketch       'top'  = "Sketch / Illustration / Detail" box above the visual table (child part)
 *                'side' = sketch box left of the visual table, checkpoints a-j in ONE column (backing material)
 *                'none' = no sketch box (fibre)
 *   visualCols   2 = checkpoints a-e | f-j side by side, 1 = a-j in one column
 *   pieceRows    rows of 20 pieces printed on the form (child 7 = 140, backing 3 = 60, fibre 1 = 20).
 *                A bigger AQL sample simply adds rows.
 *   orientation  'portrait' (child part) or 'landscape' (fibre, backing material): printed on A4 landscape, blocks side by side
 *   dimensional  false = no dimensional section at all (backing material: appearance only)
 *   apprGrid     true = appearance grid (checkpoint / specification / tools, boxes 1-15 marked OK or NG) under the visual table (backing)
 *   maxDims      dimension rows the paper form has (child 4, fibre 2, backing 1)
 *   order        'vis-pieces-dims' = visual, piece checklist, dimensions (child, fibre)
 *                'vis-dims-pieces' = visual, dimensions, piece checklist (backing, as on the paper form)
 *   dimJudgeLabel / visJudgeLabel   the wording printed beside the two judgement boxes
 *
 * Parts saved before formats existed use "childpart". The starter checkpoints for fibre and backing come from the
 * defect list written beside your forms (ID-011 Torn, ID-012 Dirty, ID-013 ... ID-058 Missing). Limits of the
 * dimensions are left empty (0 to 0) because they belong to each part: set them in Catalog.
 */
import { DEFAULT_SPEC, FORM_INFO, REVISIONS } from './checksheetSpec';

export const FORMAT_KEYS = ['childpart', 'backing', 'fiber'];
export const DEFAULT_FORMAT = 'childpart';

const TITLE = ['INCOMING MATERIAL TEST', 'INSPECTION REPORT'];
const BLANK_REVISIONS = [{ no: 4 }, { no: 3 }, { no: 2 }, { no: 1 }, { no: 0 }];
const EFFECTIVE = '07/10/2026';

export const FORMATS = {
  childpart: {
    label: 'Child part',
    hint: 'FR-QM-016(c) rev 5',
    company: FORM_INFO.company,
    formNo: FORM_INFO.formNo,
    title: FORM_INFO.title,
    subtitle: FORM_INFO.subtitle,
    effectiveDate: FORM_INFO.effectiveDate,
    revisions: REVISIONS,
    layout: {
      orientation: 'portrait', sketch: 'top', visualCols: 2, pieceRows: 7, maxDims: 4, order: 'vis-pieces-dims',
      visJudgeLabel: 'Overall Visual Judgement (OK/NG)', dimJudgeLabel: 'Overall Dimensional Judgement (OK/NG)',
    },
    spec: DEFAULT_SPEC,
  },
  backing: {
    label: 'Backing material',
    hint: 'FR-QM-016(a) rev 5',
    company: FORM_INFO.company,
    formNo: 'FR-QM-016(a) rev 5',
    title: TITLE,
    subtitle: 'BACKING MATERIAL',
    effectiveDate: EFFECTIVE,
    revisions: BLANK_REVISIONS,
    layout: {
      orientation: 'landscape', dimensional: false, apprGrid: true, maxAppr: 6, sketch: 'side', visualCols: 1, pieceRows: 3, maxDims: 0, order: 'vis-dims-pieces',
      visJudgeLabel: 'Overall Visual Judgement (OK/NG)', dimJudgeLabel: 'Judgement (OK/NG)',
    },
    spec: {
      aql: '1.5', eciNumber: '-', eciDate: '-',
      visual: [
        { id: 'a', spec: 'No Dirty (ID-012)', short: 'Dirty' },
        { id: 'b', spec: 'No Missing (ID-058)', short: 'Missing' },
      ],
      dims: [],   // backing material is checked by appearance only: no dimensional section
      appr: [],   // appearance grid under the visual table (set in Catalog): { checkpoint, spec, tool }
    },
  },
  fiber: {
    label: 'Fibre',
    hint: 'FR-QM-016(b) rev 5',
    company: FORM_INFO.company,
    formNo: 'FR-QM-016(b) rev 5',
    title: TITLE,
    subtitle: 'FIBRE',
    effectiveDate: EFFECTIVE,
    revisions: BLANK_REVISIONS,
    layout: {
      orientation: 'landscape', sketch: 'none', visualCols: 2, pieceRows: 1, maxDims: 2, order: 'vis-pieces-dims',
      visJudgeLabel: 'Overall Visual Judgement (OK/NG)', dimJudgeLabel: 'Overall Dimensional Judgement (OK/NG)',
    },
    spec: {
      aql: '1.5', eciNumber: '-', eciDate: '-',
      visual: [
        { id: 'a', spec: 'No Colour Variance (ID-013)', short: 'Colour variance' },
        { id: 'b', spec: 'No Fiber Mixed Colour (ID-014)', short: 'Mixed colour' },
        { id: 'c', spec: 'No Fiber Not Cut (ID-015)', short: 'Not cut' },
        { id: 'd', spec: 'No Fiber Melt (ID-017)', short: 'Melt' },
        { id: 'e', spec: 'No Foreign Particle (ID-054)', short: 'Foreign particle' },
        { id: 'f', spec: 'No Lump (ID-056)', short: 'Lump' },
        { id: 'g', spec: 'No Torn (ID-011)', short: 'Torn' },
        { id: 'h', spec: 'No Dirty (ID-012)', short: 'Dirty' },
        { id: 'i', spec: 'No Missing (ID-058)', short: 'Missing' },
      ],
      dims: [
        { key: 'dim1', name: 'Dimension 1', unit: 'mm', nominal: '', min: 0, max: 0, tool: '' },
      ],
    },
  },
};

export const formatOf = (spec) => FORMATS[spec?.format] || FORMATS[DEFAULT_FORMAT];
export const hasDims = (specOrKey) => layoutOf(typeof specOrKey === 'string' ? { format: specOrKey } : specOrKey).dimensional !== false;
export const hasAppr = (specOrKey) => layoutOf(typeof specOrKey === 'string' ? { format: specOrKey } : specOrKey).apprGrid === true;
export const layoutOf = (spec) => formatOf(spec).layout;
// the format key for a spec (or a format name), falling back to child part
export const formatKeyOf = (specOrKey) => {
  const k = typeof specOrKey === 'string' ? specOrKey : specOrKey?.format;
  return FORMATS[k] ? k : DEFAULT_FORMAT;
};
// a fresh copy of a format's starter spec, stamped with the format key
export const starterSpec = (format) => ({ ...JSON.parse(JSON.stringify((FORMATS[format] || FORMATS[DEFAULT_FORMAT]).spec)), format: formatKeyOf(format) });
