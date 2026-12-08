/**
 * Inspections.jsx - LIST OF ALL RECEIVINGS (/inspections)
 *
 * NOTE: the screen actually shown is X_1.InspectionsTable from extras.js (see the export default line).
 * The Inspections() function below is the older version (search box + All/Pending/Complete filter).
 * It is kept for reference and is not used any more.
 */
import * as X_1 from "../extras";
import * as jsx_runtime_1 from "react/jsx-runtime";
import * as react_1 from "react";
import * as react_router_dom_1 from "react-router-dom";
import * as lucide_react_1 from "lucide-react";
import * as useStore_1 from "../store/useStore";
import * as InspectionRow_1_ns from "../components/InspectionRow";
import * as ui_1 from "../components/ui";
import * as styles_1 from "../components/styles";
import * as utils_1 from "../lib/utils";

export default X_1.InspectionsTable;





const InspectionRow_1 = { default: ("default" in InspectionRow_1_ns ? InspectionRow_1_ns.default : InspectionRow_1_ns) };



const filters = ['all', 'pending', 'complete'];
function Inspections() {
    const inspections = (0, useStore_1.useStore)((s) => s.inspections);
    const [filter, setFilter] = (0, react_1.useState)('all');
    const [q, setQ] = (0, react_1.useState)('');
    const list = inspections.filter((i) => {
        if (filter !== 'all' && i.status !== filter)
            return false;
        const t = q.trim().toLowerCase();
        return (!t ||
            [i.supplier, i.doNumber, ...i.lines.flatMap((l) => [l.lotNumber, l.partName, l.partNumber])].some((v) => v.toLowerCase().includes(t)));
    });
    return ((0, jsx_runtime_1.jsxs)("div", { children: [(0, jsx_runtime_1.jsx)(ui_1.PageTitle, { title: "Inspections", action: (0, jsx_runtime_1.jsxs)(react_router_dom_1.Link, { to: "/inspections/new", className: (0, utils_1.cn)(styles_1.btnPrimary, 'hidden md:inline-flex'), children: [(0, jsx_runtime_1.jsx)(lucide_react_1.Plus, { size: 18 }), " New receiving"] }) }), (0, jsx_runtime_1.jsxs)("div", { className: "space-y-3 mb-4", children: [(0, jsx_runtime_1.jsxs)("div", { className: "relative", children: [(0, jsx_runtime_1.jsx)(lucide_react_1.Search, { size: 16, className: "absolute left-3 top-3.5 text-mute" }), (0, jsx_runtime_1.jsx)("input", { value: q, onChange: (e) => setQ(e.target.value), placeholder: "Search supplier, DO, part or lot number", className: (0, utils_1.cn)(styles_1.inputCls, 'pl-9') })] }), (0, jsx_runtime_1.jsx)("div", { className: "inline-grid grid-cols-3 gap-1 bg-white border border-line rounded-md p-1", children: filters.map((f) => ((0, jsx_runtime_1.jsx)("button", { onClick: () => setFilter(f), className: (0, utils_1.cn)('px-5 py-1.5 rounded text-sm font-medium capitalize', filter === f ? 'bg-brand text-white' : 'text-mute'), children: f }, f))) })] }), list.length === 0 && ((0, jsx_runtime_1.jsx)("p", { className: "text-mute py-10 text-center", children: inspections.length === 0 ? 'Nothing received yet. Tap New to record a delivery.' : 'No match. Clear the search or filter.' })), (0, jsx_runtime_1.jsx)("div", { className: "space-y-3", children: list.map((i) => (0, jsx_runtime_1.jsx)(InspectionRow_1.default, { insp: i }, i.id)) })] }));
}
