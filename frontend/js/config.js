/**
 * Shared frontend API configuration.
 * Uses same-origin `/api` in production or when served by the backend,
 * and falls back to the local backend port during separate static dev serving.
 */
function resolveApiRoot() {
    if (typeof window === "undefined") {
        return "/api";
    }

    if (typeof window.CINEVORA_API_BASE === "string" && window.CINEVORA_API_BASE) {
        return window.CINEVORA_API_BASE.replace(/\/+$/, "");
    }

    const { protocol, hostname, port } = window.location;

    if (protocol === "file:") {
        return "http://localhost:5000/api";
    }

    const isLocalHost =
        hostname === "localhost" || hostname === "127.0.0.1";

    if (isLocalHost && port && port !== "5000") {
        return `${protocol}//${hostname}:5000/api`;
    }

    return "/api";
}

export const API_ROOT = resolveApiRoot();
export const AUTH_API_URL = `${API_ROOT}/auth`;
export const MOVIES_API_URL = `${API_ROOT}/movies`;
