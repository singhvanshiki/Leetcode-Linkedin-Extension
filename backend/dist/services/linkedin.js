"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.publishLinkedInPost = publishLinkedInPost;
exports.isLinkedInTimeoutError = isLinkedInTimeoutError;
exports.isLinkedInAuthError = isLinkedInAuthError;
exports.isLinkedInApiError = isLinkedInApiError;
const env_1 = require("../config/env");
const LINKEDIN_POST_URL = "https://api.linkedin.com/v2/ugcPosts";
const linkedInTimeoutErrorSymbol = Symbol("linkedin-timeout-error");
const linkedInAuthErrorSymbol = Symbol("linkedin-auth-error");
const linkedInApiErrorSymbol = Symbol("linkedin-api-error");
async function publishLinkedInPost(postText) {
    let accessToken = process.env.LINKEDIN_ACCESS_TOKEN?.trim();
    let linkedInUserId = process.env.LINKEDIN_USER_ID?.trim();
    if (!accessToken || !linkedInUserId) {
        (0, env_1.loadEnvironment)(true);
        accessToken = process.env.LINKEDIN_ACCESS_TOKEN?.trim();
        linkedInUserId = process.env.LINKEDIN_USER_ID?.trim();
    }
    if (!accessToken) {
        throw new Error("LINKEDIN_ACCESS_TOKEN is not set in environment variables");
    }
    if (!linkedInUserId) {
        throw new Error("LINKEDIN_USER_ID is not set in environment variables");
    }
    const trimmedPostText = postText.trim();
    if (!trimmedPostText) {
        throw new Error("LinkedIn post content is empty");
    }
    const response = await withTimeout(fetch(LINKEDIN_POST_URL, {
        method: "POST",
        headers: {
            Authorization: `Bearer ${accessToken}`,
            "X-Restli-Protocol-Version": "2.0.0",
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            author: `urn:li:person:${linkedInUserId}`,
            lifecycleState: "PUBLISHED",
            specificContent: {
                "com.linkedin.ugc.ShareContent": {
                    shareCommentary: {
                        text: trimmedPostText
                    },
                    shareMediaCategory: "NONE"
                }
            },
            visibility: {
                "com.linkedin.ugc.MemberNetworkVisibility": "PUBLIC"
            }
        })
    }), Number(process.env.LINKEDIN_TIMEOUT_MS ?? 20000), "LinkedIn API request timed out");
    const data = (await safeJson(response));
    if (!response.ok) {
        const apiMessage = getLinkedInErrorMessage(data, response.status);
        if (response.status === 401 || response.status === 403) {
            const error = new Error(`LinkedIn authentication failed: ${apiMessage}`);
            error[linkedInAuthErrorSymbol] = true;
            throw error;
        }
        const error = new Error(`LinkedIn API request failed: ${apiMessage}`);
        error[linkedInApiErrorSymbol] = true;
        throw error;
    }
    return {
        id: typeof data?.id === "string" ? data.id : null
    };
}
function isLinkedInTimeoutError(error) {
    return (typeof error === "object" &&
        error !== null &&
        linkedInTimeoutErrorSymbol in error &&
        error[linkedInTimeoutErrorSymbol] === true);
}
function isLinkedInAuthError(error) {
    return (typeof error === "object" &&
        error !== null &&
        linkedInAuthErrorSymbol in error &&
        error[linkedInAuthErrorSymbol] === true);
}
function isLinkedInApiError(error) {
    return (typeof error === "object" &&
        error !== null &&
        linkedInApiErrorSymbol in error &&
        error[linkedInApiErrorSymbol] === true);
}
function getLinkedInErrorMessage(data, statusCode) {
    if (!data) {
        return `status ${statusCode}`;
    }
    const parts = [];
    if (typeof data.message === "string" && data.message.trim()) {
        parts.push(data.message.trim());
    }
    if (typeof data.serviceErrorCode === "number") {
        parts.push(`serviceErrorCode=${data.serviceErrorCode}`);
    }
    if (parts.length === 0) {
        parts.push(`status ${statusCode}`);
    }
    return parts.join(" | ");
}
async function safeJson(response) {
    try {
        return await response.json();
    }
    catch {
        return null;
    }
}
function withTimeout(promise, timeoutMs, message) {
    let timeoutHandle = null;
    const timeoutPromise = new Promise((_, reject) => {
        timeoutHandle = setTimeout(() => {
            const error = new Error(message);
            error[linkedInTimeoutErrorSymbol] = true;
            reject(error);
        }, timeoutMs);
    });
    return Promise.race([promise, timeoutPromise]).finally(() => {
        if (timeoutHandle) {
            clearTimeout(timeoutHandle);
        }
    });
}
