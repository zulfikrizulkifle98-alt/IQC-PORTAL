/**
 * Reports.jsx - REPORTS (/reports)
 *
 * Rejection rate per supplier + part, and the full list of completed results.
 * Can be filtered by supplier. Includes the Excel / PDF export bar and supplier scorecard (from extras.js).
 */
import * as X_1 from "../extras";
import * as jsx_runtime_1 from "react/jsx-runtime";
import * as react_1 from "react";
import * as useStore_1 from "../store/useStore";
import * as ui_1 from "../components/ui";
import * as styles_1 from "../components/styles";
import * as utils_1 from "../lib/utils";

function Reports() {
    const inspections = (0, useStore_1.useStore)((s) => s.inspections);
    const [supplier, setSupplier] = (0, react_1.useState)('');
    const suppliers = Array.from(new Set(inspections.map((i) => i.supplier))).sort();
    const results = inspections
        .filter((i) => i.status === 'complete' && (!supplier || i.supplier === supplier))
        .flatMap((i) => i.lines.flatMap((l) => l.judgment
        ? [{
                key: `${i.id}|${l.partNumber}`,
                date: i.inspectedAt ?? i.dateReceived,
                supplier: i.supplier,
                doNumber: i.doNumber,
                partNumber: l.partNumber,
                partName: l.partName,
                lot: l.lotNumber,
                category: l.category,
                judgment: l.judgment,
            }]
        : []))
        .sort((a, b) => b.date.localeCompare(a.date));
    // rejection rate per supplier + part
    const map = new Map();
    results.forEach((r) => {
        const k = `${r.supplier}|${r.partNumber}`;
        const row = map.get(k) ?? { supplier: r.supplier, partNumber: r.partNumber, partName: r.partName, pass: 0, fail: 0 };
        if (r.judgment === 'pass')
            row.pass += 1;
        else
            row.fail += 1;
        map.set(k, row);
    });
    const rates = Array.from(map.values())
        .map((r) => ({ ...r, rate: (r.fail / (r.pass + r.fail)) * 100 }))
        .sort((a, b) => b.rate - a.rate);
    const th = 'px-4 py-2.5 font-medium whitespace-nowrap';
    const td = 'px-4 py-3 whitespace-nowrap';
    return ((0, jsx_runtime_1.jsxs)("div", { className: "space-y-6", children: [(0, jsx_runtime_1.jsx)(ui_1.PageTitle, { title: "Reports", action: X_1.h(X_1.ExportBar, { results }) }), (0, jsx_runtime_1.jsxs)("select", { className: (0, utils_1.cn)(styles_1.inputCls, 'md:w-72'), value: supplier, onChange: (e) => setSupplier(e.target.value), children: [(0, jsx_runtime_1.jsx)("option", { value: "", children: "All suppliers" }), suppliers.map((s) => (0, jsx_runtime_1.jsx)("option", { children: s }, s))] }), X_1.h(X_1.Scorecard, { results }), results.length === 0 && (0, jsx_runtime_1.jsx)("p", { className: "text-mute", children: "No completed inspections yet." }), results.length > 0 && ((0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsxs)("section", { className: "space-y-2", children: [(0, jsx_runtime_1.jsx)("h2", { className: "font-semibold", children: "Rejection rate by part" }), (0, jsx_runtime_1.jsx)("p", { className: "text-sm text-mute", children: "Each lot of a part counts once, including auto-passed similar lots." }), (0, jsx_runtime_1.jsx)("div", { className: (0, utils_1.cn)(styles_1.panel, 'overflow-x-auto'), children: (0, jsx_runtime_1.jsxs)("table", { className: "w-full text-sm", children: [(0, jsx_runtime_1.jsx)("thead", { className: "bg-paper text-left text-mute", children: (0, jsx_runtime_1.jsx)("tr", { children: ['Supplier', 'Part', 'Pass', 'Fail', 'Rejection rate'].map((h) => (0, jsx_runtime_1.jsx)("th", { className: th, children: h }, h)) }) }), (0, jsx_runtime_1.jsx)("tbody", { className: "divide-y divide-line", children: rates.map((r) => ((0, jsx_runtime_1.jsxs)("tr", { children: [(0, jsx_runtime_1.jsx)("td", { className: (0, utils_1.cn)(td, 'font-medium'), children: r.supplier }), (0, jsx_runtime_1.jsxs)("td", { className: td, children: [r.partNumber, " ", r.partName] }), (0, jsx_runtime_1.jsx)("td", { className: td, children: r.pass }), (0, jsx_runtime_1.jsx)("td", { className: td, children: r.fail }), (0, jsx_runtime_1.jsxs)("td", { className: (0, utils_1.cn)(td, 'font-cond text-xl font-bold', r.rate >= 50 ? 'text-reject' : r.rate > 0 ? 'text-wait' : 'text-pass'), children: [r.rate.toFixed(0), "%"] })] }, `${r.supplier}|${r.partNumber}`))) })] }) })] }), (0, jsx_runtime_1.jsxs)("section", { className: "space-y-2", children: [(0, jsx_runtime_1.jsx)("h2", { className: "font-semibold", children: "Results" }), (0, jsx_runtime_1.jsx)("div", { className: (0, utils_1.cn)(styles_1.panel, 'overflow-x-auto'), children: (0, jsx_runtime_1.jsxs)("table", { className: "w-full text-sm", children: [(0, jsx_runtime_1.jsx)("thead", { className: "bg-paper text-left text-mute", children: (0, jsx_runtime_1.jsx)("tr", { children: ['Date', 'Supplier', 'DO', 'Part', 'Lot', 'Category', 'Result'].map((h) => (0, jsx_runtime_1.jsx)("th", { className: th, children: h }, h)) }) }), (0, jsx_runtime_1.jsx)("tbody", { className: "divide-y divide-line", children: results.map((r) => ((0, jsx_runtime_1.jsxs)("tr", { children: [(0, jsx_runtime_1.jsx)("td", { className: td, children: (0, utils_1.fmtDate)(r.date) }), (0, jsx_runtime_1.jsx)("td", { className: (0, utils_1.cn)(td, 'font-medium'), children: r.supplier }), (0, jsx_runtime_1.jsx)("td", { className: td, children: r.doNumber }), (0, jsx_runtime_1.jsxs)("td", { className: td, children: [r.partNumber, " ", r.partName] }), (0, jsx_runtime_1.jsx)("td", { className: td, children: r.lot }), (0, jsx_runtime_1.jsx)("td", { className: td, children: (0, jsx_runtime_1.jsx)(ui_1.CategoryTag, { cat: r.category }) }), (0, jsx_runtime_1.jsx)("td", { className: td, children: (0, jsx_runtime_1.jsx)(ui_1.ResultTag, { j: r.judgment }) })] }, r.key))) })] }) })] })] }))] }));
}

export { Reports as default };
