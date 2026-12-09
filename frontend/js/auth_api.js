import { AUTH_API_URL } from "./config.js";
import { createSession, clearSession } from "./storage.js";

let currentUserRequest = null;

async function authRequest(endpoint, method = "GET", body) {
    const response = await fetch(`${AUTH_API_URL}${endpoint}`, {
        method,
        credentials: "include",
        headers: {
            Accept: "application/json",
            ...(body ? { "Content-Type": "application/json" } : {})
        },
        ...(body ? { body: JSON.stringify(body) } : {}),
        signal: AbortSignal.timeout(20000)
    });

    let result;
    try {
        result = await response.json();
    } catch {
        result = {};
    }

    if (!response.ok || !result.success) {
        const error = new Error(
            result.message || "Authentication request failed."
        );

        error.status = response.status;
        throw error;
    }

    return result;
}

export function registerUser(userData) {
    return authRequest("/register", "POST", userData);
}

export async function loginUser(credentials) {
    const result = await authRequest("/login", "POST", credentials);

    if (result.data) {
        createSession(result.data);
    }

    return result;
}

export async function getCurrentUser() {
    if (currentUserRequest) {
        return currentUserRequest;
    }

    currentUserRequest = (async () => {
        try {
            const result = await authRequest("/me");

            if (result.data) {
                createSession(result.data);
                return result.data;
            }

            clearSession();
            return null;
        } catch (error) {
            if (error.status === 401) {
                clearSession();
                return null;
            }

            throw error;
        } finally {
            currentUserRequest = null;
        }
    })();

    return currentUserRequest;
}

export async function logoutUser() {
    try {
        return await authRequest("/logout", "POST");
    } finally {
        clearSession();
    }
}
