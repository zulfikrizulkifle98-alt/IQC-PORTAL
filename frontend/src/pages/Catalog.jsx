/**
 * Catalog.jsx - MASTER DATA (/catalog)
 *
 * Where suppliers, models and parts are created, edited and deleted.
 * Per part: part number/name, UOM, AQL UOM and the conversion between them, photo, the CHECKSHEET FORMAT
 * (child part / backing material / fiber, see data/formats.js) and the checksheet spec
 * (edited through SpecEditor). Receivings can only use suppliers/parts that exist here.
 */
import * as jsx_runtime_1 from "react/jsx-runtime";
import * as react_1 from "react";
import * as lucide_react_1 from "lucide-react";
import * as useStore_1 from "../store/useStore";
import * as image_1 from "../lib/image";
import CatalogPhotoPreview from "../components/CatalogPhotoPreview";
import { FORMATS, FORMAT_KEYS, DEFAULT_FORMAT, starterSpec } from "../data/formats";
import "../styles/widgets.css";
import SupplierRegion from "../components/SupplierRegion";
import * as ui_1 from "../components/ui";
import * as SpecEditor_1_ns from "../components/SpecEditor";
import RevisionPanel from "../components/RevisionPanel";
import { useAuth } from "../api/authContext";
import { makeDraft, currentNo, nextNo, dotDate, signOf } from "../lib/specRev";
import * as styles_1 from "../components/styles";
import * as utils_1 from "../lib/utils";
import CatalogImport from "../components/CatalogImport";
import CatalogList, { SetupFlag } from "../components/CatalogList";
import { setupIssue } from "../lib/importSheet";

const SpecEditor_1 = { default: ("default" in SpecEditor_1_ns ? SpecEditor_1_ns.default : SpecEditor_1_ns) };


const same = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();
const small = 'w-full h-8 px-1.5 rounded border border-line bg-white text-xs text-ink';
const TABS = [
    { v: 'supplier', label: 'Add supplier' },
    { v: 'model', label: 'Add model' },
    { v: 'part', label: 'Add part' },
];
// Text input that keeps what you type (so "1.5" works) and reports a positive number or nothing.
function PerInput({ value, onCommit }) {
    const [t, setT] = (0, react_1.useState)(value === undefined ? '' : String(value));
    return ((0, jsx_runtime_1.jsx)("input", { type: "text", inputMode: "decimal", placeholder: "0", value: t, className: "w-16 h-8 px-1.5 rounded border border-line bg-white text-xs text-ink", onChange: (e) => {
            setT(e.target.value);
            const n = parseFloat(e.target.value);
            onCommit(Number.isFinite(n) && n > 0 ? n : undefined);
        } }));
}
function Catalog() {
    const { catalog, addSupplier, addModel, addPart, updatePart, removeSupplier, removeModel, removePart } = (0, useStore_1.useStore)();
    const [msg, setMsg] = (0, react_1.useState)(null);
    const [viewing, setViewing] = (0, react_1.useState)(null);
    const [editing, setEditing] = (0, react_1.useState)(null);
    const [revPart, setRevPart] = (0, react_1.useState)(null);
    const { user } = useAuth();
    const canEdit = ['admin', 'executive', 'manager'].includes(user.role);   // inspectors (and viewers) can only look at master data
    // filters
    const [fSupplier, setFSupplier] = (0, react_1.useState)('');
    const [fModel, setFModel] = (0, react_1.useState)('');
    const [q, setQ] = (0, react_1.useState)('');
    const [onlySetup, setOnlySetup] = (0, react_1.useState)(false);
    const [importing, setImporting] = (0, react_1.useState)(false);
    const [view, setViewRaw] = (0, react_1.useState)(() => { try { return localStorage.getItem('iqc-catalog-view') === 'list' ? 'list' : 'cards'; } catch (e) { return 'cards'; } });
    const setView = (v) => { setViewRaw(v); try { localStorage.setItem('iqc-catalog-view', v); } catch (e) { /* ignore */ } };
    // add forms
    const [tab, setTab] = (0, react_1.useState)('part');
    const [newSupplier, setNewSupplier] = (0, react_1.useState)('');
    const [newRegion, setNewRegion] = (0, react_1.useState)('');
    const [previewPart, setPreviewPart] = (0, react_1.useState)(null);
    const [mSupplier, setMSupplier] = (0, react_1.useState)('');
    const [newModel, setNewModel] = (0, react_1.useState)('');
    const [pSupplier, setPSupplier] = (0, react_1.useState)('');
    const [pModel, setPModel] = (0, react_1.useState)('');
    const [pNumber, setPNumber] = (0, react_1.useState)('');
    const [pName, setPName] = (0, react_1.useState)('');
    const [pUom, setPUom] = (0, react_1.useState)('PCS');
    const [pAqlUom, setPAqlUom] = (0, react_1.useState)('PCS');
    const [pPer, setPPer] = (0, react_1.useState)('');
    const [pFormat, setPFormat] = (0, react_1.useState)(DEFAULT_FORMAT);
    const [pImage, setPImage] = (0, react_1.useState)();
    const fModels = catalog.find((s) => s.supplier === fSupplier)?.models ?? [];
    const pModels = catalog.find((s) => s.supplier === pSupplier)?.models ?? [];
    const all = catalog.flatMap((s) => s.models.flatMap((m) => m.parts.map((p) => ({ supplier: s.supplier, model: m.model, ...p }))));
    const t = q.trim().toLowerCase();
    const shown = all.filter((p) => (!fSupplier || p.supplier === fSupplier) &&
        (!fModel || p.model === fModel) &&
        (!onlySetup || setupIssue(p)) &&
        (!t || p.partNumber.toLowerCase().includes(t) || p.partName.toLowerCase().includes(t)));
    const needCount = all.filter((p) => setupIssue(p)).length;
    const fail = (text) => setMsg({ ok: false, text });
    const ok = (text) => setMsg({ ok: true, text });
    const readImage = async (file) => {
        if (!file)
            return undefined;
        try {
            return await (0, image_1.fileToDataUrl)(file);
        }
        catch (err) {
            fail(err instanceof Error ? err.message : 'Could not read the image.');
            return undefined;
        }
    };
    const onSupplier = (e) => {
        e.preventDefault();
        const name = newSupplier.trim();
        if (catalog.some((s) => same(s.supplier, name)))
            return fail(`Supplier "${name}" already exists.`);
        addSupplier(name, newRegion);
        setNewSupplier('');
        setNewRegion('');
        ok(`Supplier "${name}" added (${newRegion === 'overseas' ? 'overseas: inspect within 3 days' : 'local: inspect within 1 day'}).`);
    };
    const onModel = (e) => {
        e.preventDefault();
        const name = newModel.trim();
        const sup = catalog.find((s) => s.supplier === mSupplier);
        if (!sup)
            return;
        if (sup.models.some((m) => same(m.model, name)))
            return fail(`${mSupplier} already has model "${name}".`);
        addModel(mSupplier, name);
        setNewModel('');
        ok(`Model "${name}" added to ${mSupplier}.`);
    };
    const onPart = (e) => {
        e.preventDefault();
        const number = pNumber.trim();
        const model = pModels.find((m) => m.model === pModel);
        if (!model)
            return;
        if (model.parts.some((p) => same(p.partNumber, number)))
            return fail(`Part ${number} already exists under ${pModel}.`);
        const per = parseFloat(pPer);
        addPart(pSupplier, pModel, {
            partNumber: number,
            partName: pName.trim(),
            uom: pUom,
            aqlUom: pAqlUom,
            perAql: pUom !== pAqlUom && Number.isFinite(per) && per > 0 ? per : undefined,
            format: pFormat,
            image: pImage,
        });
        setPNumber('');
        setPName('');
        setPPer('');
        setPImage(undefined);
        ok(`Part ${number} added to ${pModel}.`);
    };
    const onNewPhoto = async (e) => {
        setPImage(await readImage(e.target.files?.[0]));
        e.target.value = '';
    };
    const onChangePhoto = async (e, supplier, model, partNumber) => {
        const img = await readImage(e.target.files?.[0]);
        e.target.value = '';
        if (img) {
            updatePart(supplier, model, partNumber, { image: img });
            setPreviewPart({ supplier, model, partNumber });   // show right away how it sits in the checksheet
        }
    };
    return ((0, jsx_runtime_1.jsxs)("div", { className: "space-y-5", children: [(0, jsx_runtime_1.jsx)(ui_1.PageTitle, { title: "Catalog", sub: canEdit ? "Suppliers, models and parts, with units and photos." : "Suppliers, models and parts. View only: the admin, an executive or a manager changes master data." }), msg && ((0, jsx_runtime_1.jsxs)("div", { className: (0, utils_1.cn)('flex items-start justify-between gap-2 rounded-md px-4 py-3 text-sm font-medium', msg.ok ? 'bg-pass-soft text-pass' : 'bg-reject-soft text-reject'), children: [(0, jsx_runtime_1.jsx)("span", { children: msg.text }), (0, jsx_runtime_1.jsx)("button", { "aria-label": "Dismiss", onClick: () => setMsg(null), children: (0, jsx_runtime_1.jsx)(lucide_react_1.X, { size: 16 }) })] })), canEdit && (0, jsx_runtime_1.jsxs)("section", { className: (0, utils_1.cn)(styles_1.panel, 'p-4 space-y-4 max-w-xl'), children: [(0, jsx_runtime_1.jsx)("div", { className: "grid grid-cols-3 gap-1 bg-paper rounded-md p-1", children: TABS.map((x) => ((0, jsx_runtime_1.jsx)("button", { onClick: () => setTab(x.v), className: (0, utils_1.cn)('py-2 rounded text-sm font-medium', tab === x.v ? 'bg-white shadow-sm text-ink' : 'text-mute'), children: x.label }, x.v))) }), tab === 'supplier' && ((0, jsx_runtime_1.jsxs)("form", { onSubmit: onSupplier, className: "space-y-3", children: [(0, jsx_runtime_1.jsx)("input", { required: true, className: styles_1.inputCls, value: newSupplier, onChange: (e) => setNewSupplier(e.target.value), placeholder: "Supplier name" }), (0, jsx_runtime_1.jsxs)("select", { required: true, className: styles_1.inputCls, value: newRegion, onChange: (e) => setNewRegion(e.target.value), "aria-label": "Local or overseas supplier", children: [(0, jsx_runtime_1.jsx)("option", { value: "", children: "Local or overseas? (select)" }), (0, jsx_runtime_1.jsx)("option", { value: "local", children: "Local supplier (inspect within 1 day)" }), (0, jsx_runtime_1.jsx)("option", { value: "overseas", children: "Overseas supplier (inspect within 3 days)" })] }), (0, jsx_runtime_1.jsx)("button", { type: "submit", className: (0, utils_1.cn)(styles_1.btnPrimary, 'w-full'), children: "Add supplier" })] })), tab === 'model' && ((0, jsx_runtime_1.jsxs)("form", { onSubmit: onModel, className: "space-y-3", children: [(0, jsx_runtime_1.jsxs)("select", { required: true, className: styles_1.inputCls, value: mSupplier, onChange: (e) => setMSupplier(e.target.value), children: [(0, jsx_runtime_1.jsx)("option", { value: "", children: "Select supplier" }), catalog.map((s) => (0, jsx_runtime_1.jsx)("option", { children: s.supplier }, s.supplier))] }), (0, jsx_runtime_1.jsx)("input", { required: true, className: styles_1.inputCls, value: newModel, onChange: (e) => setNewModel(e.target.value), placeholder: "Model name" }), (0, jsx_runtime_1.jsx)("button", { type: "submit", className: (0, utils_1.cn)(styles_1.btnPrimary, 'w-full'), children: "Add model" })] })), tab === 'part' && ((0, jsx_runtime_1.jsxs)("form", { onSubmit: onPart, className: "space-y-3", children: [(0, jsx_runtime_1.jsxs)("select", { required: true, className: styles_1.inputCls, value: pSupplier, onChange: (e) => { setPSupplier(e.target.value); setPModel(''); }, children: [(0, jsx_runtime_1.jsx)("option", { value: "", children: "Select supplier" }), catalog.map((s) => (0, jsx_runtime_1.jsx)("option", { children: s.supplier }, s.supplier))] }), (0, jsx_runtime_1.jsxs)("select", { required: true, className: styles_1.inputCls, disabled: !pSupplier, value: pModel, onChange: (e) => setPModel(e.target.value), children: [(0, jsx_runtime_1.jsx)("option", { value: "", children: pSupplier ? 'Select model' : 'Select a supplier first' }), pModels.map((m) => (0, jsx_runtime_1.jsx)("option", { children: m.model }, m.model))] }), (0, jsx_runtime_1.jsxs)("div", { className: "grid grid-cols-2 gap-2", children: [(0, jsx_runtime_1.jsx)("input", { required: true, className: styles_1.inputCls, value: pNumber, onChange: (e) => setPNumber(e.target.value), placeholder: "Part number" }), (0, jsx_runtime_1.jsx)("input", { required: true, className: styles_1.inputCls, value: pName, onChange: (e) => setPName(e.target.value), placeholder: "Part name" })] }), (0, jsx_runtime_1.jsxs)("div", { className: "grid grid-cols-2 gap-2", children: [(0, jsx_runtime_1.jsx)(ui_1.Field, { label: "Receiving UOM", children: (0, jsx_runtime_1.jsx)("select", { className: styles_1.inputCls, value: pUom, onChange: (e) => setPUom(e.target.value), children: utils_1.RECEIVE_UOMS.map((u) => (0, jsx_runtime_1.jsx)("option", { children: u }, u)) }) }), (0, jsx_runtime_1.jsx)(ui_1.Field, { label: "AQL UOM", children: (0, jsx_runtime_1.jsx)("select", { className: styles_1.inputCls, value: pAqlUom, onChange: (e) => setPAqlUom(e.target.value), children: utils_1.AQL_UOMS.map((u) => (0, jsx_runtime_1.jsx)("option", { children: u }, u)) }) })] }), (0, jsx_runtime_1.jsx)(ui_1.Field, { label: "Checksheet format", hint: FORMATS[pFormat].hint, children: (0, jsx_runtime_1.jsx)("select", { className: styles_1.inputCls, value: pFormat, onChange: (e) => setPFormat(e.target.value), children: FORMAT_KEYS.map((k) => (0, jsx_runtime_1.jsx)("option", { value: k, children: FORMATS[k].label }, k)) }) }), pUom !== pAqlUom && ((0, jsx_runtime_1.jsx)(ui_1.Field, { label: `Conversion: 1 ${pAqlUom} equals how many ${pUom}?`, hint: `Example: 1 BALE = 250 KG. The AQL lot size is then worked out from the quantity received.`, children: (0, jsx_runtime_1.jsx)("input", { type: "text", inputMode: "decimal", className: styles_1.inputCls, value: pPer, onChange: (e) => setPPer(e.target.value), placeholder: "250" }) })), (0, jsx_runtime_1.jsxs)("div", { className: "flex items-center gap-3", children: [pImage && ((0, jsx_runtime_1.jsxs)("div", { className: "relative", children: [(0, jsx_runtime_1.jsx)("img", { src: pImage, alt: "Part preview", className: "w-20 h-20 rounded-md object-cover" }), (0, jsx_runtime_1.jsx)("button", { type: "button", "aria-label": "Remove photo", onClick: () => setPImage(undefined), className: "absolute -top-2 -right-2 bg-ink text-white rounded-full p-1", children: (0, jsx_runtime_1.jsx)(lucide_react_1.X, { size: 12 }) })] })), (0, jsx_runtime_1.jsxs)("label", { className: "flex items-center gap-2 px-3 h-11 rounded-md border border-dashed border-mute/50 text-sm font-medium cursor-pointer", children: [(0, jsx_runtime_1.jsx)(lucide_react_1.ImagePlus, { size: 18 }), " ", pImage ? 'Change photo' : 'Add photo (optional)', (0, jsx_runtime_1.jsx)("input", { type: "file", accept: "image/*", className: "hidden", onChange: onNewPhoto })] })] }), (0, jsx_runtime_1.jsx)("button", { type: "submit", className: (0, utils_1.cn)(styles_1.btnPrimary, 'w-full'), children: "Add part" })] }))] }), (0, jsx_runtime_1.jsxs)("section", { className: "space-y-3", children: [(0, jsx_runtime_1.jsxs)("div", { className: "grid gap-2 md:grid-cols-3", children: [(0, jsx_runtime_1.jsxs)("select", { className: styles_1.inputCls, value: fSupplier, onChange: (e) => { setFSupplier(e.target.value); setFModel(''); }, children: [(0, jsx_runtime_1.jsx)("option", { value: "", children: "All suppliers" }), catalog.map((s) => (0, jsx_runtime_1.jsx)("option", { children: s.supplier }, s.supplier))] }), (0, jsx_runtime_1.jsxs)("select", { className: styles_1.inputCls, disabled: !fSupplier, value: fModel, onChange: (e) => setFModel(e.target.value), children: [(0, jsx_runtime_1.jsx)("option", { value: "", children: fSupplier ? 'All models' : 'Pick a supplier to filter models' }), fModels.map((m) => (0, jsx_runtime_1.jsx)("option", { children: m.model }, m.model))] }), (0, jsx_runtime_1.jsxs)("div", { className: "relative", children: [(0, jsx_runtime_1.jsx)(lucide_react_1.Search, { size: 16, className: "absolute left-3 top-3.5 text-mute" }), (0, jsx_runtime_1.jsx)("input", { className: (0, utils_1.cn)(styles_1.inputCls, 'pl-9'), value: q, onChange: (e) => setQ(e.target.value), placeholder: "Search part number or name" })] })] }), (0, jsx_runtime_1.jsxs)("div", { className: "flex flex-wrap items-center gap-x-4 gap-y-1 text-sm", children: [(0, jsx_runtime_1.jsxs)("span", { className: "text-mute", children: [shown.length, " part(s)"] }), (0, jsx_runtime_1.jsxs)("button", { type: "button", className: (0, utils_1.cn)('cs-chip', onlySetup && 'on'), onClick: () => setOnlySetup(!onlySetup), title: "Parts still on the starter checksheet or with empty dimension limits", children: ["Needs setup (", needCount, ")"] }), (0, jsx_runtime_1.jsxs)("span", { className: "cs-bar", children: [(0, jsx_runtime_1.jsx)("button", { type: "button", className: view === 'cards' ? 'on' : '', onClick: () => setView('cards'), children: "Cards" }), (0, jsx_runtime_1.jsx)("button", { type: "button", className: view === 'list' ? 'on' : '', onClick: () => setView('list'), children: "List" })] }), canEdit && (0, jsx_runtime_1.jsx)("button", { type: "button", className: "text-brand font-medium", onClick: () => setImporting(true), children: "Import from Excel / CSV" }), (fSupplier || fModel || q || onlySetup) && ((0, jsx_runtime_1.jsx)("button", { className: "text-brand font-medium", onClick: () => { setFSupplier(''); setFModel(''); setQ(''); setOnlySetup(false); }, children: "Clear filters" })), canEdit && fModel && ((0, jsx_runtime_1.jsxs)("button", { className: "text-reject font-medium", onClick: () => { if (confirm(`Remove model ${fModel} and all its parts?`)) {
                                    removeModel(fSupplier, fModel);
                                    setFModel('');
                                } }, children: ["Delete model ", fModel] })), canEdit && fSupplier && !fModel && (0, jsx_runtime_1.jsx)(SupplierRegion, { supplier: fSupplier }), canEdit && fSupplier && !fModel && ((0, jsx_runtime_1.jsxs)("button", { className: "text-reject font-medium", onClick: () => { if (confirm(`Remove supplier ${fSupplier} with all its models and parts?`)) {
                                    removeSupplier(fSupplier);
                                    setFSupplier('');
                                } }, children: ["Delete supplier ", fSupplier] }))] })] }), shown.length === 0 && ((0, jsx_runtime_1.jsx)("p", { className: "text-mute py-6 text-center", children: all.length === 0 ? 'No parts yet. Add a supplier, a model, then a part above.' : onlySetup ? 'Every part here is set up.' : 'No parts match. Clear the filters.' })), view === 'list' ? (0, jsx_runtime_1.jsx)(CatalogList, { parts: shown, onSpecs: (p) => setEditing({ supplier: p.supplier, model: p.model, partNumber: p.partNumber }), onRemove: canEdit ? (p) => { if (confirm(`Remove part ${p.partNumber}?`)) removePart(p.supplier, p.model, p.partNumber); } : undefined }) : (0, jsx_runtime_1.jsx)("div", { className: "grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3", children: shown.map((p) => {
                    const uom = p.uom ?? 'PCS';
                    const aqlUom = p.aqlUom ?? 'PCS';
                    return ((0, jsx_runtime_1.jsxs)("div", { className: (0, utils_1.cn)(styles_1.panel, 'overflow-hidden flex flex-col'), children: [p.image ? ((0, jsx_runtime_1.jsx)("button", { onClick: () => setViewing(p.image ?? null), "aria-label": `View photo of ${p.partNumber}`, children: (0, jsx_runtime_1.jsx)("img", { src: p.image, alt: p.partName, className: "w-full aspect-square object-cover" }) })) : ((0, jsx_runtime_1.jsx)("div", { className: "w-full aspect-square bg-paper flex items-center justify-center text-xs text-mute", children: "No photo" })), (0, jsx_runtime_1.jsxs)("div", { className: "p-3 flex-1", children: [(0, jsx_runtime_1.jsx)("div", { className: "font-semibold text-sm", children: p.partNumber }), (0, jsx_runtime_1.jsx)("div", { className: "text-sm", children: p.partName }), (0, jsx_runtime_1.jsx)("div", { className: "mt-1", children: (0, jsx_runtime_1.jsx)(SetupFlag, { part: p }) }), (0, jsx_runtime_1.jsxs)("div", { className: "text-xs text-mute mt-0.5", children: [p.supplier, ", ", p.model] })] }), (0, jsx_runtime_1.jsxs)("div", { className: "px-3 pb-2 space-y-1.5", children: [(0, jsx_runtime_1.jsxs)("div", { className: "grid grid-cols-2 gap-2", children: [(0, jsx_runtime_1.jsxs)("label", { className: "text-[11px] text-mute", children: ["Receive", (0, jsx_runtime_1.jsx)("select", { disabled: !canEdit, className: small, value: uom, onChange: (e) => updatePart(p.supplier, p.model, p.partNumber, { uom: e.target.value }), children: utils_1.RECEIVE_UOMS.map((u) => (0, jsx_runtime_1.jsx)("option", { children: u }, u)) })] }), (0, jsx_runtime_1.jsxs)("label", { className: "text-[11px] text-mute", children: ["AQL", (0, jsx_runtime_1.jsx)("select", { disabled: !canEdit, className: small, value: aqlUom, onChange: (e) => updatePart(p.supplier, p.model, p.partNumber, { aqlUom: e.target.value }), children: utils_1.AQL_UOMS.map((u) => (0, jsx_runtime_1.jsx)("option", { children: u }, u)) })] })] }), uom !== aqlUom && canEdit && ((0, jsx_runtime_1.jsxs)("label", { className: "flex items-center gap-1.5 text-xs text-mute", children: ["1 ", aqlUom, " =", (0, jsx_runtime_1.jsx)(PerInput, { value: p.perAql, onCommit: (n) => updatePart(p.supplier, p.model, p.partNumber, { perAql: n }) }, `${p.partNumber}|${uom}|${aqlUom}`), uom] }))] }), (0, jsx_runtime_1.jsxs)("div", { className: "px-3 pb-2 space-y-1.5", children: [(0, jsx_runtime_1.jsxs)("label", { className: "fmt-pick", children: ["Checksheet format", (0, jsx_runtime_1.jsx)("select", { disabled: !canEdit, value: p.format || DEFAULT_FORMAT, onChange: (e) => {
                        const next = e.target.value;
                        if (p.spec && !window.confirm(`Change the format to ${FORMATS[next].label}?\n\nThis part has its own checkpoints and limits. Press OK to replace them with the ${FORMATS[next].label} starter template, or Cancel to keep them and only change the form title.`)) { updatePart(p.supplier, p.model, p.partNumber, { format: next }); return; }
                        updatePart(p.supplier, p.model, p.partNumber, p.spec ? { format: next, spec: undefined } : { format: next });
                    }, children: FORMAT_KEYS.map((k) => (0, jsx_runtime_1.jsx)("option", { value: k, children: FORMATS[k].label }, k)) })] }), (0, jsx_runtime_1.jsxs)("button", { type: "button", className: "w-full h-8 rounded border border-line text-xs font-medium hover:bg-paper", onClick: () => setEditing({ supplier: p.supplier, model: p.model, partNumber: p.partNumber }), children: canEdit && !p.spec ? "Set up checksheet (first time): edit or upload Excel" : [canEdit ? "Checksheet specs: " : "View checksheet specs: ", p.spec ? 'set' : `${FORMATS[p.format || DEFAULT_FORMAT].label} starter template`] }), (0, jsx_runtime_1.jsxs)("button", { type: "button", className: p.specDraft ? "rev-btn pend" : "rev-btn", onClick: () => setRevPart({ supplier: p.supplier, model: p.model, partNumber: p.partNumber }), children: [currentNo(p) >= 0 ? `Rev ${currentNo(p)}` : 'No revision yet', p.specDraft ? ` · Rev ${p.specDraft.no} waiting for approval` : ' · history'] })] }), (0, jsx_runtime_1.jsxs)("div", { className: "flex items-center justify-between px-3 pb-3", children: [canEdit ? (0, jsx_runtime_1.jsxs)("label", { className: "text-xs font-medium text-brand cursor-pointer", children: [p.image ? 'Change photo' : 'Add photo', (0, jsx_runtime_1.jsx)("input", { type: "file", accept: "image/*", className: "hidden", onChange: (e) => onChangePhoto(e, p.supplier, p.model, p.partNumber) })] }) : (0, jsx_runtime_1.jsx)("span", {}), p.image && (0, jsx_runtime_1.jsx)("button", { type: "button", className: "text-xs font-medium text-brand", onClick: () => setPreviewPart({ supplier: p.supplier, model: p.model, partNumber: p.partNumber }), children: "Preview in checksheet" }), canEdit && (0, jsx_runtime_1.jsx)("button", { "aria-label": `Remove ${p.partNumber}`, className: "text-mute hover:text-reject", onClick: () => { if (confirm(`Remove part ${p.partNumber}?`))
                                            removePart(p.supplier, p.model, p.partNumber); }, children: (0, jsx_runtime_1.jsx)(lucide_react_1.Trash2, { size: 16 }) })] })] }, `${p.supplier}|${p.model}|${p.partNumber}`));
                }) }), previewPart && (0, jsx_runtime_1.jsx)(CatalogPhotoPreview, { at: previewPart, onClose: () => setPreviewPart(null) }), importing && (0, jsx_runtime_1.jsx)(CatalogImport, { catalog: catalog, addSupplier: addSupplier, addModel: addModel, addPart: addPart, onClose: () => setImporting(false), onDone: setMsg }), editing && (() => {
                const part = all.find((x) => x.supplier === editing.supplier && x.model === editing.model && x.partNumber === editing.partNumber);
                if (!part)
                    return null;
                return ((0, jsx_runtime_1.jsx)(SpecEditor_1.default, { title: `${part.partNumber} ${part.partName}`, initial: part.spec ?? starterSpec(part.format || DEFAULT_FORMAT), format: part.format || DEFAULT_FORMAT, readOnly: !canEdit, firstSetup: !part.spec, hasHistory: !!part.spec && currentNo(part) >= 0, canImportHistory: ['admin', 'manager'].includes(user.role) && !part.specDraft, revNo: part.spec ? nextNo(part) : undefined, defaultContent: currentNo(part) < 0 ? 'New Establish' : '', onClose: () => setEditing(null), onSave: (spec, content, revs = []) => {
                    if (!part.spec) {   // first setup: saved straight away; later changes need a revision
                        const first = revs.length ? revs : [{ no: 0, date: dotDate(), content: 'New Establish', preparedBy: signOf(user), approvedBy: signOf(user), initial: true }];
                        updatePart(editing.supplier, editing.model, editing.partNumber, { spec: { ...spec, revisions: first }, specDraft: undefined });
                        setEditing(null); ok(`${part.partNumber} is set up` + (revs.length ? ` with ${revs.length} revision(s) from the form.` : '. Any later change will be a new revision.')); return;
                    }
                    if (revs.length && ['admin', 'manager'].includes(user.role) && currentNo(part) < 0 && !part.specDraft) {   // history read from the Excel form: saved as it is
                        updatePart(editing.supplier, editing.model, editing.partNumber, { spec: { ...spec, revisions: revs }, specDraft: undefined });
                        setEditing(null); ok(`${revs.length} revision(s) from the form saved for ${part.partNumber}.`); return;
                    }
                    const d = makeDraft(part, spec, content, user, revs);
                    updatePart(editing.supplier, editing.model, editing.partNumber, { specDraft: d }); setRevPart({ ...editing }); setEditing(null); ok(`Rev ${d.no} prepared for ${part.partNumber}. It needs approval before lots use it.`); } }, `${editing.supplier}|${editing.model}|${editing.partNumber}`));
            })(), revPart && (0, jsx_runtime_1.jsx)(RevisionPanel, { partKey: revPart, onClose: () => setRevPart(null) }), viewing && ((0, jsx_runtime_1.jsxs)("div", { className: "fixed inset-0 z-20 bg-ink/80 flex items-center justify-center p-4", onClick: () => setViewing(null), children: [(0, jsx_runtime_1.jsx)("img", { src: viewing, alt: "Part", className: "max-h-full max-w-full rounded-lg" }), (0, jsx_runtime_1.jsx)("button", { "aria-label": "Close", className: "absolute top-4 right-4 text-white", children: (0, jsx_runtime_1.jsx)(lucide_react_1.X, { size: 28 }) })] }))] }));
}

export { Catalog as default };
