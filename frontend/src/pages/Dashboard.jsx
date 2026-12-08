/**
 * Dashboard.jsx - HOME PAGE (/)
 *
 * NOTE: the screen people actually see is X_1.DashboardTable from extras.js (see the export default line).
 * The Dashboard() function below is the older basic version (counts + category bar + latest 5 receivings).
 * It is kept for reference and is not used any more.
 */
import * as X_1 from "../extras";
import * as jsx_runtime_1 from "react/jsx-runtime";
import * as react_router_dom_1 from "react-router-dom";
import * as useStore_1 from "../store/useStore";
import * as InspectionRow_1_ns from "../components/InspectionRow";
import * as ui_1 from "../components/ui";
import * as styles_1 from "../components/styles";
import * as utils_1 from "../lib/utils";

export default X_1.DashboardTable;



const InspectionRow_1 = { default: ("default" in InspectionRow_1_ns ? InspectionRow_1_ns.default : InspectionRow_1_ns) };



const cats = ['new', 'similar', 'recheck'];
function Dashboard() {
    const inspections = (0, useStore_1.useStore)((s) => s.inspections);
    const lines = inspections.flatMap((i) => i.lines);
    const done = inspections.filter((i) => i.status === 'complete');
    const rejected = done.reduce((n, i) => n + i.lines.filter((l) => l.judgment === 'reject').length, 0);
    const pending = inspections.filter((i) => i.status === 'pending');
    const ledger = [
        { label: 'Received', value: inspections.length, tone: '' },
        { label: 'Pending', value: pending.length, tone: 'text-wait' },
        { label: 'Complete', value: done.length, tone: 'text-brand' },
        { label: 'Rejected parts', value: rejected, tone: 'text-reject' },
    ];
    return ((0, jsx_runtime_1.jsxs)("div", { className: "space-y-6", children: [(0, jsx_runtime_1.jsx)(ui_1.PageTitle, { title: "Dashboard", action: (0, jsx_runtime_1.jsx)(react_router_dom_1.Link, { to: "/inspections/new", className: (0, utils_1.cn)(styles_1.btnPrimary, 'hidden md:inline-flex'), children: "New receiving" }) }), (0, jsx_runtime_1.jsx)("div", { className: (0, utils_1.cn)(styles_1.panel, 'grid grid-cols-2 md:grid-cols-4 divide-line divide-x divide-y md:divide-y-0'), children: ledger.map((k) => ((0, jsx_runtime_1.jsxs)("div", { className: "p-4", children: [(0, jsx_runtime_1.jsx)("div", { className: (0, utils_1.cn)('font-cond text-4xl font-bold leading-none', k.tone), children: k.value }), (0, jsx_runtime_1.jsx)("div", { className: "text-sm text-mute mt-1", children: k.label })] }, k.label))) }), (0, jsx_runtime_1.jsxs)("section", { className: (0, utils_1.cn)(styles_1.panel, 'p-4 space-y-3'), children: [(0, jsx_runtime_1.jsx)("h2", { className: "font-semibold", children: "Parts by lot category" }), (0, jsx_runtime_1.jsx)("div", { className: "flex h-3 rounded-full overflow-hidden bg-paper", children: cats.map((c) => {
                            const n = lines.filter((l) => l.category === c).length;
                            return n > 0 ? (0, jsx_runtime_1.jsx)("div", { className: styles_1.catSolid[c], style: { width: `${(n / lines.length) * 100}%` } }, c) : null;
                        }) }), (0, jsx_runtime_1.jsx)("div", { className: "flex flex-wrap gap-x-6 gap-y-1 text-sm", children: cats.map((c) => ((0, jsx_runtime_1.jsxs)("span", { className: "inline-flex items-center gap-2", children: [(0, jsx_runtime_1.jsx)("span", { className: (0, utils_1.cn)('w-2.5 h-2.5 rounded-sm', styles_1.catSolid[c]), "aria-hidden": true }), utils_1.CATEGORY_LABEL[c], " ", (0, jsx_runtime_1.jsx)("b", { className: "font-semibold", children: lines.filter((l) => l.category === c).length })] }, c))) }), lines.length === 0 && (0, jsx_runtime_1.jsx)("p", { className: "text-sm text-mute", children: "No parts entered yet." })] }), (0, jsx_runtime_1.jsxs)("section", { className: "space-y-3", children: [(0, jsx_runtime_1.jsxs)("div", { className: "flex items-baseline justify-between", children: [(0, jsx_runtime_1.jsx)("h2", { className: "font-semibold", children: "Latest receivings" }), (0, jsx_runtime_1.jsx)(react_router_dom_1.Link, { to: "/inspections", className: "text-sm font-medium text-brand", children: "View all" })] }), inspections.length === 0 && (0, jsx_runtime_1.jsx)("p", { className: "text-sm text-mute", children: "Nothing received yet." }), inspections.slice(0, 5).map((i) => (0, jsx_runtime_1.jsx)(InspectionRow_1.default, { insp: i }, i.id))] })] }));
}
