/**
 * ChecksheetEntry.jsx - "KEY IN" SCREEN OF THE CHECKSHEET
 *
 * The data-entry tab: tap defects per piece (visual), type measurements (length, width, thickness, weight),
 * attach defect photos, choose HOLD / REJECT disposition (with hold/reject quantity and SCAR number) and sign as "Checked by". Verified by and Approved by are signed later by an executive and a manager (ApprovalPanel).
 * It only edits the sheet data; the maths is in lib/checksheet.js.
 */
import ApprGrid from "./ApprGrid";
import { layoutOf } from "../data/formats";
import CheckedByCard from "./CheckedByCard";
import * as X_1 from "../extras";
import * as jsx_runtime_1 from "react/jsx-runtime";
import * as react_1 from "react";
import * as styles_1 from "./styles";
import * as ui_1 from "./ui";
import * as checksheet_1 from "../lib/checksheet";
import * as image_1 from "../lib/image";
import * as utils_1 from "../lib/utils";

/* Key-in screen. Everything typed here is stored on the part line and appears on the checksheet. */
const digits = (v) => v.replace(/[^\d]/g, '');
const SIGNERS = [
    ['checkedBy', 'Checked by', 'Quality inspector'],
    ['verifiedBy', 'Verified by', 'QC supervisor or engineer'],
    ['approvedBy', 'Approved by', 'QA manager or executive'],
];
const toneText = { pass: 'text-pass', reject: 'text-reject', wait: 'text-wait', mute: 'text-mute' };
function SectionHead({ title, sub, children }) {
    return ((0, jsx_runtime_1.jsxs)("div", { className: "flex flex-wrap items-start justify-between gap-3 border-b border-line bg-paper px-4 py-3", children: [(0, jsx_runtime_1.jsxs)("div", { children: [(0, jsx_runtime_1.jsx)("h3", { className: "font-cond text-xl font-bold leading-tight", children: title }), sub && (0, jsx_runtime_1.jsx)("div", { className: "text-sm text-mute", children: sub })] }), children] }));
}
function PlanChips({ lotQty, n, ac, re }) {
    return ((0, jsx_runtime_1.jsxs)("div", { className: "flex flex-wrap gap-x-4 gap-y-0.5 rounded-md border border-line bg-white px-3 py-1.5 text-sm", children: [(0, jsx_runtime_1.jsxs)("span", { children: ["Lot size ", (0, jsx_runtime_1.jsx)("b", { children: lotQty })] }), (0, jsx_runtime_1.jsxs)("span", { children: ["Sample (n) ", (0, jsx_runtime_1.jsx)("b", { className: "text-brand", children: n })] }), (0, jsx_runtime_1.jsxs)("span", { children: ["Ac ", (0, jsx_runtime_1.jsx)("b", { children: ac })] }), (0, jsx_runtime_1.jsxs)("span", { children: ["Re ", (0, jsx_runtime_1.jsx)("b", { children: re })] })] }));
}
function ChecksheetEntry({ spec, sheet, lotQty, onChange, onDone, signers, }) {
    const [mode, setMode] = (0, react_1.useState)('G'); // what a tap on a piece box marks: G = good, or a defect id
    const visual = (0, checksheet_1.computeVisual)(sheet, spec, lotQty);
    const dim = (0, checksheet_1.computeDim)(sheet, spec, lotQty);
    const dimOn = !dim.na;   // backing material: appearance only, no dimensional section
    const overall = (0, checksheet_1.computeOverall)(visual, dim);
    const stats = (0, checksheet_1.dimStats)(sheet, spec, dim.n);
    const disp = (0, checksheet_1.dispositionOf)(overall, sheet.status);
    const fxPrev = (0, react_1.useRef)(overall);
    // the disposition follows the result: OK = ACCEPTED only, NG = ON HOLD or REJECTED only
    (0, react_1.useEffect)(() => { if (overall !== 'NG' && sheet.status !== '') onChange({ status: '' }); }, [overall]);
    (0, react_1.useEffect)(() => { if (fxPrev.current !== overall) { const was = fxPrev.current; fxPrev.current = overall; X_1.entryVerdict(overall, was); } }, [overall]);
    /* ----- visual pieces ----- */
    const setPiece = (i, marks) => {
        const pieces = { ...sheet.pieces };
        if (marks.length > 0)
            pieces[i] = marks;
        else
            delete pieces[i];
        onChange({ pieces });
    };
    const tapPiece = (i) => {
        const marks = sheet.pieces[i] ?? [];
        if (mode === 'G')
            return setPiece(i, marks.includes('G') ? [] : ['G']);
        const defs = marks.filter((x) => x !== 'G');
        setPiece(i, defs.includes(mode) ? defs.filter((d) => d !== mode) : [...defs, mode].sort());
    };
    const markAllGood = () => {
        const pieces = { ...sheet.pieces };
        for (let i = 1; i <= visual.n; i++)
            if (!pieces[i] || pieces[i].length === 0)
                pieces[i] = ['G'];
        onChange({ pieces });
    };
    const clearPieces = () => {
        if (window.confirm('Clear all visual results for this checksheet?'))
            onChange({ pieces: {} });
    };
    /* ----- dimensions ----- */
    const setDim = (key, j, value) => {
        const arr = [...(sheet.dims[key] ?? [])];
        arr[j] = value;
        onChange({ dims: { ...sheet.dims, [key]: arr } });
    };
    // Enter moves down the sample (next dimension), then to the next sample
    const onDimKey = (e, sample, c) => {
        if (e.key !== 'Enter')
            return;
        e.preventDefault();
        const last = c + 1 >= spec.dims.length;
        const next = document.querySelector(`[data-cell="${last ? sample + 1 : sample}-${last ? 0 : c + 1}"]`);
        if (next) {
            next.focus();
            next.select();
        }
        else {
            const nb = document.querySelector('[data-es-next]');
            if (nb) nb.focus();
        }
    };
    const setSign = (key, patch) => onChange({ [key]: { ...sheet[key], ...patch } });
    const onPhoto = async (e) => {
        const file = e.target.files?.[0];
        e.target.value = '';
        if (!file)
            return;
        try {
            onChange({ photo: await (0, image_1.fileToDataUrl)(file, 900) });
        }
        catch {
            window.alert('Could not read that image.');
        }
    };
    const dimText = dim.judgement === 'OK' ? 'OK (Passed all specifications)'
        : dim.judgement === 'NG' ? 'NG (Out of specification)'
            : dim.judgement === 'PENDING' ? `Pending (${dim.inspected} of ${dim.n} samples measured)`
                : 'Waiting for the lot quantity';
    const L = layoutOf(spec);
    const steps = [
        { k: 'visual', label: 'Visual', done: visual.n > 0 && visual.inspected >= visual.n },
        ...(L.apprGrid ? [{ k: 'appr', label: 'Appearance' }] : []),
        ...(dimOn ? [{ k: 'dim', label: 'Dimensions', done: dim.n > 0 && dim.inspected >= dim.n }] : []),
        { k: 'result', label: 'Result', done: (overall === 'OK' || overall === 'NG') && !(overall === 'NG' && sheet.status === '') },
    ];
    const [stepNo, setStepNo] = (0, react_1.useState)(0);
    const step = steps[Math.min(stepNo, steps.length - 1)];
    const topRef = (0, react_1.useRef)(null);
    const firstRun = (0, react_1.useRef)(true);
    // every step starts at the top of the screen, so the person never has to scroll back up
    (0, react_1.useEffect)(() => {
        if (firstRun.current) { firstRun.current = false; return; }
        if (topRef.current) topRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
        if (step.k === 'dim') setTimeout(() => { const c = document.querySelector('[data-cell="0-0"]'); if (c) c.focus({ preventScroll: true }); }, 400);
    }, [stepNo]);
    const go = (n) => setStepNo(Math.max(0, Math.min(steps.length - 1, n)));
    const isLast = stepNo >= steps.length - 1;
    return ((0, jsx_runtime_1.jsxs)("div", { className: "space-y-4", children: [(0, jsx_runtime_1.jsx)("div", { className: (0, utils_1.cn)(styles_1.panel, 'sticky top-14 md:top-0 z-[5] grid divide-x divide-line', dimOn ? 'grid-cols-3' : 'grid-cols-2'), children: [['Visual', visual.judgement], ...(dimOn ? [['Dimensional', dim.judgement]] : []), ['Overall', overall]].map(([label, v]) => ((0, jsx_runtime_1.jsxs)("div", { className: "p-3", children: [(0, jsx_runtime_1.jsx)("div", { className: "text-xs text-mute mb-1", children: label }), (0, jsx_runtime_1.jsx)(ui_1.JudgeBadge, { value: v })] }, label))) }), 
(0, jsx_runtime_1.jsx)("nav", { ref: topRef, className: "es-steps", "aria-label": "Inspection steps", children: steps.map((st, n) => (0, jsx_runtime_1.jsxs)("button", { type: "button", onClick: () => go(n), className: (0, utils_1.cn)('es-step', n === stepNo && 'on', st.done && 'done'), "aria-current": n === stepNo ? 'step' : undefined, children: [(0, jsx_runtime_1.jsx)("i", { children: st.done && n !== stepNo ? '\u2713' : n + 1 }), (0, jsx_runtime_1.jsx)("span", { children: st.label })] }, st.k)) }), 
step.k === 'visual' && (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsxs)("section", { className: (0, utils_1.cn)(styles_1.panel, 'p-4 space-y-3'), children: [(0, jsx_runtime_1.jsx)(ui_1.Field, { label: "Date inspected", children: (0, jsx_runtime_1.jsx)("input", { type: "date", className: styles_1.inputCls, value: sheet.dateInspected, onChange: (e) => onChange({ dateInspected: e.target.value }) }) }), (0, jsx_runtime_1.jsxs)("div", { children: [(0, jsx_runtime_1.jsx)("div", { className: "text-sm font-medium mb-1", children: "Part photo (optional)" }), sheet.photo && (0, jsx_runtime_1.jsx)("img", { className: "max-h-32 rounded-md border border-line mb-2", src: sheet.photo, alt: "Part reference" }), (0, jsx_runtime_1.jsxs)("div", { className: "flex items-center gap-2", children: [(0, jsx_runtime_1.jsxs)("label", { className: (0, utils_1.cn)(styles_1.btnGhost, 'h-10 px-3 text-sm cursor-pointer'), children: [sheet.photo ? 'Replace photo' : 'Add photo', (0, jsx_runtime_1.jsx)("input", { type: "file", accept: "image/*", className: "hidden", onChange: onPhoto })] }), sheet.photo && (0, jsx_runtime_1.jsx)("button", { type: "button", className: (0, utils_1.cn)(styles_1.btnGhost, 'h-10 px-3 text-sm text-mute'), onClick: () => onChange({ photo: '' }), children: "Remove" })] }), (0, jsx_runtime_1.jsx)("p", { className: "text-xs text-mute mt-1", children: "If you add none, the catalog photo of the part is used." })] })] }), (0, jsx_runtime_1.jsxs)("section", { className: (0, utils_1.cn)(styles_1.panel, 'overflow-hidden'), children: [(0, jsx_runtime_1.jsx)(SectionHead, { title: "1. Visual and surface appearance", sub: `Sampling standard: General Level I, AQL ${spec.aql}${spec.sampling === 'tightened' ? ', TIGHTENED' : ''}`, children: visual.plan && (0, jsx_runtime_1.jsx)(PlanChips, { lotQty: lotQty, n: visual.plan.n, ac: visual.plan.ac, re: visual.plan.re }) }), (0, jsx_runtime_1.jsxs)("div", { className: "p-4 space-y-3", children: [(0, jsx_runtime_1.jsxs)("div", { children: [(0, jsx_runtime_1.jsx)("h4", { className: "font-semibold text-sm", children: "Detail checklist: appearance result" }), (0, jsx_runtime_1.jsx)("p", { className: "text-xs text-mute", children: "Choose what to mark, then tap the piece boxes. Tap a marked box again to clear it." })] }), visual.n > 0 ? ((0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsxs)("div", { className: "flex flex-wrap gap-1.5", children: [(0, jsx_runtime_1.jsx)("button", { type: "button", onClick: () => setMode('G'), className: (0, utils_1.cn)('h-10 px-3 rounded-md border text-sm font-semibold', mode === 'G' ? 'bg-pass border-pass text-white' : 'border-line bg-white'), children: "\u2713 Good" }), spec.visual.map((c) => ((0, jsx_runtime_1.jsxs)("button", { type: "button", onClick: () => setMode(c.id), className: (0, utils_1.cn)('h-10 px-3 rounded-md border text-sm font-semibold', mode === c.id ? 'bg-reject border-reject text-white' : 'border-line bg-white'), children: [(0, jsx_runtime_1.jsx)("span", { className: "uppercase", children: c.id }), " ", c.short] }, c.id)))] }), (0, jsx_runtime_1.jsx)("div", { className: "grid grid-cols-5 sm:grid-cols-8 md:grid-cols-10 gap-1.5", children: Array.from({ length: visual.n }, (_, k) => k + 1).map((i) => {
                                            const marks = sheet.pieces[i] ?? [];
                                            const defects = marks.filter((m) => m !== 'G');
                                            const good = marks.includes('G');
                                            return ((0, jsx_runtime_1.jsxs)("button", { type: "button", onClick: () => tapPiece(i), "aria-label": `Piece ${i}`, className: (0, utils_1.cn)('rounded-md border py-1.5 text-center leading-tight', good ? 'border-pass bg-pass-soft text-pass' : defects.length > 0 ? 'border-reject bg-reject-soft text-reject' : 'border-line bg-paper text-mute'), children: [(0, jsx_runtime_1.jsx)("span", { className: "block text-[11px]", children: i }), (0, jsx_runtime_1.jsx)("span", { className: "block text-sm font-bold uppercase", children: good ? 'OK' : defects.length > 0 ? defects.join(',') : '-' })] }, i));
                                        }) }), (0, jsx_runtime_1.jsxs)("div", { className: "flex flex-wrap items-center gap-2", children: [(0, jsx_runtime_1.jsx)("button", { type: "button", className: (0, utils_1.cn)(styles_1.btnGhost, 'h-10 px-3 text-sm'), onClick: markAllGood, children: "Mark unchecked pieces good" }), (0, jsx_runtime_1.jsx)("button", { type: "button", className: (0, utils_1.cn)(styles_1.btnGhost, 'h-10 px-3 text-sm text-mute'), onClick: clearPieces, children: "Clear all" }), (0, jsx_runtime_1.jsxs)("span", { className: "text-sm text-mute", children: [visual.inspected, " of ", visual.n, " checked"] })] }), (0, jsx_runtime_1.jsxs)("div", { className: "flex flex-wrap items-center justify-between gap-2 rounded-md bg-paper px-3 py-2 text-sm", children: [(0, jsx_runtime_1.jsxs)("span", { className: "inline-flex items-center gap-2", children: ["Visual judgement status ", (0, jsx_runtime_1.jsx)(ui_1.JudgeBadge, { value: visual.judgement })] }), (0, jsx_runtime_1.jsxs)("span", { className: "text-mute", children: ["Total NG pieces logged ", (0, jsx_runtime_1.jsx)("b", { className: (0, utils_1.cn)(visual.defectives > 0 ? 'text-reject' : 'text-ink'), children: visual.defectives })] })] })] })) : ((0, jsx_runtime_1.jsx)("p", { className: "text-sm text-mute", children: "Waiting for the lot quantity." }))] }), (0, jsx_runtime_1.jsxs)("div", { className: "border-t border-line", children: [(0, jsx_runtime_1.jsxs)("div", { className: "px-4 pt-3", children: [(0, jsx_runtime_1.jsx)("h4", { className: "font-semibold text-sm", children: "Notes per checkpoint (optional)" }), (0, jsx_runtime_1.jsx)("p", { className: "text-xs text-mute", children: "Write what you saw, for example where the defect is. The status is filled in for you." })] }), (0, jsx_runtime_1.jsx)("div", { className: "overflow-x-auto", children: (0, jsx_runtime_1.jsxs)("table", { className: "w-full min-w-[480px] border-collapse text-sm", children: [(0, jsx_runtime_1.jsx)("thead", { children: (0, jsx_runtime_1.jsxs)("tr", { className: "text-left text-xs text-mute", children: [(0, jsx_runtime_1.jsx)("th", { className: "px-4 py-2 font-medium w-12", children: "No" }), (0, jsx_runtime_1.jsx)("th", { className: "px-2 py-2 font-medium", children: "Specification and defect ID" }), (0, jsx_runtime_1.jsx)("th", { className: "px-2 py-2 font-medium w-20", children: "Status" }), (0, jsx_runtime_1.jsx)("th", { className: "px-4 py-2 font-medium", children: "Remarks" })] }) }), (0, jsx_runtime_1.jsx)("tbody", { children: spec.visual.map((c) => {
                                        const ng = visual.counts[c.id] ?? 0;
                                        return ((0, jsx_runtime_1.jsxs)("tr", { className: "border-t border-line", children: [(0, jsx_runtime_1.jsx)("td", { className: "px-4 py-2 font-bold uppercase", children: c.id }), (0, jsx_runtime_1.jsx)("td", { className: "px-2 py-2", children: c.spec }), (0, jsx_runtime_1.jsx)("td", { className: "px-2 py-2", children: (0, jsx_runtime_1.jsx)(ui_1.JudgeBadge, { value: visual.inspected === 0 ? '-' : ng > 0 ? 'NG' : 'OK' }) }), (0, jsx_runtime_1.jsx)("td", { className: "px-4 py-1.5", children: (0, jsx_runtime_1.jsx)("input", { className: (0, utils_1.cn)(styles_1.inputCls, 'h-9 text-sm'), placeholder: "Add defect notes if any", value: sheet.notes?.[c.id] ?? '', onChange: (e) => onChange({ notes: { ...(sheet.notes ?? {}), [c.id]: e.target.value } }) }) })] }, c.id));
                                    }) })] }) })] })] })] }), 
step.k === 'appr' && (0, jsx_runtime_1.jsx)(ApprGrid, { spec, sheet, visual, lotQty, onChange }), 
step.k === 'dim' && (0, jsx_runtime_1.jsxs)("section", { className: (0, utils_1.cn)(styles_1.panel, 'overflow-hidden'), children: [(0, jsx_runtime_1.jsx)(SectionHead, { title: "2. Dimensional, physical and material verification", sub: `Sampling standard: Special Level 3, AQL ${spec.aql}${spec.sampling === 'tightened' ? ', TIGHTENED' : ''}`, children: dim.plan && (0, jsx_runtime_1.jsx)(PlanChips, { lotQty: lotQty, n: dim.plan.n, ac: dim.plan.ac, re: dim.plan.re }) }), dim.n > 0 ? ((0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)("p", { className: "px-4 pt-3 text-sm text-mute", children: "Press Enter to jump to the next box. Out-of-spec values turn red. Scroll sideways for more samples." }), (0, jsx_runtime_1.jsx)("div", { className: "overflow-x-auto p-2", children: (0, jsx_runtime_1.jsxs)("table", { className: "min-w-full border-collapse", children: [(0, jsx_runtime_1.jsx)("thead", { children: (0, jsx_runtime_1.jsxs)("tr", { className: "bg-paper text-xs text-mute", children: [(0, jsx_runtime_1.jsx)("th", { className: "sticky left-0 z-[1] bg-paper p-2 text-left font-medium min-w-[176px]", children: "Checkpoint" }), Array.from({ length: dim.n }, (_, j) => (0, jsx_runtime_1.jsx)("th", { className: "p-2 font-medium min-w-[76px]", children: j + 1 }, j))] }) }), (0, jsx_runtime_1.jsx)("tbody", { children: spec.dims.map((s, c) => ((0, jsx_runtime_1.jsxs)("tr", { className: "border-t border-line", children: [(0, jsx_runtime_1.jsxs)("td", { className: "sticky left-0 z-[1] bg-white p-2 align-top", children: [(0, jsx_runtime_1.jsxs)("div", { className: "font-semibold text-sm", children: [c + 1, ". ", s.name] }), (0, jsx_runtime_1.jsx)("div", { className: "text-xs text-mute", children: s.nominal }), (0, jsx_runtime_1.jsxs)("div", { className: "text-xs text-mute", children: [s.min, " to ", s.max, " ", s.unit, ", ", s.tool] }), (0, jsx_runtime_1.jsx)("div", { className: "mt-1", children: (0, jsx_runtime_1.jsx)(ui_1.JudgeBadge, { value: stats[c].status }) })] }), Array.from({ length: dim.n }, (_, j) => ((0, jsx_runtime_1.jsx)("td", { className: "p-1 align-middle", children: (0, jsx_runtime_1.jsx)("input", { "data-cell": `${j}-${c}`, inputMode: "decimal", "aria-label": `${s.name} sample ${j + 1}`, className: (0, utils_1.cn)(styles_1.inputCls, 'h-10 min-w-[68px] px-1 text-center', dim.bad[`${s.key}-${j}`] && 'border-reject bg-reject-soft text-reject font-bold'), value: sheet.dims[s.key]?.[j] ?? '', onChange: (e) => setDim(s.key, j, e.target.value.replace(/[^\d.]/g, '')), onKeyDown: (e) => onDimKey(e, j, c) }) }, j)))] }, s.key))) })] }) }), (0, jsx_runtime_1.jsxs)("div", { className: "m-4 mt-2 flex flex-wrap items-center justify-between gap-2 rounded-md bg-paper px-3 py-2 text-sm", children: [(0, jsx_runtime_1.jsxs)("span", { className: "text-mute", children: [dim.inspected, " of ", dim.n, " samples measured, ", dim.defectives, " defective"] }), (0, jsx_runtime_1.jsxs)("span", { className: "inline-flex items-center gap-2 font-medium", children: ["Overall dimensional judgement ", (0, jsx_runtime_1.jsx)(ui_1.JudgeBadge, { value: dim.judgement }), " ", (0, jsx_runtime_1.jsx)("span", { className: "hidden sm:inline text-mute font-normal", children: dimText })] })] })] })) : ((0, jsx_runtime_1.jsx)("p", { className: "p-4 text-sm text-mute", children: "Waiting for the lot quantity." }))] }), 
step.k === 'result' && (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsxs)("section", { className: (0, utils_1.cn)(styles_1.panel, 'overflow-hidden'), children: [(0, jsx_runtime_1.jsx)(SectionHead, { title: dimOn ? "3. Disposition and sign-off" : "2. Disposition and sign-off" }), (0, jsx_runtime_1.jsxs)("div", { className: "p-4 space-y-4", children: [(0, jsx_runtime_1.jsxs)("div", { className: "grid gap-4 md:grid-cols-2", children: [(0, jsx_runtime_1.jsxs)("div", { className: "space-y-2", children: [(0, jsx_runtime_1.jsx)("div", { className: "text-sm font-semibold", children: "Judgement status if NG" }), (0, jsx_runtime_1.jsxs)("label", { className: (0, utils_1.cn)('flex items-center gap-3 rounded-md border px-3 py-2.5', overall === 'NG' ? 'border-line opacity-50' : 'cursor-pointer', overall === 'OK' && sheet.status === '' ? 'border-brand bg-brand-soft' : 'border-line'), children: [(0, jsx_runtime_1.jsx)("input", { type: "radio", name: "disposition", className: "w-5 h-5 accent-brand", disabled: overall === 'NG', checked: overall === 'OK' && sheet.status === '', readOnly: true, onChange: () => onChange({ status: '' }) }), (0, jsx_runtime_1.jsx)("span", { className: "flex-1 text-sm", children: "ACCEPTED (lot meets all specification requirements)" })] }), [['HOLD', 'ON HOLD for further action (see attachment)', 'holdQty'], ['REJECT', 'REJECTED and return to supplier', 'rejectQty']].map(([v, label, qtyKey]) => ((0, jsx_runtime_1.jsxs)("label", { className: (0, utils_1.cn)('flex items-center gap-3 rounded-md border px-3 py-2.5', overall === 'NG' ? 'cursor-pointer' : 'opacity-50 cursor-not-allowed', sheet.status === v ? 'border-brand bg-brand-soft' : 'border-line'), children: [(0, jsx_runtime_1.jsx)("input", { type: "radio", name: "disposition", className: "w-5 h-5 accent-brand", disabled: overall !== 'NG', checked: sheet.status === v, onChange: () => onChange({ status: v }) }), (0, jsx_runtime_1.jsx)("span", { className: "flex-1 text-sm", children: label }), (0, jsx_runtime_1.jsx)("input", { className: (0, utils_1.cn)(styles_1.inputCls, 'w-20 h-9'), inputMode: "numeric", disabled: overall !== 'NG', placeholder: "Qty", "aria-label": `${label} quantity`, value: sheet[qtyKey], onChange: (e) => onChange({ [qtyKey]: digits(e.target.value) }) })] }, v))), sheet.status === 'REJECT' && ((0, jsx_runtime_1.jsx)(ui_1.Field, { label: "SCAR No", children: (0, jsx_runtime_1.jsx)("input", { className: styles_1.inputCls, value: sheet.scarNo, onChange: (e) => onChange({ scarNo: e.target.value }) }) })), overall === 'NG' && sheet.status === '' && (0, jsx_runtime_1.jsx)("p", { className: "text-sm font-medium text-reject", children: "The lot is NG. Choose ON HOLD or REJECTED." })] }), (0, jsx_runtime_1.jsxs)("div", { className: "space-y-2", children: [(0, jsx_runtime_1.jsx)(ui_1.Field, { label: "Remark", children: (0, jsx_runtime_1.jsx)("textarea", { rows: 4, className: (0, utils_1.cn)(styles_1.inputCls, 'h-auto py-2'), value: sheet.remark, onChange: (e) => onChange({ remark: e.target.value }) }) }), (0, jsx_runtime_1.jsxs)("div", { className: "text-sm text-mute", children: ["Overall computed status ", (0, jsx_runtime_1.jsx)("b", { className: toneText[disp.tone], children: disp.label })] })] })] }), X_1.h(CheckedByCard, { sheet })] })] }), overall === 'NG' && X_1.h(X_1.DefectPhotos, { sheet, onChange })] }), 
(0, jsx_runtime_1.jsxs)("div", { className: "es-bar", children: [stepNo > 0 ? (0, jsx_runtime_1.jsx)("button", { type: "button", className: (0, utils_1.cn)(styles_1.btnGhost, 'es-back'), onClick: () => go(stepNo - 1), children: "\u2190 Back" }) : (0, jsx_runtime_1.jsx)("span", {}), (0, jsx_runtime_1.jsxs)("span", { className: "es-count", children: ["Step ", stepNo + 1, " of ", steps.length] }), (0, jsx_runtime_1.jsx)("button", { type: "button", "data-es-next": true, className: (0, utils_1.cn)(styles_1.btnPrimary, 'es-next'), onClick: isLast ? onDone : () => go(stepNo + 1), children: isLast ? 'Done: view summary' : 'Next: ' + steps[stepNo + 1].label + ' \u2192' })] })] }));
}

export { ChecksheetEntry as default };
