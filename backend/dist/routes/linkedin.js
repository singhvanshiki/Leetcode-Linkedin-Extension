"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const llm_1 = require("../services/llm");
const linkedin_1 = require("../services/linkedin");
const router = (0, express_1.Router)();
router.post("/post-linkedin", async (req, res) => {
    const payload = req.body;
    if (!isNonEmptyString(payload.linkedin_post)) {
        return res.status(400).json({
            error: "Invalid payload. Required field: linkedin_post"
        });
    }
    try {
        const publishResult = await (0, linkedin_1.publishLinkedInPost)(payload.linkedin_post.trim());
        return res.json({
            status: "posted",
            linkedin_post_id: publishResult.id
        });
    }
    catch (error) {
        const statusCode = mapStatusCode(error);
        return res.status(statusCode).json({
            error: toErrorMessage(error)
        });
    }
});
router.post("/analyze-and-post", async (req, res) => {
    const payload = req.body;
    if (!isValidAnalyzePayload(payload)) {
        return res.status(400).json({
            error: "Invalid payload. Required fields: title, difficulty, code, url"
        });
    }
    const normalizedPayload = {
        title: payload.title.trim(),
        difficulty: payload.difficulty.trim(),
        code: payload.code,
        url: payload.url.trim()
    };
    try {
        const explanation = await (0, llm_1.analyzeSubmission)(normalizedPayload);
        const linkedInPost = await (0, llm_1.generateLinkedInPost)({
            title: normalizedPayload.title,
            difficulty: normalizedPayload.difficulty,
            explanation
        });
        const publishResult = await (0, linkedin_1.publishLinkedInPost)(linkedInPost);
        return res.json({
            explanation,
            linkedin_post: linkedInPost,
            linkedin_post_id: publishResult.id,
            status: "posted"
        });
    }
    catch (error) {
        const statusCode = mapStatusCode(error);
        return res.status(statusCode).json({
            error: toErrorMessage(error)
        });
    }
});
function mapStatusCode(error) {
    const message = toErrorMessage(error);
    if (message.includes("is not set in environment variables")) {
        return 500;
    }
    if ((0, llm_1.isTimeoutError)(error) || (0, linkedin_1.isLinkedInTimeoutError)(error)) {
        return 504;
    }
    if ((0, linkedin_1.isLinkedInAuthError)(error)) {
        return 401;
    }
    if ((0, linkedin_1.isLinkedInApiError)(error)) {
        return 502;
    }
    return 502;
}
function isValidAnalyzePayload(payload) {
    return (isNonEmptyString(payload.title) &&
        isNonEmptyString(payload.difficulty) &&
        isNonEmptyString(payload.code) &&
        isNonEmptyString(payload.url));
}
function isNonEmptyString(value) {
    return typeof value === "string" && value.trim().length > 0;
}
function toErrorMessage(error) {
    return error instanceof Error ? error.message : "Unknown error";
}
exports.default = router;
