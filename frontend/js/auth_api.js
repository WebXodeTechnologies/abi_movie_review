const AUTH_API_URL = "http://127.0.0.1:5000/api/auth";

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

    const result = await response.json();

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

export function loginUser(credentials) {
    return authRequest("/login", "POST", credentials);
}

export async function getCurrentUser() {
    try {
        const result = await authRequest("/me");
        return result.data;
    } catch (error) {
        if (error.status === 401) {
            return null;
        }

        throw error;
    }
}

export function logoutUser() {
    return authRequest("/logout", "POST");
}