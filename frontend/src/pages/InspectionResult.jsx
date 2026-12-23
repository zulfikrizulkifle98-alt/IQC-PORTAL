/**
 * InspectionResult.jsx - STEP 2 OF 2: QUANTITIES AND RESULTS
 *
 * For each part line: key in quantity received, UOM, lot size for AQL, COA, then open its checksheet.
 * The "Finish" button only unlocks when every line is complete (similar lots just need a quantity;
 * other lots need the checksheet to reach OK, or NG with a disposition chosen).
 */
import { lotStatus, stageOf } from "../lib/approval";
import * as X_1 from "../extras";
import * as jsx_runtime_1 from "react/jsx-runtime";
import * as react_router_dom_1 from "react-router-dom";
import * as react_1 from "react";
import * as useStore_1 from "../store/useStore";
import * as styles_1 from "../components/styles";
import * as ui_1 from "../components/ui";
import * as checksheet_1 from "../lib/checksheet";
import * as utils_1 from "../lib/utils";
import ReceivingActions from "../components/ReceivingActions";
import PrintPackButton from "../components/PrintPackButton";
import SupplierReport from "../components/SupplierReport";
import SamplingPlan from "../components/SamplingPlan";
import ReceiptCheck from "../components/ReceiptCheck";
import { CollapseToolbar, PartHeader, useCollapse } from "../components/Collapse";

function InspectionResult({ insp }) {
    const nav = (0, react_router_dom_1.useNavigate)();
    const catalog = (0, useStore_1.useStore)((s) => s.catalog);
    const updateLine = (0, useStore_1.useStore)((s) => s.updateLine);
    const finish = (0, useStore_1.useStore)((s) => s.finish);
    const resetSetup = (0, useStore_1.useStore)((s) => s.resetSetup);
    const col = useCollapse();   // which part cards are folded
    const catalogParts = catalog.find((s) => s.supplier === insp.supplier)?.models.find((m) => m.model === insp.model)?.parts ?? [];
    // Similar lots are auto-passed: only the received quantity is needed.
    // Other lots are inspected on the checksheet, which must reach OK or NG.
    const complete = insp.lines.every((l) => {
        if (l.category === 'similar')
            return Number(l.qty) > 0;
        const cs = (0, checksheet_1.lineSheet)(l);
        const checked = cs.overall === 'OK' || (cs.overall === 'NG' && cs.sheet.status !== '');
        return Number(l.qty) > 0 && (0, utils_1.aqlLotSize)(l).value > 0 && l.coa !== '' && checked && stageOf(l) !== 'draft';
    });
    // arriving here right after "Submit for verification": confirm it and point at the Finish button
    const loc = (0, react_router_dom_1.useLocation)();
    const justSubmitted = loc.state && loc.state.justSubmitted;
    // step 2 always opens at the top with every part folded to one line (parts that were already submitted show their status)
    (0, react_1.useEffect)(() => {
        window.scrollTo({ top: 0 });
        col.collapseAll(insp.lines.map((l) => l.partNumber));
    }, [insp.id]);
    return ((0, jsx_runtime_1.jsxs)("div", { className: "max-w-2xl space-y-4", children: [justSubmitted && (0, jsx_runtime_1.jsx)("div", { className: "sub-done", role: "status", children: (0, jsx_runtime_1.jsxs)("span", { children: [(0, jsx_runtime_1.jsx)("b", { children: "Submitted for verification." }), " " + justSubmitted + " is now with the executive. ", complete ? "All parts are done: press Finish inspection below." : "Finish the other parts, then press Finish inspection."] }) }), (0, jsx_runtime_1.jsx)(ui_1.PageTitle, { title: "Enter results", sub: "Step 2 of 2: quantities, then inspect each lot on its checksheet", action: (0, jsx_runtime_1.jsx)(ui_1.StatusBadge, { status: lotStatus(insp) }) }), X_1.h(X_1.InspectionDate, { insp }), (0, jsx_runtime_1.jsxs)("div", { className: (0, utils_1.cn)(styles_1.panel, 'p-4'), children: [(0, jsx_runtime_1.jsx)("div", { className: "font-semibold text-[17px]", children: insp.supplier }), (0, jsx_runtime_1.jsx)(ui_1.Meta, { items: [`DO ${insp.doNumber}`, insp.model, `Received ${(0, utils_1.fmtDate)(insp.dateReceived)}`] })] }), (0, jsx_runtime_1.jsx)(ReceiptCheck, { insp }), (0, jsx_runtime_1.jsx)(PrintPackButton, { insp }), (0, jsx_runtime_1.jsx)(ReceivingActions, { insp }), (0, jsx_runtime_1.jsx)(CollapseToolbar, { keys: insp.lines.map((l) => l.partNumber), c: col }), insp.lines.map((l, index) => {
                const similar = l.category === 'similar';
                const part = catalogParts.find((p) => p.partNumber === l.partNumber);
                const lot = (0, utils_1.aqlLotSize)(l);
                const cs = (0, checksheet_1.lineSheet)(l);
                const set = (patch) => updateLine(insp.id, l.partNumber, patch);
                const started = cs.visual.inspected > 0 || cs.dim.inspected > 0;
                return ((0, jsx_runtime_1.jsxs)("section", { className: (0, utils_1.cn)(styles_1.panel, 'p-4 space-y-4'), children: [(0, jsx_runtime_1.jsx)(PartHeader, { image: part?.image, size: 'w-14 h-14', title: l.partNumber, name: l.partName, open: !col.isClosed(l.partNumber), onToggle: () => col.toggle(l.partNumber), sub: `Lot ${l.lotNumber}${Number(l.qty) > 0 ? `, ${l.qty} ${l.uom}` : ''}`, tags: (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [similar ? (0, jsx_runtime_1.jsx)(ui_1.ResultTag, { j: 'pass' }) : started ? (0, jsx_runtime_1.jsx)(ui_1.JudgeBadge, { value: cs.overall }) : null, (0, jsx_runtime_1.jsx)(ui_1.CategoryTag, { cat: l.category }), !similar && stageOf(l) !== 'draft' && (0, jsx_runtime_1.jsx)("span", { className: "stage-tag st-" + stageOf(l), children: { submitted: 'Submitted for verification', verified: 'Verified', approved: 'Approved' }[stageOf(l)] })] }) }), !col.isClosed(l.partNumber) && (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsxs)("div", { className: "grid grid-cols-2 gap-3", children: [(0, jsx_runtime_1.jsx)(ui_1.Field, { label: "Qty received", children: (0, jsx_runtime_1.jsx)("input", { type: "number", min: 0, step: "any", inputMode: "decimal", className: styles_1.inputCls, value: l.qty, onChange: (e) => set({ qty: e.target.value }) }) }), (0, jsx_runtime_1.jsx)(ui_1.Field, { label: "UOM", children: (0, jsx_runtime_1.jsx)("select", { className: styles_1.inputCls, value: l.uom, onChange: (e) => set({ uom: e.target.value }), children: utils_1.RECEIVE_UOMS.map((u) => (0, jsx_runtime_1.jsx)("option", { children: u }, u)) }) })] }), similar ? ((0, jsx_runtime_1.jsx)("div", { className: (0, utils_1.cn)("rounded-md p-3 text-sm font-medium", styles_1.catSoft.similar), children: "Similar lot: no inspection needed. Judgment is Pass." })) : ((0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [l.uom !== l.aqlUom && (lot.auto ? ((0, jsx_runtime_1.jsxs)("p", { className: "text-sm text-mute", children: [Number(l.qty) || 0, " ", l.uom, " at ", l.perAql, " ", l.uom, " per ", l.aqlUom, " makes", ' ', (0, jsx_runtime_1.jsxs)("b", { className: "font-semibold text-ink", children: [lot.value, " ", l.aqlUom] }), " (rounded up). The checksheet uses this as the lot size."] })) : ((0, jsx_runtime_1.jsx)(ui_1.Field, { label: `Lot size for the checksheet (number of ${l.aqlUom})`, hint: "No conversion set for this part. Set one in Catalog to calculate it automatically.", children: (0, jsx_runtime_1.jsx)("input", { type: "number", min: 1, inputMode: "numeric", className: styles_1.inputCls, value: l.aqlQty, onChange: (e) => set({ aqlQty: e.target.value }) }) }))), (0, jsx_runtime_1.jsx)(ui_1.Field, { label: "COA status", children: (0, jsx_runtime_1.jsxs)("select", { className: styles_1.inputCls, value: l.coa, onChange: (e) => set({ coa: e.target.value }), children: [(0, jsx_runtime_1.jsx)("option", { value: "", children: "Select COA status" }), (0, jsx_runtime_1.jsx)("option", { value: "received", children: "Received" }), (0, jsx_runtime_1.jsx)("option", { value: "not-received", children: "Not received" }), (0, jsx_runtime_1.jsx)("option", { value: "not-required", children: "Not required" })] }) }), (0, jsx_runtime_1.jsxs)("div", { className: "rounded-md border border-line bg-paper p-3 space-y-3", children: [(0, jsx_runtime_1.jsxs)("div", { className: "flex items-center justify-between gap-2", children: [(0, jsx_runtime_1.jsx)("div", { className: "text-sm font-medium", children: "Inspection checksheet" }), (0, jsx_runtime_1.jsx)(ui_1.JudgeBadge, { value: cs.overall })] }), cs.visual.plan && cs.dim.plan ? ((0, jsx_runtime_1.jsxs)("div", { className: "grid grid-cols-2 gap-3 text-sm", children: [(0, jsx_runtime_1.jsxs)("div", { children: [(0, jsx_runtime_1.jsxs)("div", { className: "text-xs text-mute", children: ["Visual, check ", cs.visual.plan.n, " pieces"] }), (0, jsx_runtime_1.jsxs)("div", { className: "font-semibold", children: [cs.visual.inspected, " done, ", cs.visual.defectives, " defective"] }), (0, jsx_runtime_1.jsxs)("div", { className: "text-xs text-mute", children: ["Accept ", cs.visual.plan.ac, ", reject ", cs.visual.plan.re] })] }), (0, jsx_runtime_1.jsxs)("div", { children: [(0, jsx_runtime_1.jsxs)("div", { className: "text-xs text-mute", children: ["Dimensional, measure ", cs.dim.plan.n, " samples"] }), (0, jsx_runtime_1.jsxs)("div", { className: "font-semibold", children: [cs.dim.inspected, " done, ", cs.dim.defectives, " defective"] }), (0, jsx_runtime_1.jsxs)("div", { className: "text-xs text-mute", children: ["Accept ", cs.dim.plan.ac, ", reject ", cs.dim.plan.re] })] })] })) : ((0, jsx_runtime_1.jsx)("p", { className: "text-sm text-mute", children: "Enter the quantity to see how many pieces to inspect." })), (cs.overall === 'OK' || cs.overall === 'NG') && (() => {
                                            const d = (0, checksheet_1.dispositionOf)(cs.overall, cs.sheet.status);
                                            return (0, jsx_runtime_1.jsxs)("p", { className: (0, utils_1.cn)('text-sm font-semibold', { pass: 'text-pass', reject: 'text-reject', wait: 'text-wait', mute: 'text-mute' }[d.tone]), children: ["Disposition: ", d.label] });
                                        })(), (0, jsx_runtime_1.jsx)(SamplingPlan, { insp, line: l }), (0, jsx_runtime_1.jsx)(SupplierReport, { insp, line: l }), !part?.spec && (0, jsx_runtime_1.jsx)("p", { className: "text-xs text-wait", children: "This part uses the standard template specs. Set its real specs in Catalog." }), lot.value >= 1 ? ((0, jsx_runtime_1.jsx)(react_router_dom_1.Link, { to: `/inspections/${insp.id}/sheet/${index}`, className: (0, utils_1.cn)(styles_1.btnPrimary, 'w-full'), children: started ? 'Continue checksheet' : 'Open checksheet' })) : ((0, jsx_runtime_1.jsx)("p", { className: "text-sm text-mute", children: "The checksheet opens once the quantity is entered." }))] })] }))] })] }, l.partNumber));
            }), (0, jsx_runtime_1.jsxs)("div", { className: "grid grid-cols-2 gap-3", children: [(0, jsx_runtime_1.jsx)("button", { className: styles_1.btnGhost, onClick: () => { if (confirm('Go back and pick different parts? Entered results and checksheets for this inspection will be cleared.'))
                            resetSetup(insp.id); }, children: "Change parts" }), (0, jsx_runtime_1.jsx)("button", { "data-finish": true, disabled: !complete, className: styles_1.btnPrimary, onClick: () => { finish(insp.id); const done = useStore_1.useStore.getState().inspections.find((i) => i.id === insp.id); X_1.verdict(done && done.lines.some((l) => l.judgment === 'reject') ? 'reject' : 'pass'); nav('/inspections'); }, children: insp.status === 'pending' ? 'Finish inspection' : 'Update result' })] }), !complete && (0, jsx_runtime_1.jsx)("p", { className: "text-sm text-mute", children: "Each part needs its quantity and COA status. Its checksheet must reach OK, or NG with ON HOLD or REJECTED chosen, and then be submitted for verification. Finish inspection unlocks after that." })] }));
}

export { InspectionResult as default };
