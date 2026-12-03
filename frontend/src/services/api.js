
const API_BASE_URL = "/api";
export const SESSION_EXPIRED_EVENT = "bananaquiz:session-expired";

let csrfToken = null;
let csrfHeaderName = "X-XSRF-TOKEN";

// AI-assisted refactor: keep session cookies, CSRF, and existing endpoint contracts in one client.
export class ApiError extends Error {
    constructor(message, status, details) {
        super(message);
        this.name = "ApiError";
        this.status = status;
        this.details = details;
    }
}

async function fetchWithCredentials(url, options = {}) {
    try {
        return await fetch(url, {
            ...options,
            credentials: "include"
        });
    } catch (error) {
        if (error instanceof Error && error.name === "AbortError") {
            throw error;
        }

        throw new ApiError(
            "Unable to reach the quiz server. Check your connection and try again.",
            0,
            error
        );
    }
}

async function readResponseBody(response) {
    if (response.status === 204 || response.status === 205) {
        return null;
    }

    const body = await response.text();
    if (!body) {
        return null;
    }

    const contentType = response.headers.get("content-type") || "";
    if (!contentType.includes("json")) {
        return body;
    }

    try {
        return JSON.parse(body);
    } catch (error) {
        throw new ApiError(
            "The server returned an invalid response. Please try again.",
            response.status,
            error
        );
    }
}

function getErrorMessage(response, data) {
    if (typeof data === "object" && typeof data?.message === "string" && data.message) {
        return data.message;
    }

    if (response.status === 401) {
        return "Your session has expired. Please sign in again.";
    }
    if (response.status === 409) {
        return "This action has already been completed.";
    }
    if (response.status >= 500) {
        return "The quiz server couldn't complete your request. Please try again.";
    }

    return `Unable to complete your request (HTTP ${response.status}).`;
}

export async function refreshCsrfToken() {
    const response = await fetchWithCredentials(`${API_BASE_URL}/auth/csrf`);
    const data = await readResponseBody(response);

    if (!response.ok) {
        throw new ApiError(getErrorMessage(response, data), response.status, data);
    }

    if (!data || typeof data.token !== "string" || !data.token) {
        throw new ApiError("The server did not return a valid security token.", response.status, data);
    }

    csrfToken = data.token;
    if (typeof data.headerName === "string" && data.headerName) {
        csrfHeaderName = data.headerName;
    }

    return data;
}

export async function apiRequest(endpoint, options = {}) {
    const method = (options.method || "GET").toUpperCase();
    const requiresCsrf = !["GET", "HEAD", "OPTIONS"].includes(method);

    if (requiresCsrf && !csrfToken) {
        await refreshCsrfToken();
    }

    const headers = {
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        ...options.headers
    };

    if (requiresCsrf) {
        headers[csrfHeaderName] = csrfToken;
    }

    const response = await fetchWithCredentials(`${API_BASE_URL}${endpoint}`, {
        ...options,
        method,
        headers
    });

    if (response.status === 401) {
        csrfToken = null;
        if (typeof window !== "undefined") {
            window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
        }
    }

    const data = await readResponseBody(response);

    if (!response.ok) {
        throw new ApiError(getErrorMessage(response, data), response.status, data);
    }

    return data;
}
