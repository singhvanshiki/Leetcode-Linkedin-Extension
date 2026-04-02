"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const analyze_1 = __importDefault(require("./routes/analyze"));
const linkedin_1 = __importDefault(require("./routes/linkedin"));
const env_1 = require("./config/env");
(0, env_1.loadEnvironment)();
const app = (0, express_1.default)();
const port = Number(process.env.PORT ?? 3000);
app.use(express_1.default.json({ limit: "1mb" }));
app.use(corsGuard);
app.get("/health", (_req, res) => {
    res.json({ ok: true, service: "leetcode-local-backend" });
});
app.use("/analyze", analyze_1.default);
app.use("/", linkedin_1.default);
app.use((error, _req, res, _next) => {
    const message = error instanceof Error ? error.message : "Unexpected server error";
    res.status(500).json({ error: message });
});
app.listen(port, () => {
    console.log(`Backend listening on http://localhost:${port}`);
});
function corsGuard(req, res, next) {
    const origin = req.headers.origin;
    if (origin && !isAllowedOrigin(origin)) {
        res.status(403).json({ error: "Origin is not allowed" });
        return;
    }
    if (origin) {
        res.setHeader("Access-Control-Allow-Origin", origin);
        res.setHeader("Vary", "Origin");
    }
    res.setHeader("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");
    if (req.method === "OPTIONS") {
        res.status(204).end();
        return;
    }
    next();
}
function isAllowedOrigin(origin) {
    return (/^chrome-extension:\/\/[a-p]{32}$/i.test(origin) ||
        /^http:\/\/localhost(?::\d+)?$/i.test(origin) ||
        /^http:\/\/127\.0\.0\.1(?::\d+)?$/i.test(origin));
}
