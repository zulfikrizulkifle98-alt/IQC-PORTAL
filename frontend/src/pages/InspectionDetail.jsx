/**
 * InspectionDetail.jsx - ONE RECEIVING (/inspections/:id)
 *
 * A small switch. If the receiving has no parts yet -> show InspectionSetup (step 1).
 * Once parts exist -> show InspectionResult (step 2).
 */
import * as jsx_runtime_1 from "react/jsx-runtime";
import * as react_router_dom_1 from "react-router-dom";
import * as useStore_1 from "../store/useStore";
import * as InspectionSetup_1_ns from "./InspectionSetup";
import * as InspectionResult_1_ns from "./InspectionResult";

const InspectionSetup_1 = { default: ("default" in InspectionSetup_1_ns ? InspectionSetup_1_ns.default : InspectionSetup_1_ns) };
const InspectionResult_1 = { default: ("default" in InspectionResult_1_ns ? InspectionResult_1_ns.default : InspectionResult_1_ns) };
function InspectionDetail() {
    const { id = '' } = (0, react_router_dom_1.useParams)();
    const insp = (0, useStore_1.useStore)((s) => s.inspections.find((i) => i.id === id));
    if (!insp) {
        return ((0, jsx_runtime_1.jsxs)("div", { className: "space-y-3", children: [(0, jsx_runtime_1.jsx)("p", { children: "This inspection no longer exists." }), (0, jsx_runtime_1.jsx)(react_router_dom_1.Link, { to: "/inspections", className: "text-brand font-medium", children: "Back to inspections" })] }));
    }
    return insp.lines.length === 0 ? (0, jsx_runtime_1.jsx)(InspectionSetup_1.default, { insp: insp }) : (0, jsx_runtime_1.jsx)(InspectionResult_1.default, { insp: insp });
}

export { InspectionDetail as default };
