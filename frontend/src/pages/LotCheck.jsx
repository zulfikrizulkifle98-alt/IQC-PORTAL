/**
 * LotCheck.jsx - "LOT CHECK" (/lot-check)
 *
 * Answers: "Is this lot New, Similar (no inspection) or Recheck?" before anything is received.
 * Method 1 (ByPart): choose supplier, model, part, then type the lot number.
 * Method 2 (BySearch): type a lot number and search across every part.
 * Shows a stamp, the last inspected date and the date it becomes recheck.
 */
import * as X_1 from "../extras";
import * as jsx_runtime_1 from "react/jsx-runtime";
import * as react_1 from "react";
import * as lucide_react_1 from "lucide-react";
import * as useStore_1 from "../store/useStore";
import * as styles_1 from "../components/styles";
import * as ui_1 from "../components/ui";
import * as utils_1 from "../lib/utils";

const NA_NOTE = 'No lot number (N/A): a part without a lot number is a new lot every time. Full inspection.';
// Verdict block shared by both methods: stamp, note, last inspected / recheck date.
function Verdict({ cat, last, na }) {
    const due = last ? (0, utils_1.recheckDate)(last) : null;
    return ((0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsxs)("div", { className: "py-3", children: [(0, jsx_runtime_1.jsx)(ui_1.Stamp, { cat: cat }), (0, jsx_runtime_1.jsx)("p", { className: "mt-3 font-medium", children: na ? NA_NOTE : utils_1.CATEGORY_NOTE[cat] })] }), last && due && ((0, jsx_runtime_1.jsxs)("div", { className: "grid grid-cols-2 gap-3 border-t border-line pt-3", children: [(0, jsx_runtime_1.jsxs)("div", { children: [(0, jsx_runtime_1.jsx)("div", { className: "text-xs text-mute", children: "Last inspected" }), (0, jsx_runtime_1.jsx)("div", { className: "font-semibold", children: (0, utils_1.fmtDate)(last) })] }), (0, jsx_runtime_1.jsxs)("div", { children: [(0, jsx_runtime_1.jsx)("div", { className: "text-xs text-mute", children: cat === 'recheck' ? 'Recheck due since' : 'Becomes recheck on' }), (0, jsx_runtime_1.jsx)("div", { className: "font-semibold", children: (0, utils_1.fmtDate)(due) })] })] }))] }));
}
/* Method 1: pick supplier, model and part, then type the lot number. */
function ByPart({ inspections }) {
    const catalog = (0, useStore_1.useStore)((s) => s.catalog);
    const [supplier, setSupplier] = (0, react_1.useState)('');
    const [model, setModel] = (0, react_1.useState)('');
    const [partNumber, setPartNumber] = (0, react_1.useState)('');
    const [lot, setLot] = (0, react_1.useState)('');
    const models = catalog.find((s) => s.supplier === supplier)?.models ?? [];
    const parts = models.find((m) => m.model === model)?.parts ?? [];
    const part = parts.find((p) => p.partNumber === partNumber);
    const ready = !!part && lot.trim() !== '';
    const sug = ready ? (0, utils_1.suggestCategory)(inspections, lot, '', supplier, model, partNumber) : null;
    const history = ready ? (0, utils_1.lotHistory)(inspections, lot, supplier, model, partNumber) : [];
    const uom = part?.uom ?? 'PCS';
    const aqlUom = part?.aqlUom ?? 'PCS';
    return ((0, jsx_runtime_1.jsxs)("div", { className: "grid gap-4 md:grid-cols-[minmax(0,360px)_1fr] items-start", children: [(0, jsx_runtime_1.jsxs)("div", { className: (0, utils_1.cn)(styles_1.panel, 'p-4 space-y-3'), children: [(0, jsx_runtime_1.jsx)(ui_1.Field, { label: "Supplier", children: (0, jsx_runtime_1.jsxs)("select", { className: styles_1.inputCls, value: supplier, onChange: (e) => { setSupplier(e.target.value); setModel(''); setPartNumber(''); }, children: [(0, jsx_runtime_1.jsx)("option", { value: "", children: "Select supplier" }), catalog.map((s) => (0, jsx_runtime_1.jsx)("option", { children: s.supplier }, s.supplier))] }) }), (0, jsx_runtime_1.jsx)(ui_1.Field, { label: "Model", children: (0, jsx_runtime_1.jsxs)("select", { className: styles_1.inputCls, disabled: !supplier, value: model, onChange: (e) => { setModel(e.target.value); setPartNumber(''); }, children: [(0, jsx_runtime_1.jsx)("option", { value: "", children: supplier ? 'Select model' : 'Select a supplier first' }), models.map((m) => (0, jsx_runtime_1.jsx)("option", { children: m.model }, m.model))] }) }), (0, jsx_runtime_1.jsx)(ui_1.Field, { label: "Part", children: (0, jsx_runtime_1.jsxs)("select", { className: styles_1.inputCls, disabled: !model, value: partNumber, onChange: (e) => setPartNumber(e.target.value), children: [(0, jsx_runtime_1.jsx)("option", { value: "", children: model ? 'Select part' : 'Select a model first' }), parts.map((p) => (0, jsx_runtime_1.jsxs)("option", { value: p.partNumber, children: [p.partNumber, " ", p.partName] }, p.partNumber))] }) }), (0, jsx_runtime_1.jsx)(ui_1.Field, { label: "Lot number", children: (0, jsx_runtime_1.jsx)("input", { className: styles_1.inputCls, disabled: !part, value: lot, onChange: (e) => setLot(e.target.value) }) })] }), !ready || !part || !sug ? ((0, jsx_runtime_1.jsx)("div", { className: (0, utils_1.cn)(styles_1.panel, 'p-6 text-mute text-sm'), children: "Choose the supplier, model and part, then type the lot number. The result appears here straight away." })) : ((0, jsx_runtime_1.jsxs)("div", { className: (0, utils_1.cn)(styles_1.panel, 'p-4 space-y-4'), children: [(0, jsx_runtime_1.jsxs)("div", { className: "flex items-center gap-3", children: [part.image && (0, jsx_runtime_1.jsx)("img", { src: part.image, alt: part.partName, className: "w-20 h-20 rounded-md object-cover shrink-0" }), (0, jsx_runtime_1.jsxs)("div", { className: "min-w-0", children: [(0, jsx_runtime_1.jsxs)("div", { className: "font-semibold text-[17px]", children: [part.partNumber, " ", (0, jsx_runtime_1.jsx)("span", { className: "font-normal text-mute", children: part.partName })] }), (0, jsx_runtime_1.jsx)(ui_1.Meta, { items: [`Lot ${lot.trim()}`, `Received in ${uom}`, uom !== aqlUom && `AQL counted in ${aqlUom}`, uom !== aqlUom && !!part.perAql && `1 ${aqlUom} = ${part.perAql} ${uom}`] })] })] }), (0, jsx_runtime_1.jsx)(Verdict, { cat: sug.category, last: sug.last, na: (0, utils_1.isNaLot)(lot) }), (0, jsx_runtime_1.jsxs)("div", { className: "border-t border-line pt-3 space-y-2", children: [(0, jsx_runtime_1.jsxs)("div", { className: "text-sm font-medium", children: ["Earlier receivings of this lot (", history.length, ")"] }), history.length === 0 && (0, jsx_runtime_1.jsx)("p", { className: "text-sm text-mute", children: "None found for this supplier, model and part." }), history.map((h, idx) => ((0, jsx_runtime_1.jsxs)("div", { className: "flex items-center justify-between gap-2 text-sm", children: [(0, jsx_runtime_1.jsxs)("span", { children: [(0, utils_1.fmtDate)(h.date), ", DO ", h.doNumber] }), (0, jsx_runtime_1.jsxs)("span", { className: "flex items-center gap-1.5", children: [(0, jsx_runtime_1.jsx)(ui_1.CategoryTag, { cat: h.category }), h.judgment ? (0, jsx_runtime_1.jsx)(ui_1.ResultTag, { j: h.judgment }) : (0, jsx_runtime_1.jsx)("span", { className: "text-xs text-mute", children: "Pending" })] })] }, idx)))] })] }))] }));
}
/* Method 2: type a lot number and search every part, then narrow with filters. */
function BySearch({ inspections }) {
    const catalog = (0, useStore_1.useStore)((s) => s.catalog);
    const [input, setInput] = (0, react_1.useState)('');
    const [term, setTerm] = (0, react_1.useState)(null);
    const [fSupplier, setFSupplier] = (0, react_1.useState)('');
    const [fModel, setFModel] = (0, react_1.useState)('');
    const [fPart, setFPart] = (0, react_1.useState)('');
    const search = (e) => {
        e.preventDefault();
        setTerm(input.trim().toLowerCase());
        setFSupplier('');
        setFModel('');
        setFPart('');
    };
    // every supplier + model + part that has received a lot number containing the search text
    const groups = new Map();
    if (term) {
        inspections.forEach((i) => i.lines.forEach((l) => {
            const key = l.lotNumber.trim().toLowerCase();
            if ((0, utils_1.isNaLot)(l.lotNumber) || !key.includes(term))
                return;
            const k = [i.supplier, i.model, l.partNumber, key].join('|');
            const m = groups.get(k) ?? { supplier: i.supplier, model: i.model, partNumber: l.partNumber, partName: l.partName, lot: l.lotNumber.trim(), times: 0 };
            m.times += 1;
            groups.set(k, m);
        }));
    }
    const found = Array.from(groups.values()).sort((a, b) => Number(b.lot.toLowerCase() === term) - Number(a.lot.toLowerCase() === term) || a.lot.localeCompare(b.lot));
    const uniq = (xs) => Array.from(new Set(xs)).sort();
    const suppliers = uniq(found.map((m) => m.supplier));
    const models = uniq(found.filter((m) => !fSupplier || m.supplier === fSupplier).map((m) => m.model));
    const parts = found.filter((m) => (!fSupplier || m.supplier === fSupplier) && (!fModel || m.model === fModel));
    const partOptions = Array.from(new Map(parts.map((m) => [m.partNumber, m.partName])).entries());
    const shown = found.filter((m) => (!fSupplier || m.supplier === fSupplier) && (!fModel || m.model === fModel) && (!fPart || m.partNumber === fPart));
    return ((0, jsx_runtime_1.jsxs)("div", { className: "space-y-4", children: [(0, jsx_runtime_1.jsxs)("form", { onSubmit: search, className: (0, utils_1.cn)(styles_1.panel, 'p-4 flex gap-2'), children: [(0, jsx_runtime_1.jsx)("input", { className: styles_1.inputCls, value: input, onChange: (e) => setInput(e.target.value), placeholder: "Type a lot number", "aria-label": "Lot number" }), (0, jsx_runtime_1.jsxs)("button", { type: "submit", disabled: !input.trim(), className: (0, utils_1.cn)(styles_1.btnPrimary, 'shrink-0'), children: [(0, jsx_runtime_1.jsx)(lucide_react_1.Search, { size: 18 }), " Search"] })] }), term === null && ((0, jsx_runtime_1.jsxs)("div", { className: "space-y-2", children: [(0, jsx_runtime_1.jsx)("p", { className: "text-sm text-mute", children: "Search a lot number across every supplier, model and part. You can filter the results afterwards." }), (0, jsx_runtime_1.jsx)("div", { className: "flex flex-wrap gap-2", "aria-label": "Stamp colours", children: ['new', 'similar', 'recheck'].map((c) => (0, jsx_runtime_1.jsx)(ui_1.CategoryTag, { cat: c }, c)) })] })), term !== null && found.length === 0 && ((0, jsx_runtime_1.jsxs)("div", { className: (0, utils_1.cn)(styles_1.panel, 'p-4 space-y-1'), children: [(0, jsx_runtime_1.jsxs)("div", { className: "font-semibold", children: ["No receiving found with lot number \"", input.trim(), "\""] }), (0, jsx_runtime_1.jsx)(Verdict, { cat: 'new', last: null, na: false }), (0, jsx_runtime_1.jsx)("p", { className: "text-sm text-mute", children: "It has not been received for any part, so it would be a new lot. To check one specific part, use the By part method." })] })), found.length > 0 && ((0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsxs)("div", { className: "grid gap-2 md:grid-cols-3", children: [(0, jsx_runtime_1.jsxs)("select", { className: styles_1.inputCls, value: fSupplier, onChange: (e) => { setFSupplier(e.target.value); setFModel(''); setFPart(''); }, children: [(0, jsx_runtime_1.jsx)("option", { value: "", children: "All suppliers" }), suppliers.map((s) => (0, jsx_runtime_1.jsx)("option", { children: s }, s))] }), (0, jsx_runtime_1.jsxs)("select", { className: styles_1.inputCls, value: fModel, onChange: (e) => { setFModel(e.target.value); setFPart(''); }, children: [(0, jsx_runtime_1.jsx)("option", { value: "", children: "All models" }), models.map((m) => (0, jsx_runtime_1.jsx)("option", { children: m }, m))] }), (0, jsx_runtime_1.jsxs)("select", { className: styles_1.inputCls, value: fPart, onChange: (e) => setFPart(e.target.value), children: [(0, jsx_runtime_1.jsx)("option", { value: "", children: "All parts" }), partOptions.map(([pn, name]) => (0, jsx_runtime_1.jsxs)("option", { value: pn, children: [pn, " ", name] }, pn))] })] }), (0, jsx_runtime_1.jsxs)("p", { className: "text-sm text-mute", children: [shown.length, " match(es)"] })] })), (0, jsx_runtime_1.jsx)("div", { className: "grid gap-4 md:grid-cols-2 items-start", children: shown.map((m) => {
                    const sug = (0, utils_1.suggestCategory)(inspections, m.lot, '', m.supplier, m.model, m.partNumber);
                    const image = catalog.find((s) => s.supplier === m.supplier)?.models.find((x) => x.model === m.model)?.parts.find((p) => p.partNumber === m.partNumber)?.image;
                    return ((0, jsx_runtime_1.jsxs)("div", { className: (0, utils_1.cn)(styles_1.panel, 'p-4 space-y-3'), children: [(0, jsx_runtime_1.jsxs)("div", { className: "flex items-center gap-3", children: [image && (0, jsx_runtime_1.jsx)("img", { src: image, alt: m.partName, className: "w-16 h-16 rounded-md object-cover shrink-0" }), (0, jsx_runtime_1.jsxs)("div", { className: "min-w-0", children: [(0, jsx_runtime_1.jsxs)("div", { className: "font-semibold", children: [m.partNumber, " ", (0, jsx_runtime_1.jsx)("span", { className: "font-normal text-mute", children: m.partName })] }), (0, jsx_runtime_1.jsx)(ui_1.Meta, { items: [m.supplier, m.model, X_1.h(X_1.LotLink, { lot: m.lot }), `Received ${m.times} time(s)`] })] })] }), (0, jsx_runtime_1.jsx)(Verdict, { cat: sug.category, last: sug.last, na: false })] }, [m.supplier, m.model, m.partNumber, m.lot].join('|')));
                }) })] }));
}
function LotCheck() {
    const inspections = (0, useStore_1.useStore)((s) => s.inspections);
    const [mode, setMode] = (0, react_1.useState)('part');
    return ((0, jsx_runtime_1.jsxs)("div", { className: "space-y-4", children: [(0, jsx_runtime_1.jsx)(ui_1.PageTitle, { title: "Lot check", sub: "Read the lot number on the part, then see how to treat it." }), (0, jsx_runtime_1.jsx)("div", { className: "inline-grid grid-cols-2 gap-1 bg-white border border-line rounded-md p-1", children: [['part', 'By part'], ['search', 'Search lot number']].map(([v, label]) => ((0, jsx_runtime_1.jsx)("button", { onClick: () => setMode(v), className: (0, utils_1.cn)('px-4 py-1.5 rounded text-sm font-medium', mode === v ? 'bg-brand text-white' : 'text-mute'), children: label }, v))) }), mode === 'part' ? (0, jsx_runtime_1.jsx)(ByPart, { inspections: inspections }) : (0, jsx_runtime_1.jsx)(BySearch, { inspections: inspections })] }));
}

export { LotCheck as default };
