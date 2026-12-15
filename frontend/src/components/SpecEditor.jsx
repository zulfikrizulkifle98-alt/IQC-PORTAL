/**
 * SpecEditor.jsx - EDIT A PART'S INSPECTION SPEC
 *
 * Pop-up editor used in Catalog. Sets the AQL, ECI number/date, visual checkpoints (a-j)
 * and dimensional limits (name, min, max, tool). Checks the input before saving.
 */
import * as jsx_runtime_1 from "react/jsx-runtime";
import * as react_1 from "react";
import * as lucide_react_1 from "lucide-react";
import * as styles_1 from "./styles";
import * as ui_1 from "./ui";
import * as checksheet_1 from "../lib/checksheet";
import * as utils_1 from "../lib/utils";
import { formatKeyOf, layoutOf, starterSpec } from "../data/formats";
import { readSpecWorkbook, pickSheet, extractSpec, extractSketch, extractRevisions } from "../lib/importSpec";

const LETTERS = 'abcdefghij';
const small = 'w-full h-10 px-2 rounded-md border border-line bg-white text-sm text-ink';
const toRows = (spec) => ({
    visual: spec.visual.map((v) => ({ checkpoint: v.checkpoint ?? 'Appearance', spec: v.spec, short: v.short })),
    dims: spec.dims.map((d) => ({ ...d, min: String(d.min), max: String(d.max) })),
    appr: (spec.appr ?? []).map((r) => ({ checkpoint: r.checkpoint ?? '', spec: r.spec ?? '', tool: r.tool ?? '' })),
});
/* Edit what the checksheet checks for one part: AQL, visual checkpoints and dimensional limits. */
function SpecEditor({ title, initial, format, onSave, onClose, revNo, defaultContent = '', readOnly = false, hasHistory = false, canImportHistory = false, firstSetup = false, }) {
    const [revs, setRevs] = (0, react_1.useState)([]);   // revision history read from the Excel form
    const rootRef = react_1.useRef(null);
    react_1.useEffect(() => { if (readOnly && rootRef.current) rootRef.current.querySelectorAll('input,select,textarea').forEach((x) => { x.disabled = true; }); });
    const start = initial ?? checksheet_1.DEFAULT_SPEC;
    const fmtKey = formatKeyOf(format ?? start);   // child part, backing material or fibre
    const maxDims = layoutOf({ format: fmtKey }).maxDims;   // dimension rows the paper form has
    const maxAppr = layoutOf({ format: fmtKey }).apprGrid ? layoutOf({ format: fmtKey }).maxAppr : 0;   // appearance grid rows (backing material)
    const [aql, setAql] = (0, react_1.useState)(start.aql);
    const [eciNumber, setEciNumber] = (0, react_1.useState)(start.eciNumber);
    const [eciDate, setEciDate] = (0, react_1.useState)(start.eciDate);
    const [visual, setVisual] = (0, react_1.useState)(toRows(start).visual);
    const [dims, setDims] = (0, react_1.useState)(toRows(start).dims);
    const [appr, setAppr] = (0, react_1.useState)(toRows(start).appr);
    const [content, setContent] = (0, react_1.useState)(defaultContent);   // 'content of change' for the new revision
    const [sketch, setSketch] = (0, react_1.useState)(start.sketch || '');   // illustration picture (from the Excel form)
    const [error, setError] = (0, react_1.useState)('');
    const [note, setNote] = (0, react_1.useState)(firstSetup ? 'First setup of this part: change the standard form below, or upload your Excel checksheet (its revision history is read too). It is saved straight away. After this, every change is made as a new revision.' : '');
    // fill the whole window from the company Excel form (standard only, no measured data); nothing is saved until "Save specs"
    const fromExcel = async (file) => {
        setError(''); setNote('');
        if (!file) return;
        try {
            const sheets = await readSpecWorkbook(file);
            const sheet = pickSheet(sheets, fmtKey);
            const { spec: x, found, warnings } = extractSpec(sheet, fmtKey);
            const pic = await extractSketch(sheet);
            if (pic) setSketch(pic);
            const foundRevs = hasHistory ? [] : extractRevisions(sheet);
            setRevs(foundRevs);
            if (!found.visual && !found.dims && !found.appr) {
                if (pic) return setNote('The illustration picture was taken from sheet "' + sheet.name + '". The specification cells on the form are empty, so fill the checkpoints in below, then click Save specs.');
                return setError('Nothing to read: ' + (warnings[0] || 'the specification cells on the form are empty.'));
            }
            if (x.aql) { const a = Number(x.aql).toFixed(1); if (a === '1.5' || a === '1.0') setAql(a); }
            if (found.visual) setVisual(x.visual.map((v) => ({ ...v })));
            if (found.dims) setDims(x.dims.map((d) => ({ ...d, key: `d${(0, utils_1.uid)()}`, min: String(d.min), max: String(d.max) })));
            if (found.appr) setAppr(x.appr);
            const bits = [];
            if (found.visual) bits.push(`${found.visual} visual checkpoint${found.visual > 1 ? 's' : ''}`);
            if (found.dims) bits.push(`${found.dims} dimension${found.dims > 1 ? 's' : ''}`);
            if (found.appr) bits.push(`${found.appr} visual checkpoint row${found.appr > 1 ? 's' : ''} in the grid`);
            if (foundRevs.length) bits.push(`${foundRevs.length} revision${foundRevs.length > 1 ? 's' : ''} (Rev ${foundRevs[foundRevs.length - 1].no} to Rev ${foundRevs[0].no})`);
            setNote(`Read ${bits.join(', ')} from sheet "${sheet.name}". Check them below, then click Save specs.` + (foundRevs.length ? ' The revision history from the form will be kept.' : hasHistory ? ' This part already has a revision history, so the history on the form was not added.' : '') + (pic ? ' The illustration picture was taken from the form too.' : ' No illustration picture was found on the form (drawn shapes cannot be copied), so the standard sketch is kept.') + (warnings.length ? ' Note: ' + warnings.join(' ') : ''));
        } catch (e) { setError(e.message || 'Could not read this file.'); }
    };
    const loadTemplate = () => {
        const base = starterSpec(fmtKey);
        const t = toRows(base);
        setAql(base.aql);
        setEciNumber(base.eciNumber);
        setEciDate(base.eciDate);
        setVisual(t.visual);
        setDims(t.dims);
        setAppr(t.appr);
    };
    const save = () => {
        if (visual.length === 0 || visual.some((v) => !v.spec.trim()))
            return setError('Every visual checkpoint needs a specification.');
        if (maxAppr > 0 && appr.some((r) => !r.spec.trim()))
            return setError('Every visual checkpoint in the grid needs a specification.');
        for (const d of (maxDims > 0 ? dims : [])) {
            const min = parseFloat(d.min);
            const max = parseFloat(d.max);
            if (!d.name.trim())
                return setError('Every dimension needs a name.');
            if (!Number.isFinite(min) || !Number.isFinite(max))
                return setError(`${d.name}: Min and Max must be numbers.`);
            if (min > max)
                return setError(`${d.name}: Min is higher than Max.`);
        }
        if (revNo !== undefined && !(revs.length && canImportHistory) && !content.trim())
            return setError('Write the content of change for this revision (what was changed and why).');
        onSave({
            ...(sketch ? { sketch } : {}),
            aql,
            eciNumber: eciNumber.trim() || '-',
            eciDate: eciDate.trim() || '-',
            visual: visual.map((v, i) => ({ id: LETTERS[i], checkpoint: v.checkpoint.trim(), spec: v.spec.trim(), short: v.short.trim() || v.spec.trim() })),
            appr: (maxAppr > 0 ? appr : []).map((r) => ({ checkpoint: r.checkpoint.trim(), spec: r.spec.trim(), tool: r.tool.trim() })),
            dims: (maxDims > 0 ? dims : []).map((d) => ({
                key: d.key, name: d.name.trim(), unit: d.unit.trim(), nominal: d.nominal.trim(),
                min: parseFloat(d.min), max: parseFloat(d.max), tool: d.tool.trim(),
            })),
        }, content.trim(), revs);
    };
    return ((0, jsx_runtime_1.jsx)("div", { className: "fixed inset-0 z-30 bg-ink/60 flex items-start justify-center overflow-y-auto p-3 md:p-8", role: "dialog", "aria-label": "Checksheet specs", children: (0, jsx_runtime_1.jsxs)("div", { className: (0, utils_1.cn)(styles_1.panel, 'w-full max-w-3xl p-4 space-y-5', readOnly && 'spec-ro'), ref: rootRef, children: [(0, jsx_runtime_1.jsxs)("div", { className: "flex items-start justify-between gap-3", children: [(0, jsx_runtime_1.jsxs)("div", { children: [(0, jsx_runtime_1.jsx)("h2", { className: "font-cond text-2xl font-bold leading-tight", children: readOnly ? "Checksheet specs (view only)" : "Checksheet specs" }), (0, jsx_runtime_1.jsx)("p", { className: "text-sm text-mute", children: title })] }), (0, jsx_runtime_1.jsx)("button", { type: "button", "aria-label": "Close", onClick: onClose, children: (0, jsx_runtime_1.jsx)(lucide_react_1.X, { size: 22 }) })] }), (0, jsx_runtime_1.jsxs)("div", { className: "grid grid-cols-3 gap-2", children: [(0, jsx_runtime_1.jsx)(ui_1.Field, { label: "AQL", children: (0, jsx_runtime_1.jsxs)("select", { className: styles_1.inputCls, value: aql, onChange: (e) => setAql(e.target.value), children: [(0, jsx_runtime_1.jsx)("option", { value: "1.5", children: "1.5" }), (0, jsx_runtime_1.jsx)("option", { value: "1.0", children: "1.0" })] }) }), (0, jsx_runtime_1.jsx)(ui_1.Field, { label: "ECI number", children: (0, jsx_runtime_1.jsx)("input", { className: styles_1.inputCls, value: eciNumber, onChange: (e) => setEciNumber(e.target.value) }) }), (0, jsx_runtime_1.jsx)(ui_1.Field, { label: "ECI date", children: (0, jsx_runtime_1.jsx)("input", { className: styles_1.inputCls, value: eciDate, onChange: (e) => setEciDate(e.target.value) }) })] }), (0, jsx_runtime_1.jsxs)("div", { className: "rounded-md border border-dashed border-line bg-paper p-3 flex flex-wrap items-center justify-between gap-2", children: [(0, jsx_runtime_1.jsxs)("div", { className: "text-sm", children: [(0, jsx_runtime_1.jsx)("b", { children: "Fill from your Excel checksheet form" }), (0, jsx_runtime_1.jsx)("div", { className: "text-xs text-mute", children: "Upload the form with only the standard filled in (checkpoints, specifications, limits, tools). It reads the sheet for this part's format." })] }), (0, jsx_runtime_1.jsxs)("label", { className: (0, utils_1.cn)(styles_1.btnGhost, 'h-10 px-3 text-sm cursor-pointer inline-flex items-center gap-2'), children: [(0, jsx_runtime_1.jsx)(lucide_react_1.Upload, { size: 16 }), " Upload Excel", (0, jsx_runtime_1.jsx)("input", { type: "file", accept: ".xlsx", className: "hidden", onChange: (e) => { fromExcel(e.target.files && e.target.files[0]); e.target.value = ''; } })] })] }), note && (0, jsx_runtime_1.jsx)("p", { className: "rounded-md bg-pass-soft text-pass px-3 py-2 text-sm", children: note }), sketch && (0, jsx_runtime_1.jsxs)("div", { className: "usr-stamp", children: [(0, jsx_runtime_1.jsx)("img", { src: sketch, alt: "Illustration", style: { height: 90, maxWidth: 160 } }), (0, jsx_runtime_1.jsx)("span", { className: "text-sm", children: "Illustration used on the checksheet" }), (0, jsx_runtime_1.jsx)("button", { type: "button", className: "usr-del", onClick: () => setSketch(""), children: "Remove" })] }), (0, jsx_runtime_1.jsxs)("section", { className: "space-y-2", children: [(0, jsx_runtime_1.jsx)("h3", { className: "font-semibold", children: "Visual checkpoints" }), visual.map((v, i) => ((0, jsx_runtime_1.jsxs)("div", { className: "vis-row gap-2 items-center", children: [(0, jsx_runtime_1.jsx)("b", { className: "text-center", children: LETTERS[i] }), (0, jsx_runtime_1.jsx)("input", { className: small, placeholder: "Checkpoint, e.g. Appearance", value: v.checkpoint, onChange: (e) => setVisual((r) => r.map((x, k) => (k === i ? { ...x, checkpoint: e.target.value } : x))) }), (0, jsx_runtime_1.jsx)("input", { className: small, placeholder: "Specification, e.g. No Torn (ID-011)", value: v.spec, onChange: (e) => setVisual((r) => r.map((x, k) => (k === i ? { ...x, spec: e.target.value } : x))) }), (0, jsx_runtime_1.jsx)("input", { className: small, placeholder: "Short name", value: v.short, onChange: (e) => setVisual((r) => r.map((x, k) => (k === i ? { ...x, short: e.target.value } : x))) }), (0, jsx_runtime_1.jsx)("button", { type: "button", "aria-label": "Remove checkpoint", className: "text-mute hover:text-reject", onClick: () => setVisual((r) => r.filter((_, k) => k !== i)), children: (0, jsx_runtime_1.jsx)(lucide_react_1.Trash2, { size: 18 }) })] }, i))), (0, jsx_runtime_1.jsxs)("button", { type: "button", disabled: visual.length >= checksheet_1.MAX_VISUAL, className: (0, utils_1.cn)(styles_1.btnGhost, 'h-10 px-3 text-sm'), onClick: () => setVisual((r) => [...r, { checkpoint: (r[r.length - 1] && r[r.length - 1].checkpoint) || '', spec: '', short: '' }]), children: [(0, jsx_runtime_1.jsx)(lucide_react_1.Plus, { size: 16 }), " Add checkpoint"] })] }), (maxDims > 0 && (0, jsx_runtime_1.jsxs)("section", { className: "space-y-2", children: [(0, jsx_runtime_1.jsx)("h3", { className: "font-semibold", children: "Dimensional and physical" }), dims.map((d, i) => {
                            const up = (patch) => setDims((r) => r.map((x, k) => (k === i ? { ...x, ...patch } : x)));
                            return ((0, jsx_runtime_1.jsxs)("div", { className: "rounded-md border border-line p-2 grid grid-cols-2 md:grid-cols-6 gap-2 items-end", children: [(0, jsx_runtime_1.jsxs)("label", { className: "text-xs text-mute col-span-2", children: ["Name", (0, jsx_runtime_1.jsx)("input", { className: small, value: d.name, onChange: (e) => up({ name: e.target.value }) })] }), (0, jsx_runtime_1.jsxs)("label", { className: "text-xs text-mute", children: ["Unit", (0, jsx_runtime_1.jsx)("input", { className: small, value: d.unit, onChange: (e) => up({ unit: e.target.value }) })] }), (0, jsx_runtime_1.jsxs)("label", { className: "text-xs text-mute col-span-2 md:col-span-3", children: ["Printed spec", (0, jsx_runtime_1.jsx)("input", { className: small, placeholder: "465mm \u00B1 3mm", value: d.nominal, onChange: (e) => up({ nominal: e.target.value }) })] }), (0, jsx_runtime_1.jsxs)("label", { className: "text-xs text-mute", children: ["Min", (0, jsx_runtime_1.jsx)("input", { className: small, inputMode: "decimal", value: d.min, onChange: (e) => up({ min: e.target.value }) })] }), (0, jsx_runtime_1.jsxs)("label", { className: "text-xs text-mute", children: ["Max", (0, jsx_runtime_1.jsx)("input", { className: small, inputMode: "decimal", value: d.max, onChange: (e) => up({ max: e.target.value }) })] }), (0, jsx_runtime_1.jsxs)("label", { className: "text-xs text-mute col-span-2 md:col-span-3", children: ["Tool", (0, jsx_runtime_1.jsx)("input", { className: small, value: d.tool, onChange: (e) => up({ tool: e.target.value }) })] }), (0, jsx_runtime_1.jsx)("button", { type: "button", "aria-label": `Remove ${d.name}`, className: "justify-self-end text-mute hover:text-reject pb-2", onClick: () => setDims((r) => r.filter((_, k) => k !== i)), children: (0, jsx_runtime_1.jsx)(lucide_react_1.Trash2, { size: 18 }) })] }, d.key));
                        }), (0, jsx_runtime_1.jsxs)("button", { type: "button", disabled: dims.length >= maxDims, className: (0, utils_1.cn)(styles_1.btnGhost, 'h-10 px-3 text-sm'), onClick: () => setDims((r) => [...r, { key: `d${(0, utils_1.uid)()}`, name: '', unit: 'mm', nominal: '', min: '', max: '', tool: '' }]), children: [(0, jsx_runtime_1.jsx)(lucide_react_1.Plus, { size: 16 }), " Add dimension"] })] })), (maxAppr > 0 && (0, jsx_runtime_1.jsxs)("section", { className: "space-y-2", children: [(0, jsx_runtime_1.jsx)("h3", { className: "font-semibold", children: "Visual checkpoint" }), (0, jsx_runtime_1.jsx)("p", { className: "text-xs text-mute", children: "Printed in the No / Inspection Checkpoint / Specification / Tools grid and ticked OK or NG per sample when keying in. Rows with the same name merge." }), appr.map((r, i) => { const up = (patch) => setAppr((x) => x.map((y, k) => (k === i ? { ...y, ...patch } : y))); return (0, jsx_runtime_1.jsxs)("div", { className: "rounded-md border border-line p-2 grid grid-cols-2 md:grid-cols-6 gap-2 items-end", children: [(0, jsx_runtime_1.jsxs)("label", { className: "text-xs text-mute col-span-2 md:col-span-3", children: ["Inspection checkpoint", (0, jsx_runtime_1.jsx)("input", { className: small, placeholder: "e.g. Appearance", value: r.checkpoint, onChange: (e) => up({ checkpoint: e.target.value }) })] }), (0, jsx_runtime_1.jsxs)("label", { className: "text-xs text-mute col-span-2 md:col-span-3", children: ["Specification", (0, jsx_runtime_1.jsx)("input", { className: small, placeholder: "e.g. No torn", value: r.spec, onChange: (e) => up({ spec: e.target.value }) })] }), (0, jsx_runtime_1.jsxs)("label", { className: "text-xs text-mute col-span-2 md:col-span-3", children: ["Tools", (0, jsx_runtime_1.jsx)("input", { className: small, placeholder: "e.g. Visual", value: r.tool, onChange: (e) => up({ tool: e.target.value }) })] }), (0, jsx_runtime_1.jsx)("button", { type: "button", "aria-label": "Remove visual checkpoint", className: "justify-self-end text-mute hover:text-reject pb-2", onClick: () => setAppr((x) => x.filter((_, k) => k !== i)), children: (0, jsx_runtime_1.jsx)(lucide_react_1.Trash2, { size: 18 }) })] }, i); }), (0, jsx_runtime_1.jsxs)("button", { type: "button", disabled: appr.length >= maxAppr, className: (0, utils_1.cn)(styles_1.btnGhost, 'h-10 px-3 text-sm'), onClick: () => setAppr((x) => [...x, { checkpoint: (x[x.length - 1] && x[x.length - 1].checkpoint) || '', spec: '', tool: (x[x.length - 1] && x[x.length - 1].tool) || '' }]), children: [(0, jsx_runtime_1.jsx)(lucide_react_1.Plus, { size: 16 }), " Add visual checkpoint"] })] })), revNo !== undefined && revs.length > 0 && canImportHistory && (0, jsx_runtime_1.jsx)("p", { className: "rounded-md border border-dashed border-line bg-paper p-3 text-sm", children: `The ${revs.length} revision(s) found on the form will be saved as the history of this part. No new revision is needed.` }), revNo !== undefined && !(revs.length && canImportHistory) && (0, jsx_runtime_1.jsx)(ui_1.Field, { label: `Content of change for ${revs.length ? 'Rev ' + (revs[0].no + 1) : revNo} (shown on the checksheet)`, children: (0, jsx_runtime_1.jsx)("input", { className: styles_1.inputCls, value: content, onChange: (e) => setContent(e.target.value), placeholder: "e.g. Length tolerance changed from 3mm to 2mm" }) }), error && (0, jsx_runtime_1.jsx)("p", { className: "rounded-md bg-reject-soft text-reject text-sm font-medium p-3", children: error }), (0, jsx_runtime_1.jsxs)("div", { className: "flex flex-wrap gap-2 justify-between", children: [(0, jsx_runtime_1.jsx)("button", { type: "button", className: (0, utils_1.cn)(styles_1.btnGhost, 'h-10 px-3 text-sm'), onClick: () => { if (confirm('Replace everything here with the starter template for this format?'))
                                loadTemplate(); }, children: "Reset to standard template" }), (0, jsx_runtime_1.jsxs)("div", { className: "flex gap-2", children: [(0, jsx_runtime_1.jsx)("button", { type: "button", className: (0, utils_1.cn)(styles_1.btnGhost, 'h-10 px-4'), onClick: onClose, children: "Cancel" }), (0, jsx_runtime_1.jsx)("button", { type: "button", className: (0, utils_1.cn)(styles_1.btnPrimary, 'h-10 px-4'), onClick: save, children: "Save specs" })] })] })] }) }));
}

export { SpecEditor as default };
