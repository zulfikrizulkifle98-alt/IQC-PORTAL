/**
 * Settings.jsx - SETTINGS (/settings)
 *
 * Export / Import backup (merge or replace) and "Clear all data".
 * Theme, language and other options are added by SettingsExtras from extras.js.
 * Also shows the Account box (sign out, change password, link to Users for admins).
 * Data now lives on the server and is shared; Import backup uploads old data to the server.
 */
import * as X_1 from "../extras";
import * as jsx_runtime_1 from "react/jsx-runtime";
import * as react_1 from "react";
import * as lucide_react_1 from "lucide-react";
import * as useStore_1 from "../store/useStore";
import * as styles_1 from "../components/styles";
import * as ui_1 from "../components/ui";
import * as backup_1 from "../lib/backup";
import * as utils_1 from "../lib/utils";
import AccountCard from "../components/AccountCard";
import SoundSetting from "../components/SoundSetting";
import LogkeeperLink from "../components/LogkeeperLink";
import { useAuth } from "../api/AuthGate";

function Settings() {
    const { user } = useAuth();
    const reset = (0, useStore_1.useStore)((s) => s.reset);
    const inspectionCount = (0, useStore_1.useStore)((s) => s.inspections.length);
    const supplierCount = (0, useStore_1.useStore)((s) => s.catalog.length);
    const [incoming, setIncoming] = (0, react_1.useState)(null);
    const [msg, setMsg] = (0, react_1.useState)(null);
    const onFile = async (e) => {
        const file = e.target.files?.[0];
        e.target.value = '';
        if (!file)
            return;
        try {
            setIncoming((0, backup_1.parseBackup)(await file.text()));
            setMsg(null);
        }
        catch (err) {
            setIncoming(null);
            setMsg({ ok: false, text: err instanceof Error ? err.message : 'Could not read that file.' });
        }
    };
    const restore = (mode) => {
        if (!incoming)
            return;
        if (mode === 'replace' && !confirm('Replace everything on this device with the backup? Data that is not in the backup will be lost.'))
            return;
        (0, backup_1.restoreBackup)(incoming, mode);
        setMsg({ ok: true, text: mode === 'merge' ? 'Backup merged into this device.' : 'This device now holds exactly what was in the backup.' });
        setIncoming(null);
    };
    return ((0, jsx_runtime_1.jsxs)("div", { className: "max-w-lg space-y-4", children: [(0, jsx_runtime_1.jsx)(ui_1.PageTitle, { title: "Settings" }), (0, jsx_runtime_1.jsx)(AccountCard, {}), (0, jsx_runtime_1.jsx)(SoundSetting, {}), X_1.h(X_1.SettingsExtras, {}), (0, jsx_runtime_1.jsx)(LogkeeperLink, {}), msg && ((0, jsx_runtime_1.jsx)("div", { className: (0, utils_1.cn)('rounded-md px-4 py-3 text-sm font-medium', msg.ok ? 'bg-pass-soft text-pass' : 'bg-reject-soft text-reject'), children: msg.text })), (0, jsx_runtime_1.jsxs)("section", { className: (0, utils_1.cn)(styles_1.panel, 'p-4 space-y-3'), children: [(0, jsx_runtime_1.jsx)("h2", { className: "font-semibold", children: "Backup and move data" }), (0, jsx_runtime_1.jsxs)("p", { className: "text-sm text-mute", children: ["Everything is saved on the server and shared with the other users. This browser shows ", inspectionCount, " receiving(s) and ", supplierCount, " supplier(s). Export a backup regularly. You can also use it to move your data to another computer or phone: export here, then import there."] }), (0, jsx_runtime_1.jsxs)("div", { className: "flex flex-wrap gap-2", children: [(0, jsx_runtime_1.jsxs)("button", { type: "button", className: styles_1.btnPrimary, onClick: backup_1.downloadBackup, children: [(0, jsx_runtime_1.jsx)(lucide_react_1.Download, { size: 18 }), " Export backup"] }), (0, jsx_runtime_1.jsxs)("label", { className: (0, utils_1.cn)(styles_1.btnGhost, 'cursor-pointer'), children: [(0, jsx_runtime_1.jsx)(lucide_react_1.Upload, { size: 18 }), " Import backup", (0, jsx_runtime_1.jsx)("input", { type: "file", accept: ".json,application/json", className: "hidden", onChange: onFile })] })] }), incoming && ((0, jsx_runtime_1.jsxs)("div", { className: "rounded-md border border-line bg-paper p-3 space-y-3", children: [(0, jsx_runtime_1.jsxs)("p", { className: "text-sm", children: ["Backup from ", (0, utils_1.fmtDate)(incoming.exportedAt), ": ", incoming.inspections.length, " receiving(s), ", incoming.catalog.length, " supplier(s)."] }), (0, jsx_runtime_1.jsxs)("div", { className: "flex flex-wrap gap-2", children: [(0, jsx_runtime_1.jsx)("button", { type: "button", className: (0, utils_1.cn)(styles_1.btnPrimary, 'h-10 px-4'), onClick: () => restore('merge'), children: "Merge into this device" }), (0, jsx_runtime_1.jsx)("button", { type: "button", className: (0, utils_1.cn)(styles_1.btnGhost, 'h-10 px-4'), onClick: () => restore('replace'), children: "Replace everything" }), (0, jsx_runtime_1.jsx)("button", { type: "button", className: (0, utils_1.cn)(styles_1.btnGhost, 'h-10 px-4 text-mute'), onClick: () => setIncoming(null), children: "Cancel" })] }), (0, jsx_runtime_1.jsx)("p", { className: "text-xs text-mute", children: "Merge keeps what is here and adds the backup. If the same receiving is in both, the backup version is used." })] }))] }), (0, jsx_runtime_1.jsxs)("section", { className: (0, utils_1.cn)(styles_1.panel, 'p-4 space-y-3'), children: [(0, jsx_runtime_1.jsx)("h2", { className: "font-semibold", children: "Clear all data" }), (0, jsx_runtime_1.jsx)("p", { className: "text-sm text-mute", children: "Deletes every inspection, supplier, model and part on the server, for ALL users. Admin only. Export a backup first. This cannot be undone." }), (0, jsx_runtime_1.jsx)("button", { onClick: () => { if (user.role !== 'admin') { alert('Only an admin can clear all data.'); return; }
                        if (confirm('Delete all inspections and catalog data for ALL users?'))
                            reset(); }, className: "h-11 px-5 rounded-md bg-reject text-white font-semibold", children: "Clear all data" })] })] }));
}

export { Settings as default };
