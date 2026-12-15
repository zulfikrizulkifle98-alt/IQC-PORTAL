/**
 * ui.jsx - SMALL REUSABLE SCREEN PIECES
 *
 * Field (label + input), PageTitle, Meta line, StatusBadge, CategoryTag, ResultTag,
 * Stamp (animated New / Similar / Recheck stamp), JudgeBadge (OK / NG).
 */
import * as jsx_runtime_1 from "react/jsx-runtime";
import * as utils_1 from "../lib/utils";
import * as styles_1 from "./styles";
import "../styles/widgets.css";

// every lot stamp has its own colour (styles/widgets.css): New lot = blue, Similar lot = green, Recheck lot = amber
const catStamp = { new: 'cat-stamp cat-new', similar: 'cat-stamp cat-similar', recheck: 'cat-stamp cat-recheck' };
function Field({ label, hint, children }) {
    return ((0, jsx_runtime_1.jsxs)("label", { className: "block", children: [(0, jsx_runtime_1.jsx)("span", { className: "block text-sm font-medium mb-1", children: label }), children, hint && (0, jsx_runtime_1.jsx)("span", { className: "block text-xs text-mute mt-1", children: hint })] }));
}
function PageTitle({ title, sub, action }) {
    return ((0, jsx_runtime_1.jsxs)("div", { className: "flex items-end justify-between gap-3 mb-5", children: [(0, jsx_runtime_1.jsxs)("div", { className: "min-w-0", children: [(0, jsx_runtime_1.jsx)("h1", { className: "font-cond text-3xl font-bold leading-tight", children: title }), sub && (0, jsx_runtime_1.jsx)("div", { className: "text-sm text-mute mt-0.5", children: sub })] }), action] }));
}
function Meta({ items }) {
    return ((0, jsx_runtime_1.jsx)("div", { className: "flex flex-wrap gap-x-4 gap-y-0.5 text-sm text-mute", children: items.filter(Boolean).map((t) => (0, jsx_runtime_1.jsx)("span", { children: t }, typeof t === "string" ? t : "node")) }));
}
function StatusBadge({ status }) {
    const tone = status === 'pending' || status === 'progress' ? 'bg-wait-soft text-wait' : status === 'finished' ? 'st-finished' : 'bg-brand-soft text-brand';
    return ((0, jsx_runtime_1.jsxs)("span", { className: (0, utils_1.cn)('inline-flex items-center gap-1.5 rounded px-2 py-0.5 text-xs font-semibold shrink-0', tone), children: [(0, jsx_runtime_1.jsx)("span", { className: "w-1.5 h-1.5 rounded-full bg-current", "aria-hidden": true }), utils_1.statusLabel[status]] }));
}
function CategoryTag({ cat }) {
    return (0, jsx_runtime_1.jsx)("span", { className: (0, utils_1.cn)('inline-flex rounded px-2 py-0.5 text-xs font-semibold shrink-0', styles_1.catSoft[cat]), children: utils_1.CATEGORY_LABEL[cat] });
}
function ResultTag({ j }) {
    return ((0, jsx_runtime_1.jsx)("span", { className: (0, utils_1.cn)('inline-flex rounded px-2 py-0.5 text-xs font-semibold shrink-0', j === 'pass' ? 'bg-pass-soft text-pass' : 'bg-reject-soft text-reject'), children: j === 'pass' ? 'Pass' : 'Reject' }));
}
// Rubber-stamp verdict for a lot. Re-keyed on category so it animates in each time it changes.
function Stamp({ cat }) {
    return ((0, jsx_runtime_1.jsx)("div", { className: (0, utils_1.cn)('stamp stamp-in inline-block border-4 border-current rounded-md p-1', catStamp[cat]), children: (0, jsx_runtime_1.jsx)("span", { className: "block border-2 border-current rounded px-4 py-1 font-cond font-bold text-4xl uppercase tracking-wide", children: utils_1.CATEGORY_LABEL[cat] }) }, cat));
}
// OK / NG badge used by the checksheet
function JudgeBadge({ value }) {
    const tone = value === 'OK' ? 'bg-pass text-white' : value === 'NG' ? 'bg-reject text-white' : 'bg-mute/70 text-white';
    return (0, jsx_runtime_1.jsx)("span", { className: (0, utils_1.cn)('inline-block min-w-[40px] text-center rounded px-2 py-0.5 text-xs font-bold', tone), children: value });
}

export { Field, PageTitle, Meta, StatusBadge, CategoryTag, ResultTag, Stamp, JudgeBadge };
