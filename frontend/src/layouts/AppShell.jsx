/**
 * AppShell.jsx - THE FRAME AROUND EVERY PAGE
 *
 * Desktop: dark sidebar (New receiving button, menu tree, tools, Settings) + top bar.
 * Phone: top header + bottom tab bar (Home, Inspect, Lot check, Reports, Catalog).
 * The actual page is drawn where <Outlet /> is.
 */
import * as X_1 from "../extras";
import * as jsx_runtime_1 from "react/jsx-runtime";
import * as react_router_dom_1 from "react-router-dom";
import * as lucide_react_1 from "lucide-react";
import * as utils_1 from "../lib/utils";

const items = [
    { to: '/', label: 'Dashboard', short: 'Home', icon: lucide_react_1.LayoutDashboard },
    { to: '/inspections', label: 'Inspections', short: 'Inspect', icon: lucide_react_1.ClipboardCheck },
    { to: '/lot-check', label: 'Lot check', short: 'Lot check', icon: lucide_react_1.Search },
    { to: '/reports', label: 'Reports', short: 'Reports', icon: lucide_react_1.BarChart3 },
    { to: '/catalog', label: 'Catalog', short: 'Catalog', icon: lucide_react_1.Database },
];
function AppShell() {
    return ((0, jsx_runtime_1.jsxs)("div", { className: "min-h-screen md:flex", children: [X_1.h(X_1.GlobalExtras, {}), (0, jsx_runtime_1.jsxs)("aside", { className: "iqc-aside no-print hidden md:flex md:w-56 shrink-0 flex-col bg-brand-dark text-white/80 p-4 sticky top-0 h-screen", children: [(0, jsx_runtime_1.jsxs)("div", { className: "px-2 pt-2 pb-5", children: [(0, jsx_runtime_1.jsx)("div", { className: "font-cond text-3xl font-bold text-white leading-none", children: "IQC" }), (0, jsx_runtime_1.jsx)("div", { className: "text-xs text-white/60 mt-1", children: "Incoming quality control" })] }), (0, jsx_runtime_1.jsxs)(react_router_dom_1.Link, { to: "/inspections/new", className: "flex items-center justify-center gap-2 h-11 rounded-md bg-white text-brand-dark font-semibold mb-4", children: [(0, jsx_runtime_1.jsx)(lucide_react_1.Plus, { size: 18 }), " New receiving"] }), X_1.h('div', { className: 'iqc-nav' }, X_1.h(X_1.NavTree, {})), X_1.h('div', { className: 'iqc-foot' }, X_1.h(X_1.SideTools, {})), (0, jsx_runtime_1.jsxs)(react_router_dom_1.NavLink, { to: "/settings", className: ({ isActive }) => (0, utils_1.cn)('flex items-center gap-3 px-3 py-2.5 text-sm font-medium border-l-[3px]', isActive ? 'border-white bg-white/10 text-white' : 'border-transparent hover:bg-white/5'), children: [(0, jsx_runtime_1.jsx)(lucide_react_1.Settings, { size: 18 }), " Settings"] })] }), (0, jsx_runtime_1.jsxs)("header", { className: "no-print md:hidden sticky top-0 z-10 bg-brand-dark text-white flex items-center justify-between px-4 h-14", style: { paddingTop: 'env(safe-area-inset-top)', boxSizing: 'content-box' }, children: [X_1.h('div', { className: 'flex items-center gap-1' }, X_1.h(X_1.MobileMenu, {}), (0, jsx_runtime_1.jsx)("span", { className: "font-cond text-2xl font-bold", children: "IQC" })), (0, jsx_runtime_1.jsxs)("div", { className: "flex items-center gap-3", children: [X_1.h(X_1.MobileTools, {}), (0, jsx_runtime_1.jsxs)(react_router_dom_1.Link, { to: "/inspections/new", className: "flex items-center gap-1.5 h-9 px-3 rounded-md bg-white text-brand-dark text-sm font-semibold", children: [(0, jsx_runtime_1.jsx)(lucide_react_1.Plus, { size: 16 }), " New"] }), (0, jsx_runtime_1.jsx)(react_router_dom_1.Link, { to: "/settings", "aria-label": "Settings", className: "p-1.5", children: (0, jsx_runtime_1.jsx)(lucide_react_1.Settings, { size: 20 }) })] })] }), X_1.h('div', { className: 'flex-1 min-w-0 flex flex-col' }, X_1.h(X_1.TopBar, {}), (0, jsx_runtime_1.jsx)("main", { className: "app-main flex-1 min-w-0 px-4 py-5 pb-24 md:px-10 md:py-8 md:pb-10 max-w-5xl w-full", children: (0, jsx_runtime_1.jsx)(react_router_dom_1.Outlet, {}) })), (0, jsx_runtime_1.jsx)("nav", { className: "no-print md:hidden fixed bottom-0 inset-x-0 z-10 bg-white border-t border-line grid grid-cols-5", style: { paddingBottom: 'env(safe-area-inset-bottom)' }, children: items.map(({ to, short, icon: Icon }) => ((0, jsx_runtime_1.jsxs)(react_router_dom_1.NavLink, { to: to, end: to === '/', className: ({ isActive }) => (0, utils_1.cn)('relative flex flex-col items-center gap-1 py-2 text-[11px] font-medium border-t-2 -mt-px', isActive ? 'border-brand text-brand' : 'border-transparent text-mute'), children: [(0, jsx_runtime_1.jsx)(Icon, { size: 20 }), short, to === '/lot-check' && X_1.h(X_1.RecheckBadge, { mobile: true })] }, to))) })] }));
}

export { AppShell as default };
