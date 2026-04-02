"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const llm_1 = require("../services/llm");
const router = (0, express_1.Router)();
router.post("/", async (req, res) => {
    const payload = req.body;
    if (!isValidPayload(payload)) {
        return res.status(400).json({
            error: "Invalid payload. Required fields: title, difficulty, code, url"
        });
    }
    try {
        const explanation = await (0, llm_1.analyzeSubmission)({
            title: payload.title.trim(),
            difficulty: payload.difficulty.trim(),
            code: payload.code,
            url: payload.url.trim()
        });
        return res.json({
            explanation,
            model: "openai/gpt-oss-120b:free"
        });
    }
    catch (error) {
        const message = error instanceof Error ? error.message : "Unknown error";
        const statusCode = (0, llm_1.isTimeoutError)(error) ? 504 : 502;
        return res.status(statusCode).json({
            error: message
        });
    }
});
function isValidPayload(payload) {
    return (isNonEmptyString(payload.title) &&
        isNonEmptyString(payload.difficulty) &&
        isNonEmptyString(payload.code) &&
        isNonEmptyString(payload.url));
}
function isNonEmptyString(value) {
    return typeof value === "string" && value.trim().length > 0;
}
exports.default = router;
