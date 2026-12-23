/**
 * ChecksheetForm.jsx - THE PRINTED FORM (all three formats)
 *
 * Draws the A4 "Incoming Material Test Inspection Report" so it looks like the paper form. This is what gets
 * printed or saved as PDF. Print styles are in styles/index.css.
 *
 * One component draws all three forms. What differs (title, form number, revision table, where the sketch box
 * sits, one or two columns of checkpoints, how many rows of pieces, order of the blocks) comes from the format
 * in data/formats.js, so a new format needs no change here.
 */
import { Fragment } from 'react';
import { useAuth } from '../api/authContext';
import { formatOf } from '../data/formats';
import { FormPhotos, h } from '../extras';
import { MAX_PIECES, PIECES_PER_ROW, computeDim, computeVisual, fmtFormDate } from '../lib/checksheet';
import { JudgeBadge } from './ui';
import '../styles/checksheet.css';

function SamplingBar({ standard, aql, lot, plan }) {
  return (
    <div className="samp">
      <span className="samp-cell"><b>Sampling Standard</b></span>
      <span className="samp-cell blue"><b>{standard}</b></span>
      <span className="samp-cell"><b>AQL</b></span>
      <span className="samp-cell blue"><b>{aql}</b></span>
      <span className="samp-cell"><b>Lot Size</b></span>
      <span className="samp-cell val">{lot > 0 ? lot : ''}</span>
      <span className="samp-cell grow"><b>Required Sample Size (n)</b></span>
      <span className="samp-cell val">{plan ? plan.n : ''}</span>
      <span className="samp-cell"><b>Ac</b></span>
      <span className="samp-cell val">{plan ? plan.ac : ''}</span>
      <span className="samp-cell"><b>Re</b></span>
      <span className="samp-cell val">{plan ? plan.re : ''}</span>
    </div>
  );
}

function SignBlock({ label, value }) {
  return (
    <div className="sign">
      <div className="sign-h">{label}</div>
      <div className="sign-b">
        {value.sig ? h('img', { className: 'sign-img', src: value.sig, alt: '' }) : null}
        <div className="sign-name">{value.name}</div>
        <div className="sign-date">{fmtFormDate(value.date)}</div>
      </div>
    </div>
  );
}

// default drawing on the child part form (as on the Excel checksheet): a tall strip with its thickness "t"; S = datum line
function PartSketch() {
  return (
    <svg viewBox="0 0 60 190" className="sketch-svg" role="img" aria-label="Part sketch: strip with thickness t">
      <rect x="17" y="4" width="14" height="150" fill="#fff" stroke="#222" strokeWidth="1.2" />
      <line x1="6" y1="168" x2="42" y2="168" stroke="#222" />
      <polygon points="6,168 13,164.5 13,171.5" fill="#222" />
      <polygon points="42,168 35,164.5 35,171.5" fill="#222" />
      <text x="24" y="184" fontSize="12" fontWeight="700" textAnchor="middle" fill="#1a4ea3">t</text>
    </svg>
  );
}

function ChecksheetForm({ info, spec, sheet }) {
  // before it is submitted, the inspector's own name, inspection date and stamp already show in "Checked by"
  const { user } = useAuth();
  const cb = sheet.checkedBy || {};
  const checkedAuto = cb.name || !user || !['inspector', 'admin'].includes(user.role) ? cb : { name: user.name || user.username, date: sheet.dateInspected || '', sig: user.stamp || '' };
  const fmt = formatOf(spec);
  // revision table: the revisions approved for this part (newest first, 5 rows as on the paper form), else the format's own table
  const revRows = (Array.isArray(spec.revisions) && spec.revisions.length ? spec.revisions.slice(0, 5) : fmt.revisions);
  const revBy = (v) => (v && typeof v === 'object' ? <>{v.name}</> : (v ?? ''));   // title, form number, revisions and layout of the part's checksheet format
  const lay = fmt.layout;
  const land = lay.orientation === 'landscape';   // fibre and backing material print on A4 landscape
  const dimOn = lay.dimensional !== false;        // backing material: appearance only
  const visual = computeVisual(sheet, spec, info.lotQty);
  const dim = computeDim(sheet, spec, info.lotQty);
  const dimCols = dim.plan ? Math.max(15, dim.plan.n) : 15;
  const baseRows = lay.pieceRows ?? MAX_PIECES / PIECES_PER_ROW;
  const pieceRowCount = Math.max(baseRows, Math.ceil(visual.n / PIECES_PER_ROW));
  const pieceRows = Array.from({ length: pieceRowCount }, (_, r) => Array.from({ length: PIECES_PER_ROW }, (_, c) => r * PIECES_PER_ROW + c + 1));
  // the photo uploaded in Catalog wins over an illustration read from an Excel form; a photo taken on this one sheet wins over both
  const photo = sheet.photo || info.image || spec.sketch;

  // the four cells of one checkpoint: specification, OK, NG, result
  const cpCells = (cp) => {
    if (!cp) return [<td className="spare" key="s" />, <td className="spare" key="o" />, <td className="spare" key="n" />, <td className="spare" key="r" />];
    const ng = visual.counts[cp.id] ?? 0;
    const has = visual.inspected > 0;
    return [
      <td className="c" key="s">{cp.spec}</td>,
      <td className="c" key="o">{has ? visual.inspected - ng : ''}</td>,
      <td className="c" key="n">{has ? ng : ''}</td>,
      <td className="c" key="r">{has && <JudgeBadge value={ng > 0 ? 'NG' : 'OK'} />}</td>,
    ];
  };

  const visHead = (
    <>
      <th className="w-no">No</th><th className="w-cp">Inspection Checkpoint</th><th>Specification</th>
      <th className="w-n">OK</th><th className="w-n">NG</th><th className="w-res">Result</th>
    </>
  );

  // Inspection Checkpoint column: neighbouring rows with the SAME name merge into one cell; a different name starts a new cell.
  const cpName = (c) => (c ? (c.checkpoint ?? 'Appearance') : '').trim();
  const cpCell = (list, i) => {
    const c = list[i];
    if (!c) return <td className="spare" />;
    const name = cpName(c);
    const same = (x) => x && name && cpName(x).toLowerCase() === name.toLowerCase();
    if (same(list[i - 1])) return null;                       // swallowed by the merged cell above
    let span = 1;
    while (same(list[i + span])) span++;
    return <td rowSpan={span} className="c">{name}</td>;
  };

  // visual checkpoints: a-e | f-j side by side (two columns) or a-j in one column
  const visTable = lay.visualCols === 1 ? (
    <table className="gt vis vis-one">
      <thead><tr>{visHead}</tr></thead>
      <tbody>
        {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => {
          const cp = spec.visual[i];
          return (
            <tr key={i}>
              <td className="c">{cp ? cp.id : 'abcdefghij'[i]})</td>
              {cpCell(spec.visual.slice(0, 10), i)}
              {cpCells(cp)}
            </tr>
          );
        })}
      </tbody>
    </table>
  ) : (
    <table className="gt vis">
      <thead><tr>{[0, 1].map((k) => <Fragment key={k}>{visHead}</Fragment>)}</tr></thead>
      <tbody>
        {[0, 1, 2, 3, 4].map((i) => {
          const left = spec.visual[i];
          const right = spec.visual[i + 5];
          return (
            <tr key={i}>
              <td className="c">{left ? left.id : 'abcde'[i]})</td>
              {cpCell(spec.visual.slice(0, 5), i)}
              {cpCells(left)}
              <td className="c">{right ? right.id : 'fghij'[i]})</td>
              {cpCell(spec.visual.slice(5, 10), i)}
              {cpCells(right)}
            </tr>
          );
        })}
      </tbody>
    </table>
  );

  const sketchBox = lay.sketch === 'top' ? (
    <div className="sketch">
      <div className="sketch-h">Sketch / Illustration / Detail</div>
      <div className="sketch-body sketch-default">
        {photo ? <div className="photo"><img src={photo} alt="Part reference" /></div> : <PartSketch />}
        <div className="datum">S = Datum Line</div>
      </div>
    </div>
  ) : null;

  const visualBlock = lay.sketch === 'side' ? (
    <div className="vis-split">
      <div className="sketch sketch-side">
        <div className="sketch-h">Sketch / Illustration / Detail</div>
        <div className="sketch-body">
          <div className="photo">{photo && <img src={photo} alt="Part reference" />}</div>
        </div>
      </div>
      <div className="vis-side">
        <SamplingBar standard="General Level I" aql={spec.aql + (spec.sampling === 'tightened' ? ' Tightened' : '')} lot={info.lotQty} plan={visual.plan} />
        {visTable}
      </div>
    </div>
  ) : (
    <>
      <SamplingBar standard="General Level I" aql={spec.aql + (spec.sampling === 'tightened' ? ' Tightened' : '')} lot={info.lotQty} plan={visual.plan} />
      {visTable}
    </>
  );

  const visJudge = (
    <div className="judge-row">
      <span>{lay.visJudgeLabel}</span>
      <span className="judge-box"><JudgeBadge value={visual.judgement} /></span>
    </div>
  );

  const piecesBlock = (
    <>
      <div className="section-h">Detail Checklist Apperance (Result) - Tick : Good, Letter Defect : NG</div>
      <table className="gt pieces">
        <tbody>
          {pieceRows.map((row) => (
            <Fragment key={row[0]}>
              <tr className="num"><th>Pieces</th>{row.map((n) => <td key={n}>{n}</td>)}</tr>
              <tr className="res">
                <td />
                {row.map((n) => {
                  const marks = sheet.pieces[n] ?? [];
                  const defects = marks.filter((m) => m !== 'G');
                  const off = n > visual.n;
                  return <td key={n} className={`pc${off ? ' off' : ''}${defects.length > 0 ? ' bad' : ''}`}>{marks.includes('G') ? '✓' : defects.join(',')}</td>;
                })}
              </tr>
            </Fragment>
          ))}
        </tbody>
      </table>
    </>
  );

  const dimsBlock = (
    <>
      {lay.order === 'vis-dims-pieces' ? null : (
        <>
          <div className="section-h">Dimensional , Physical &amp; Material Verification</div>
          <SamplingBar standard="Special Level 3" aql={spec.aql + (spec.sampling === 'tightened' ? ' Tightened' : '')} lot={info.lotQty} plan={dim.plan} />
        </>
      )}
      <table className="gt dims">
        <thead>
          <tr>
            <th rowSpan={2} className="w-no">No</th>
            <th rowSpan={2} className="w-cp">Inspection Checkpoint</th>
            <th className="w-spec">Specification</th>
            <th rowSpan={2} className="w-tool">Tools</th>
            <th colSpan={dimCols}>Frequency per supplier lot</th>
          </tr>
          <tr>
            <th><span className="mm"><span>Min</span><span>Max</span></span></th>
            {Array.from({ length: dimCols }, (_, j) => <th key={j}>{j + 1}</th>)}
          </tr>
        </thead>
        <tbody>
          {spec.dims.map((s, k) => (
            <tr key={s.key}>
              <td className="c">{k + 1}</td>
              <td className="c">{s.name}</td>
              <td className="spec">
                <div className="nominal">{s.nominal}</div>
                <div className="mm"><span>{s.min}</span><span>{s.max}</span></div>
              </td>
              <td className="c small">{s.tool}</td>
              {Array.from({ length: dimCols }, (_, j) => (
                <td key={j} className={`m${j >= dim.n ? ' off' : ''}${dim.bad[`${s.key}-${j}`] ? ' bad' : ''}`}>{sheet.dims[s.key]?.[j] ?? ''}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <div className="judge-row">
        <span>{lay.dimJudgeLabel}</span>
        <span className="judge-box"><JudgeBadge value={dim.judgement} /></span>
      </div>
    </>
  );

  // backing material: the sampling bar of the dimension table is not on the paper form
  // backing material: the paper form's grid (No / checkpoint / specification / tools / 1-15) but it records APPEARANCE: each box is OK or NG
  const apprRows = spec.appr && spec.appr.length ? spec.appr : [null];
  const apprInfo = visual.appr;
  const apprBlock = (
    <>
      <table className="gt dims appr">
        <thead>
          <tr>
            <th rowSpan={2} className="w-no">No</th>
            <th rowSpan={2} className="w-cp">Inspection Checkpoint</th>
            <th rowSpan={2} className="w-spec">Specification</th>
            <th rowSpan={2} className="w-tool">Tools</th>
            <th colSpan={dimCols}>Frequency per supplier lot</th>
          </tr>
          <tr>{Array.from({ length: dimCols }, (_, j) => <th key={j}>{j + 1}</th>)}</tr>
        </thead>
        <tbody>
          {apprRows.map((r, i) => (
            <tr key={i} className="tall">
              <td>{r ? i + 1 : ''}</td>
              {r ? cpCell(spec.appr, i) : <td />}
              <td>{r ? r.spec : ''}</td>
              <td>{r ? r.tool : ''}</td>
              {Array.from({ length: dimCols }, (_, j) => {
                const v = r ? String(sheet.appr?.[i]?.[j] ?? '') : '';
                const off = apprInfo ? j >= apprInfo.n : false;
                return <td key={j} className={'m' + (off ? ' off' : '')}>{v}</td>;
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <div className="judge-row"><span>{lay.dimJudgeLabel}</span><span className="judge-box">{apprInfo && apprInfo.judgement !== 'PENDING' && apprInfo.judgement !== '-' ? apprInfo.judgement : ''}</span></div>
    </>
  );

  const body = !dimOn
    ? <>{apprBlock}{visJudge}{piecesBlock}</>
    : lay.order === 'vis-dims-pieces'
      ? <>{dimsBlock}{visJudge}{piecesBlock}</>
      : <>{visJudge}{piecesBlock}{dimsBlock}</>;

  const headTable = (
<table className="gt head">
      <tbody>
        <tr>
          <td rowSpan={revRows.length + 1} className="title-cell">
            <div className="t1">{fmt.title[0]}</div>
            <div className="t1">{fmt.title[1]}</div>
            <div className="t2">{fmt.subtitle}</div>
          </td>
          <th className="w-rev">Rev no</th><th className="w-date">Rev Date</th><th>Rev Content</th>
          <th className="w-by">Prepared by</th><th className="w-by">Approved by</th>
        </tr>
        {revRows.map((r) => (
          <tr key={r.no}>
            <td className="c">{r.no}</td><td className="c">{r.date ?? ''}</td><td className="c">{r.content ?? ''}</td>
            <td className="c">{revBy(r.preparedBy)}</td><td className="c">{revBy(r.approvedBy)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
  const infoTable = (
<table className="gt info">
      <tbody>
        <tr><td className="lbl">Supplier</td><td>{info.supplier}</td><td className="lbl">DO Number</td><td>{info.doNumber}</td></tr>
        <tr><td className="lbl">Part Name</td><td>{info.partName}</td><td className="lbl">Lot Number</td><td>{info.lotNumber}</td></tr>
        <tr><td className="lbl">Part Number</td><td>{info.partNumber}</td><td className="lbl">Lot Quantity</td><td>{info.lotQty > 0 ? info.lotQty : ''}</td></tr>
        <tr><td className="lbl">ECI Number</td><td>{spec.eciNumber}</td><td className="lbl">Date Received</td><td>{fmtFormDate(info.dateReceived)}</td></tr>
        <tr><td className="lbl">ECI Date</td><td>{spec.eciDate}</td><td className="lbl">Date Inspected</td><td>{fmtFormDate(sheet.dateInspected)}</td></tr>
      </tbody>
    </table>
  );

  const sectionBlock = <div className="section-h">Visual &amp; Surface Appearance</div>;

  return (
    <div className={'iqc' + (land ? ' land' : '')}>
      <div className="sheet">
        <div className="company"><span>{fmt.company}</span><span className="formno">{fmt.formNo}</span></div>
        {headTable}
        {infoTable}
        {sketchBox}
        {sectionBlock}
        {visualBlock}
        {body}
        <div className="footer">
          <div className="f-status">
            <div className="f-row f-head"><span>Judgement Status If NG</span><span className="f-qty">Qty</span></div>
            <div className="f-row">
              <span className="f-opt"><span className="box">{sheet.status === 'HOLD' ? '☒' : '☐'}</span>ON HOLD for further action (see attachment)</span>
              <span className="f-qty">{sheet.holdQty}</span>
            </div>
            <div className="f-row">
              <span className="f-opt">
                <span className="box">{sheet.status === 'REJECT' ? '☒' : '☐'}</span>
                <span>REJECTED and Return to Supplier<br />(SCAR No: <u>{sheet.scarNo || '        '}</u>)</span>
              </span>
              <span className="f-qty">{sheet.rejectQty}</span>
            </div>
          </div>
          <div className="f-remark">
            <div className="remark-label"><i>Remark</i></div>
            <div className="remark-text">{sheet.remark}</div>
          </div>
          <SignBlock label="Checked by" value={checkedAuto} />
          <SignBlock label="Verified By" value={sheet.verifiedBy} />
          <SignBlock label="Approved by" value={sheet.approvedBy} />
        </div>
        {h(FormPhotos, { photos: sheet.defectPhotos })}
        <div className="master-copy-row"><span className="master-copy">MASTER COPY</span></div>
        <div className="effective">Effective date: {fmt.effectiveDate}</div>
      </div>
    </div>
  );
}

export { ChecksheetForm as default };
