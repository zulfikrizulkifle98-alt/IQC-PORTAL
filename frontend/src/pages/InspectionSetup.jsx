/**
 * InspectionSetup.jsx - STEP 1 OF 2: MODEL, PARTS, LOT NUMBERS
 *
 * Pick the model, tick the parts that arrived, type each lot number.
 * The app suggests the category automatically: New / Similar (auto pass) / Recheck (last inspected 3+ months ago).
 * Lots that need inspection get a blank checksheet, with the spec copied from the Catalog.
 */
import { DEFAULT_FORMAT, starterSpec } from "../data/formats";
import * as jsx_runtime_1 from "react/jsx-runtime";
import * as react_1 from "react";
import * as react_router_dom_1 from "react-router-dom";
import * as useStore_1 from "../store/useStore";
import * as ui_1 from "../components/ui";
import * as styles_1 from "../components/styles";
import * as checksheet_1 from "../lib/checksheet";
import * as utils_1 from "../lib/utils";
import ReceivingActions from "../components/ReceivingActions";
import ReceiptCheck from "../components/ReceiptCheck";
import { trackerFor } from "../lib/tightened";
import { CollapseToolbar, PartHeader, useCollapse } from "../components/Collapse";

const CATEGORIES = [
    { v: 'new', hint: 'Never received for this part' },
    { v: 'similar', hint: 'Received before. Auto pass' },
    { v: 'recheck', hint: 'Last inspected 3+ months ago' },
];
function InspectionSetup({ insp }) {
    const catalog = (0, useStore_1.useStore)((s) => s.catalog);
    const inspections = (0, useStore_1.useStore)((s) => s.inspections);
    const setup = (0, useStore_1.useStore)((s) => s.setup);
    const [model, setModel] = (0, react_1.useState)('');
    const [picked, setPicked] = (0, react_1.useState)([]);
    const [lots, setLots] = (0, react_1.useState)({});
    const [chosen, setChosen] = (0, react_1.useState)({});
    const col = useCollapse();   // which part cards are folded
    const models = catalog.find((s) => s.supplier === insp.supplier)?.models ?? [];
    const parts = models.find((m) => m.model === model)?.parts ?? [];
    const selected = parts.filter((p) => picked.includes(p.partNumber));
    const lotOf = (pn) => (lots[pn] ?? '').trim();
    const info = (pn) => lotOf(pn) ? (0, utils_1.suggestCategory)(inspections, lotOf(pn), insp.id, insp.supplier, model, pn) : null;
    const catOf = (pn) => info(pn)?.category ?? null;   // decided by the lot history, cannot be changed by hand
    const ready = insp.receipt?.received === true && selected.length > 0 && selected.every((p) => lotOf(p.partNumber) && catOf(p.partNumber));
    const toggle = (pn) => setPicked((p) => (p.includes(pn) ? p.filter((x) => x !== pn) : [...p, pn]));
    const submit = (e) => {
        e.preventDefault();
        if (!ready)
            return;
        setup(insp.id, {
            model,
            lines: selected.map((p) => {
                const category = catOf(p.partNumber);
                return {
                    lotNumber: lotOf(p.partNumber),
                    category,
                    partNumber: p.partNumber,
                    partName: p.partName,
                    qty: '',
                    uom: p.uom ?? 'PCS',
                    aqlQty: '',
                    aqlUom: p.aqlUom ?? 'PCS',
                    perAql: p.perAql ?? 0,
                    convUom: p.uom ?? 'PCS',
                    coa: '',
                    ok: '',
                    ng: '',
                    judgment: category === 'similar' ? 'pass' : null,
                    // lots that need inspection get a checksheet (specs copied from the catalog part)
                    ...(category === 'similar' ? {} : { spec: { ...(p.spec ?? starterSpec(p.format)), format: p.format || DEFAULT_FORMAT, sampling: trackerFor(useStore_1.useStore.getState().inspections, insp.supplier, p.partNumber, insp.id).defaultMode }, sheet: (0, checksheet_1.newSheet)((0, utils_1.today)()) }),
                };
            }),
        });
    };
    return ((0, jsx_runtime_1.jsxs)("form", { onSubmit: submit, className: "max-w-xl space-y-4", children: [(0, jsx_runtime_1.jsx)(ui_1.PageTitle, { title: "Continue inspection", sub: "Step 1 of 2: model, parts and lot numbers" }), (0, jsx_runtime_1.jsxs)("div", { className: (0, utils_1.cn)(styles_1.panel, 'p-4'), children: [(0, jsx_runtime_1.jsx)("div", { className: "font-semibold text-[17px]", children: insp.supplier }), (0, jsx_runtime_1.jsx)(ui_1.Meta, { items: [`DO ${insp.doNumber}`, `Received ${(0, utils_1.fmtDate)(insp.dateReceived)}`] })] }), (0, jsx_runtime_1.jsx)(ReceivingActions, { insp }), (0, jsx_runtime_1.jsx)(ReceiptCheck, { insp }), (0, jsx_runtime_1.jsxs)("div", { className: (0, utils_1.cn)(styles_1.panel, 'p-4 space-y-4'), children: [(0, jsx_runtime_1.jsx)(ui_1.Field, { label: "Model", children: (0, jsx_runtime_1.jsxs)("select", { required: true, className: styles_1.inputCls, value: model, onChange: (e) => { setModel(e.target.value); setPicked([]); setLots({}); setChosen({}); }, children: [(0, jsx_runtime_1.jsx)("option", { value: "", children: models.length ? 'Select model' : 'No models for this supplier' }), models.map((m) => (0, jsx_runtime_1.jsx)("option", { children: m.model }, m.model))] }) }), models.length === 0 && ((0, jsx_runtime_1.jsxs)("p", { className: "text-sm text-mute", children: [(0, jsx_runtime_1.jsx)(react_router_dom_1.Link, { to: "/catalog", className: "text-brand font-medium", children: "Add models and parts in Catalog" }), ", then come back."] })), model && ((0, jsx_runtime_1.jsxs)("div", { className: "space-y-2", children: [(0, jsx_runtime_1.jsx)("div", { className: "text-sm font-medium", children: "Parts received (select one or more)" }), parts.length === 0 && (0, jsx_runtime_1.jsx)("p", { className: "text-sm text-mute", children: "This model has no parts yet. Add them in Catalog." }), parts.map((p) => ((0, jsx_runtime_1.jsxs)("label", { className: (0, utils_1.cn)('flex items-center gap-3 rounded-md border px-3 py-2.5 cursor-pointer', picked.includes(p.partNumber) ? 'border-brand bg-brand-soft' : 'border-line bg-white'), children: [(0, jsx_runtime_1.jsx)("input", { type: "checkbox", className: "w-5 h-5 shrink-0 accent-brand", checked: picked.includes(p.partNumber), onChange: () => toggle(p.partNumber) }), p.image && (0, jsx_runtime_1.jsx)("img", { src: p.image, alt: "", className: "w-10 h-10 rounded object-cover shrink-0" }), (0, jsx_runtime_1.jsxs)("span", { className: "text-sm", children: [(0, jsx_runtime_1.jsx)("b", { className: "font-semibold", children: p.partNumber }), " ", p.partName] })] }, p.partNumber)))] }))] }), (0, jsx_runtime_1.jsx)(CollapseToolbar, { keys: selected.map((p) => p.partNumber), c: col }), selected.map((p) => {
                const i = info(p.partNumber);
                const cat = catOf(p.partNumber);
                const na = (0, utils_1.isNaLot)(lotOf(p.partNumber));
                return ((0, jsx_runtime_1.jsxs)("div", { className: (0, utils_1.cn)(styles_1.panel, 'p-4 space-y-3'), children: [(0, jsx_runtime_1.jsx)(PartHeader, { image: p.image, title: p.partNumber, name: p.partName, open: !col.isClosed(p.partNumber), onToggle: () => col.toggle(p.partNumber), sub: lotOf(p.partNumber) ? `Lot ${na ? 'N/A' : lotOf(p.partNumber)}` : 'Lot number needed', tags: cat ? (0, jsx_runtime_1.jsx)(ui_1.CategoryTag, { cat }) : null }), !col.isClosed(p.partNumber) && (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)(ui_1.Field, { label: "Lot number", children: (0, jsx_runtime_1.jsx)("input", { required: true, className: styles_1.inputCls, disabled: na, value: lots[p.partNumber] ?? '', onChange: (e) => setLots((x) => ({ ...x, [p.partNumber]: e.target.value })) }) }), (0, jsx_runtime_1.jsxs)("label", { className: "flex items-center gap-2 text-sm cursor-pointer", children: [(0, jsx_runtime_1.jsx)("input", { type: "checkbox", className: "w-5 h-5 accent-brand", checked: na, onChange: (e) => setLots((x) => ({ ...x, [p.partNumber]: e.target.checked ? utils_1.NA_LOT : '' })) }), "N/A: this part has no lot number"] }), i && ((0, jsx_runtime_1.jsxs)("div", { className: (0, utils_1.cn)('rounded-md p-3 text-sm', styles_1.catSoft[i.category]), children: [(0, jsx_runtime_1.jsxs)("b", { className: "font-semibold", children: [utils_1.CATEGORY_LABEL[i.category], "."] }), ' ', na ? 'No lot number to compare, so a part without a lot number is a new lot every time.' : utils_1.CATEGORY_NOTE[i.category], i.last && (0, jsx_runtime_1.jsxs)("span", { className: "block mt-0.5", children: ["Last inspected ", (0, utils_1.fmtDate)(i.last), "."] })] })), (0, jsx_runtime_1.jsx)("div", { className: "grid gap-2 md:grid-cols-3", children: CATEGORIES.map((c) => ((0, jsx_runtime_1.jsxs)("button", { type: "button", disabled: true, "aria-disabled": true, className: (0, utils_1.cn)('text-left rounded-md border p-2.5 cat-locked', cat === c.v ? styles_1.catSelected[c.v] : 'border-line bg-white'), children: [(0, jsx_runtime_1.jsx)("div", { className: "font-semibold text-sm", children: utils_1.CATEGORY_LABEL[c.v] }), (0, jsx_runtime_1.jsx)("div", { className: "text-xs text-mute mt-0.5", children: c.hint })] }, c.v))) })] })] }, p.partNumber));
            }), (0, jsx_runtime_1.jsx)("button", { type: "submit", disabled: !ready, className: (0, utils_1.cn)(styles_1.btnPrimary, 'w-full'), children: insp.receipt?.received === true ? "Next: enter quantities" : "Mark the goods as received first" })] }));
}

export { InspectionSetup as default };
