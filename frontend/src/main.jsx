/**
 * main.jsx - START OF THE APP
 *
 * The very first file the browser runs (index.html points to it).
 * It loads the background/theme/language scripts and the stylesheet, then draws <App />
 * inside <div id="root">. HashRouter is used so pages still work when opened as a file.
 * The app is wrapped in <AuthGate>, so nothing is shown until the user has logged in (see api/AuthGate.jsx).
 * You normally never need to edit this file.
 */
import "./fx/boot.js";
import "./fx/i18n.js";
import "./styles/index.css";
import "./styles/layout-fixes.css";
import "./styles/skin-graphite.css";
import * as jsx_runtime_1 from "react/jsx-runtime";
import * as react_1_ns from "react";
import * as client_1_ns from "react-dom/client";
import * as react_router_dom_1 from "react-router-dom";
import * as App_1_ns from "./App";
import AuthGate from "./api/AuthGate";
import Logkeeper from "./pages/Logkeeper";

const react_1 = { default: ("default" in react_1_ns ? react_1_ns.default : react_1_ns) };
const client_1 = { default: ("default" in client_1_ns ? client_1_ns.default : client_1_ns) };

const App_1 = { default: ("default" in App_1_ns ? App_1_ns.default : App_1_ns) };

// The Logkeeper link (#/logkeeper/<key>) is the only page that opens without logging in
function Root() {
    const loc = react_router_dom_1.useLocation();
    const m = /^\/logkeeper\/([^/]+)/.exec(loc.pathname);
    if (m) return (0, jsx_runtime_1.jsx)(Logkeeper, { keyText: decodeURIComponent(m[1]) });
    return (0, jsx_runtime_1.jsx)(AuthGate, { children: (0, jsx_runtime_1.jsx)(App_1.default, {}) });
}

// HashRouter keeps the pages working when the file is opened straight from disk (file://)
client_1.default.createRoot(document.getElementById('root')).render((0, jsx_runtime_1.jsx)(react_1.default.StrictMode, { children: (0, jsx_runtime_1.jsx)(react_router_dom_1.HashRouter, { children: (0, jsx_runtime_1.jsx)(Root, {}) }) }));
import "./fx/fx.js";
