/**
 * NewInspection.jsx - "NEW RECEIVING" FORM (/inspections/new)
 *
 * First step when a delivery arrives: key in date received, supplier (from Catalog) and DO number.
 * Saves it as PENDING. The parts and lots are entered later in InspectionSetup.
 */
import * as jsx_runtime_1 from "react/jsx-runtime";
import * as react_1 from "react";
import * as react_router_dom_1 from "react-router-dom";
import * as useStore_1 from "../store/useStore";
import * as ui_1 from "../components/ui";
import * as styles_1 from "../components/styles";
import * as utils_1 from "../lib/utils";

function NewInspection() {
    const add = (0, useStore_1.useStore)((s) => s.addInspection);
    const catalog = (0, useStore_1.useStore)((s) => s.catalog);
    const nav = (0, react_router_dom_1.useNavigate)();
    const [dateReceived, setDate] = (0, react_1.useState)((0, utils_1.today)());
    const [supplier, setSupplier] = (0, react_1.useState)('');
    const [doNumber, setDo] = (0, react_1.useState)('');
    const submit = (e) => {
        e.preventDefault();
        add({ dateReceived, supplier, doNumber: doNumber.trim() });
        nav('/inspections');
    };
    return ((0, jsx_runtime_1.jsxs)("div", { className: "max-w-lg", children: [(0, jsx_runtime_1.jsx)(ui_1.PageTitle, { title: "New receiving", sub: "Record what arrived. It waits as Pending until you continue the inspection." }), (0, jsx_runtime_1.jsxs)("form", { onSubmit: submit, className: (0, utils_1.cn)(styles_1.panel, 'p-4 space-y-4'), children: [(0, jsx_runtime_1.jsx)(ui_1.Field, { label: "Date received", children: (0, jsx_runtime_1.jsx)("input", { required: true, type: "date", className: styles_1.inputCls, value: dateReceived, onChange: (e) => setDate(e.target.value) }) }), (0, jsx_runtime_1.jsx)(ui_1.Field, { label: "Supplier", hint: catalog.length === 0 && (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: ["No suppliers yet. ", (0, jsx_runtime_1.jsx)(react_router_dom_1.Link, { to: "/catalog", className: "text-brand font-medium", children: "Add one in Catalog" }), "."] }), children: (0, jsx_runtime_1.jsxs)("select", { required: true, className: styles_1.inputCls, value: supplier, onChange: (e) => setSupplier(e.target.value), children: [(0, jsx_runtime_1.jsx)("option", { value: "", children: "Select supplier" }), catalog.map((s) => (0, jsx_runtime_1.jsx)("option", { children: s.supplier }, s.supplier))] }) }), (0, jsx_runtime_1.jsx)(ui_1.Field, { label: "DO number", children: (0, jsx_runtime_1.jsx)("input", { required: true, className: styles_1.inputCls, value: doNumber, onChange: (e) => setDo(e.target.value) }) }), (0, jsx_runtime_1.jsx)("button", { type: "submit", className: (0, utils_1.cn)(styles_1.btnPrimary, 'w-full'), children: "Save as pending" })] })] }));
}

export { NewInspection as default };
