/**
 * Checksheet.jsx - ONE LOT'S CHECKSHEET (/inspections/:id/sheet/:idx)
 *
 * Three tabs: Key in (type measurements and defects), Summary (totals and verdict), Checksheet (the printed
 * FR-QM-016(c) A4 form). Also has zoom, Print / Save PDF and Export Excel.
 * Everything typed is saved onto the part line in the store.
 * Only an inspector can key in a draft checksheet. After "Submit" it goes to an executive (verify) and then a
 * manager (approve); see components/ApprovalPanel.jsx. Locked sheets are shown read-only.
 */
import * as X_1 from "../extras";
import * as jsx_runtime_1 from "react/jsx-runtime";
import * as react_1 from "react";
import * as react_router_dom_1 from "react-router-dom";
import * as lucide_react_1 from "lucide-react";
import * as useStore_1 from "../store/useStore";
import * as ChecksheetEntry_1_ns from "../components/ChecksheetEntry";
import * as ChecksheetForm_1_ns from "../components/ChecksheetForm";
import * as ChecksheetSummary_1_ns from "../components/ChecksheetSummary";
import * as styles_1 from "../components/styles";
import * as ui_1 from "../components/ui";
import * as checksheet_1 from "../lib/checksheet";
import ApprovalPanel from "../components/ApprovalPanel";
import { useAuth } from "../api/authContext";
import { canKeyIn, returnedNote } from "../lib/approval";
import * as utils_1 from "../lib/utils";
import { DEFAULT_FORMAT, FORMATS, FORMAT_KEYS, starterSpec, layoutOf } from "../data/formats";
// Changing the form format: a part still on the untouched starter checkpoints (and no readings keyed in yet) gets the new format's starter checkpoints; a customised spec keeps its checkpoints and only changes the printed form.
const plain = (sp) => JSON.stringify({ ...sp, format: undefined });
const specForFormat = (spec, next, started) => (!started && plain(spec) === plain(starterSpec(spec.format)) ? starterSpec(next) : { ...spec, format: next });

const ChecksheetEntry_1 = { default: ("default" in ChecksheetEntry_1_ns ? ChecksheetEntry_1_ns.default : ChecksheetEntry_1_ns) };
const ChecksheetForm_1 = { default: ("default" in ChecksheetForm_1_ns ? ChecksheetForm_1_ns.default : ChecksheetForm_1_ns) };
const ChecksheetSummary_1 = { default: ("default" in ChecksheetSummary_1_ns ? ChecksheetSummary_1_ns.default : ChecksheetSummary_1_ns) };




const ZOOMS = [0.4, 0.6, 0.8, 1];
function overallOf(spec, sheet, lotQty) {
    return (0, checksheet_1.computeOverall)((0, checksheet_1.computeVisual)(sheet, spec, lotQty), (0, checksheet_1.computeDim)(sheet, spec, lotQty));
}
function Checksheet() {
    const { id = '', idx = '' } = (0, react_router_dom_1.useParams)();
    const insp = (0, useStore_1.useStore)((s) => s.inspections.find((i) => i.id === id));
    const catalog = (0, useStore_1.useStore)((s) => s.catalog);
    const updateLine = (0, useStore_1.useStore)((s) => s.updateLine);
    const { user } = useAuth();
    // inspectors start on the key-in tab; executives and managers (who only sign) start on the summary, where the verify / approve button is
    const [tab, setTab] = (0, react_1.useState)(user.role === 'inspector' || user.role === 'admin' ? 'entry' : 'summary');
    const [zoom, setZoom] = (0, react_1.useState)(0.6);
    // moving between Key in / Summary / Checksheet always starts at the top of the page
    // opening a checksheet (or moving on to the next part) always starts at the top, on the key-in tab
    (0, react_1.useEffect)(() => { window.scrollTo({ top: 0 }); if (canKeyIn(user.role, line)) setTab('entry'); }, [id, idx]);
    const firstTab = (0, react_1.useRef)(true);
    (0, react_1.useEffect)(() => { if (firstTab.current) { firstTab.current = false; return; } window.scrollTo({ top: 0, behavior: 'smooth' }); }, [tab]);
    const line = insp?.lines[Number(idx)];
    if (!insp || !line) {
        return ((0, jsx_runtime_1.jsxs)("div", { className: "space-y-3", children: [(0, jsx_runtime_1.jsx)("p", { children: "This checksheet no longer exists." }), (0, jsx_runtime_1.jsx)(react_router_dom_1.Link, { to: "/inspections", className: "text-brand font-medium", children: "Back to inspections" })] }));
    }
    const part = catalog.find((s) => s.supplier === insp.supplier)?.models.find((m) => m.model === insp.model)?.parts.find((p) => p.partNumber === line.partNumber);
    // the form format (child part, backing material or fibre): the line's own, else the catalog part's, else child part
    const baseSpec = line.spec ?? part?.spec ?? checksheet_1.DEFAULT_SPEC;
    const spec = FORMATS[baseSpec.format] ? baseSpec : { ...baseSpec, format: part?.format && FORMATS[part.format] ? part.format : DEFAULT_FORMAT };
    const sheet = line.sheet ?? checksheet_1.EMPTY_SHEET;
    const lotQty = (0, utils_1.aqlLotSize)(line).value;
    const change = (patch) => updateLine(insp.id, line.partNumber, { spec, sheet: { ...(line.sheet ?? (0, checksheet_1.newSheet)((0, utils_1.today)())), ...patch } });
    const back = (0, jsx_runtime_1.jsx)(react_router_dom_1.Link, { to: `/inspections/${insp.id}`, className: "text-sm font-medium text-brand", children: "Back to results" });
    if (lotQty < 1) {
        return ((0, jsx_runtime_1.jsxs)("div", { className: "max-w-lg space-y-3", children: [(0, jsx_runtime_1.jsx)(ui_1.PageTitle, { title: "Checksheet", sub: `${line.partNumber} ${line.partName}` }), (0, jsx_runtime_1.jsxs)("div", { className: (0, utils_1.cn)(styles_1.panel, 'p-4 space-y-2'), children: [(0, jsx_runtime_1.jsx)("p", { children: "Enter the quantity received (and the lot size for AQL) on the results page first. The checksheet needs it to work out how many pieces to inspect." }), back] })] }));
    }
    // the inspector submits from the Summary tab (right after "Done"); executives and managers sign from the top, as before
    const prevSubmitted = (0, react_router_dom_1.useLocation)().state?.prevSubmitted;
    const keyer = canKeyIn(user.role, line);
    const returned = returnedNote(line);
    const panelEl = X_1.h(ApprovalPanel, { insp, line, sheet, ready: ['OK', 'NG'].includes(overallOf(spec, sheet, lotQty)) });
    return ((0, jsx_runtime_1.jsxs)("div", { children: [(0, jsx_runtime_1.jsxs)("div", { className: "no-print", children: [(0, jsx_runtime_1.jsx)(ui_1.PageTitle, { title: "Checksheet", sub: (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [insp.supplier, ", ", line.partNumber, " ", line.partName, ", lot ", line.lotNumber] }), action: X_1.h('div', { className: 'flex items-center gap-2' }, X_1.h(X_1.LotExcelButton, { insp, line, spec, sheet, lotQty }), (0, jsx_runtime_1.jsxs)("button", { type: "button", className: (0, utils_1.cn)(styles_1.btnPrimary, 'hidden md:inline-flex'), onClick: () => window.print(), children: [(0, jsx_runtime_1.jsx)(lucide_react_1.Printer, { size: 18 }), " Print / Save PDF"] })) }), (0, jsx_runtime_1.jsxs)("div", { className: "flex flex-wrap items-center justify-between gap-3 mb-4", children: [(0, jsx_runtime_1.jsx)("div", { className: "inline-grid grid-cols-3 gap-1 bg-white border border-line rounded-md p-1", children: [['entry', 'Key in'], ['summary', 'Summary'], ['sheet', 'Checksheet']].map(([v, label]) => ((0, jsx_runtime_1.jsx)("button", { onClick: () => setTab(v), className: (0, utils_1.cn)('px-4 py-1.5 rounded text-sm font-medium', tab === v ? 'bg-brand text-white' : 'text-mute'), children: label }, v))) }), (0, jsx_runtime_1.jsxs)("div", { className: "flex items-center gap-3", children: [back, (0, jsx_runtime_1.jsxs)("button", { type: "button", className: (0, utils_1.cn)(styles_1.btnPrimary, 'h-10 px-3 text-sm md:hidden'), onClick: () => window.print(), children: [(0, jsx_runtime_1.jsx)(lucide_react_1.Printer, { size: 16 }), " Print"] })] })] }), canKeyIn(user.role, line) && (0, jsx_runtime_1.jsxs)("label", { className: "flex flex-wrap items-center gap-2 text-sm mb-4", children: [(0, jsx_runtime_1.jsx)("span", { className: "font-medium", children: "Form format" }), (0, jsx_runtime_1.jsx)("select", { className: (0, utils_1.cn)(styles_1.inputCls, "w-auto h-9"), value: spec.format, onChange: (e) => updateLine(insp.id, line.partNumber, { spec: specForFormat(spec, e.target.value, !!line.sheet) }), children: FORMAT_KEYS.map((k) => (0, jsx_runtime_1.jsx)("option", { value: k, children: `${FORMATS[k].label} (${FORMATS[k].formNo})` }, k)) }), (0, jsx_runtime_1.jsx)("span", { className: "text-mute", children: "The printed checksheet follows this format." })] }), !part?.spec && ((0, jsx_runtime_1.jsxs)("p", { className: "rounded-md bg-wait-soft text-wait text-sm p-3 mb-4", children: ["This part uses the standard template specs. Set its real checkpoints and limits in ", (0, jsx_runtime_1.jsx)(react_router_dom_1.Link, { to: "/catalog", className: "font-semibold underline", children: "Catalog" }), " before relying on the result."] }))] }), keyer ? (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [prevSubmitted && tab === 'entry' && (0, jsx_runtime_1.jsx)("div", { className: "sub-done mb-3", role: "status", children: (0, jsx_runtime_1.jsxs)("span", { children: [(0, jsx_runtime_1.jsx)("b", { children: "" + prevSubmitted + " submitted for verification." }), " Now inspecting the next part."] }) }), returned && tab !== 'summary' && (0, jsx_runtime_1.jsx)("div", { className: "apv-returned no-print mb-3", role: "status", children: (0, jsx_runtime_1.jsxs)("span", { children: [(0, jsx_runtime_1.jsxs)("b", { children: ["Returned by ", returned.name || returned.by, ":"] }), " ", returned.note] }) })] }) : panelEl, (0, jsx_runtime_1.jsx)("section", { className: (0, utils_1.cn)('no-print max-w-4xl', tab !== 'entry' && 'hidden'), children: X_1.h('div', canKeyIn(user.role, line) ? null : { inert: '', className: 'sheet-lock' }, (0, jsx_runtime_1.jsx)(ChecksheetEntry_1.default, { key: id + '/' + idx, spec: spec, sheet: sheet, lotQty: lotQty, onChange: change, onDone: () => setTab('summary'), signers: ['checkedBy'] })) }), (0, jsx_runtime_1.jsx)("section", { className: (0, utils_1.cn)('no-print max-w-4xl', tab !== 'summary' && 'hidden'), children: [(0, jsx_runtime_1.jsx)(ChecksheetSummary_1.default, { spec: spec, sheet: sheet, lotQty: lotQty, lotUom: line.aqlUom, onEdit: () => setTab('entry'), onSheet: () => setTab('sheet'), onPrint: () => window.print() }, 'sum'), keyer && (0, jsx_runtime_1.jsx)("div", { className: "mt-4", children: panelEl }, 'sub')] }), (0, jsx_runtime_1.jsxs)("section", { className: (0, utils_1.cn)('pane-sheet', tab !== 'sheet' && 'hidden'), children: [(0, jsx_runtime_1.jsxs)("div", { className: "no-print flex items-center gap-2 mb-2 text-sm text-mute", children: [(0, jsx_runtime_1.jsx)("span", { children: "Preview size" }), ZOOMS.map((z) => ((0, jsx_runtime_1.jsxs)("button", { type: "button", onClick: () => setZoom(z), className: (0, utils_1.cn)('px-2.5 py-1 rounded border', zoom === z ? 'bg-brand border-brand text-white' : 'border-line bg-white'), children: [Math.round(z * 100), "%"] }, z))), (0, jsx_runtime_1.jsxs)("span", { className: "ml-auto inline-flex items-center gap-2", children: ["Overall ", (0, jsx_runtime_1.jsx)(ui_1.JudgeBadge, { value: overallOf(spec, sheet, lotQty) })] })] }), (0, jsx_runtime_1.jsx)("div", { className: "overflow-auto", children: (0, jsx_runtime_1.jsx)("div", { className: (0, utils_1.cn)('sheet-wrap', layoutOf(spec).orientation === 'landscape' && 'land'), style: { zoom }, children: (0, jsx_runtime_1.jsx)(ChecksheetForm_1.default, { info: {
                                    supplier: insp.supplier, partName: line.partName, partNumber: line.partNumber, doNumber: insp.doNumber,
                                    lotNumber: line.lotNumber, dateReceived: insp.dateReceived, lotQty, image: part?.image,
                                }, spec: spec, sheet: sheet }) }) })] })] }));
}

export { Checksheet as default };
