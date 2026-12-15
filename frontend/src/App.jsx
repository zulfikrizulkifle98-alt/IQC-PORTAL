/**
 * App.jsx - LIST OF PAGES (ROUTES)
 *
 * Says which page opens for which web address, e.g. /inspections -> Inspections page,
 * /lot-check -> Lot check page, /catalog -> Catalog page.
 * To add a new page: create it in src/pages/, then add one <Route> line here.
 * AppShell (the sidebar + top bar frame) wraps every page.
 */
import * as X_1 from "./extras";
import * as jsx_runtime_1 from "react/jsx-runtime";
import * as react_router_dom_1 from "react-router-dom";
import * as AppShell_1_ns from "./layouts/AppShell";
import PrintPack from "./pages/PrintPack";
import Archive from "./pages/Archive";
import * as Dashboard_1_ns from "./pages/Dashboard";
import * as Inspections_1_ns from "./pages/Inspections";
import * as InspectionDetail_1_ns from "./pages/InspectionDetail";
import * as NewInspection_1_ns from "./pages/NewInspection";
import * as Reports_1_ns from "./pages/Reports";
import * as Catalog_1_ns from "./pages/Catalog";
import * as LotCheck_1_ns from "./pages/LotCheck";
import * as Checksheet_1_ns from "./pages/Checksheet";
import * as Settings_1_ns from "./pages/Settings";
import Users from "./pages/Users";
import Approvals from "./pages/Approvals";

const AppShell_1 = { default: ("default" in AppShell_1_ns ? AppShell_1_ns.default : AppShell_1_ns) };
const Dashboard_1 = { default: ("default" in Dashboard_1_ns ? Dashboard_1_ns.default : Dashboard_1_ns) };
const Inspections_1 = { default: ("default" in Inspections_1_ns ? Inspections_1_ns.default : Inspections_1_ns) };
const InspectionDetail_1 = { default: ("default" in InspectionDetail_1_ns ? InspectionDetail_1_ns.default : InspectionDetail_1_ns) };
const NewInspection_1 = { default: ("default" in NewInspection_1_ns ? NewInspection_1_ns.default : NewInspection_1_ns) };
const Reports_1 = { default: ("default" in Reports_1_ns ? Reports_1_ns.default : Reports_1_ns) };
const Catalog_1 = { default: ("default" in Catalog_1_ns ? Catalog_1_ns.default : Catalog_1_ns) };
const LotCheck_1 = { default: ("default" in LotCheck_1_ns ? LotCheck_1_ns.default : LotCheck_1_ns) };
const Checksheet_1 = { default: ("default" in Checksheet_1_ns ? Checksheet_1_ns.default : Checksheet_1_ns) };
const Settings_1 = { default: ("default" in Settings_1_ns ? Settings_1_ns.default : Settings_1_ns) };
function App() {
    return ((0, jsx_runtime_1.jsx)(react_router_dom_1.Routes, { children: (0, jsx_runtime_1.jsxs)(react_router_dom_1.Route, { element: (0, jsx_runtime_1.jsx)(AppShell_1.default, {}), children: [(0, jsx_runtime_1.jsx)(react_router_dom_1.Route, { index: true, element: (0, jsx_runtime_1.jsx)(Dashboard_1.default, {}) }), (0, jsx_runtime_1.jsx)(react_router_dom_1.Route, { path: "inspections", element: (0, jsx_runtime_1.jsx)(Inspections_1.default, {}) }), (0, jsx_runtime_1.jsx)(react_router_dom_1.Route, { path: "inspections/new", element: (0, jsx_runtime_1.jsx)(NewInspection_1.default, {}) }), (0, jsx_runtime_1.jsx)(react_router_dom_1.Route, { path: "inspections/:id", element: (0, jsx_runtime_1.jsx)(InspectionDetail_1.default, {}) }), (0, jsx_runtime_1.jsx)(react_router_dom_1.Route, { path: "lot-check", element: (0, jsx_runtime_1.jsx)(LotCheck_1.default, {}) }), (0, jsx_runtime_1.jsx)(react_router_dom_1.Route, { path: "inspections/:id/sheet/:idx", element: (0, jsx_runtime_1.jsx)(Checksheet_1.default, {}) }), (0, jsx_runtime_1.jsx)(react_router_dom_1.Route, { path: "archive", element: (0, jsx_runtime_1.jsx)(Archive, {}) }), (0, jsx_runtime_1.jsx)(react_router_dom_1.Route, { path: "print/:ids", element: (0, jsx_runtime_1.jsx)(PrintPack, {}) }), (0, jsx_runtime_1.jsx)(react_router_dom_1.Route, { path: "reports", element: (0, jsx_runtime_1.jsx)(Reports_1.default, {}) }), (0, jsx_runtime_1.jsx)(react_router_dom_1.Route, { path: "catalog", element: (0, jsx_runtime_1.jsx)(Catalog_1.default, {}) }), (0, jsx_runtime_1.jsx)(react_router_dom_1.Route, { path: "aql", element: X_1.h(X_1.AqlPage, {}) }), (0, jsx_runtime_1.jsx)(react_router_dom_1.Route, { path: "approvals", element: (0, jsx_runtime_1.jsx)(Approvals, {}) }), (0, jsx_runtime_1.jsx)(react_router_dom_1.Route, { path: "users", element: (0, jsx_runtime_1.jsx)(Users, {}) }), (0, jsx_runtime_1.jsx)(react_router_dom_1.Route, { path: "settings", element: (0, jsx_runtime_1.jsx)(Settings_1.default, {}) }), (0, jsx_runtime_1.jsx)(react_router_dom_1.Route, { path: "*", element: (0, jsx_runtime_1.jsx)(react_router_dom_1.Navigate, { to: "/", replace: true }) })] }) }));
}

export { App as default };
