/**
 * InspectionRow.jsx - ONE ROW CARD IN A RECEIVING LIST
 *
 * Shows supplier, DO number, date received, status and the part chips (with Pass / Reject once complete).
 * Clicking it opens the receiving.
 */
import { lotStatus } from "../lib/approval";
import * as jsx_runtime_1 from "react/jsx-runtime";
import * as react_router_dom_1 from "react-router-dom";
import * as utils_1 from "../lib/utils";
import * as ui_1 from "./ui";

// Part names for a DO. Once the inspection is complete each part shows Pass or Reject.
function PartChips({ insp }) {
    const done = insp.status === 'complete';
    if (insp.lines.length === 0) {
        return (0, jsx_runtime_1.jsx)("p", { className: "text-sm text-mute", children: "Parts not entered yet. Open to continue." });
    }
    return ((0, jsx_runtime_1.jsx)("div", { className: "flex flex-wrap gap-1.5", children: insp.lines.map((l) => {
            const tone = !done || !l.judgment ? 'bg-paper text-ink' : l.judgment === 'pass' ? 'bg-pass-soft text-pass' : 'bg-reject-soft text-reject';
            return ((0, jsx_runtime_1.jsxs)("span", { className: (0, utils_1.cn)('inline-flex items-center gap-2 rounded px-2 py-1 text-xs', tone), children: [(0, jsx_runtime_1.jsx)("span", { className: "font-medium", children: l.partName }), done && l.judgment && ((0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)("span", { className: "w-px h-3 bg-current opacity-30", "aria-hidden": true }), (0, jsx_runtime_1.jsx)("span", { className: "font-semibold", children: l.judgment === 'pass' ? 'Pass' : 'Reject' })] }))] }, l.partNumber));
        }) }));
}
function InspectionRow({ insp }) {
    return ((0, jsx_runtime_1.jsxs)(react_router_dom_1.Link, { to: `/inspections/${insp.id}`, className: "flex bg-white border border-line rounded-lg overflow-hidden hover:border-brand", children: [(0, jsx_runtime_1.jsx)("span", { className: (0, utils_1.cn)('w-1.5 shrink-0', insp.status === 'complete' ? 'bg-brand' : 'bg-wait'), "aria-hidden": true }), (0, jsx_runtime_1.jsxs)("div", { className: "flex-1 min-w-0 p-4 space-y-2", children: [(0, jsx_runtime_1.jsxs)("div", { className: "flex items-start justify-between gap-3", children: [(0, jsx_runtime_1.jsxs)("div", { className: "min-w-0", children: [(0, jsx_runtime_1.jsx)("div", { className: "font-semibold text-[17px] truncate", children: insp.supplier }), (0, jsx_runtime_1.jsx)(ui_1.Meta, { items: [`DO ${insp.doNumber}`, `Received ${(0, utils_1.fmtDate)(insp.dateReceived)}`] })] }), (0, jsx_runtime_1.jsx)(ui_1.StatusBadge, { status: lotStatus(insp) })] }), (0, jsx_runtime_1.jsx)(PartChips, { insp: insp })] })] }));
}

export { InspectionRow as default };
