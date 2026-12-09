import {
    registerUser,
    loginUser
} from "./auth_api.js";

const signupForm = document.getElementById("signupForm");
const signinForm = document.getElementById("signinForm");
const authMessage = document.getElementById("authMessage");

function showMessage(message, type = "error") {
    if (!authMessage) return;

    authMessage.textContent = message;
    authMessage.className = `auth-message ${type} ${type}-message`;
    authMessage.style.color =
        type === "success" ? "#22c55e" : "#ef4444";
}

function setLoading(form, loading, text) {
    const button = form.querySelector(
        'button[type="submit"]'
    );

    if (!button) return;

    button.disabled = loading;
    button.textContent = text;
}

function normalizeEmail(email) {
    return email.trim().toLowerCase();
}

// Password visibility
function initializePasswordToggle() {
    const password = document.getElementById("password");
    const toggle = document.getElementById("togglePassword");

    if (!password || !toggle) return;

    toggle.addEventListener("click", event => {
        event.preventDefault();

        const isHidden = password.type === "password";

        password.type = isHidden ? "text" : "password";

        toggle.textContent = isHidden ? "Hide" : "Show";
        toggle.setAttribute("aria-pressed", String(isHidden));
    });
}

// Validate redirect destination
function getSafeRedirect() {
    const params = new URLSearchParams(
        window.location.search
    );

    const redirect = params.get("redirect");

    const allowedMovieRedirect =
        /^movie-details\.html\?id=[1-9]\d*(#reviews)?$/;

    const allowedPlayerRedirect =
        /^player\.html\?id=[1-9]\d*$/;

    if (
        redirect &&
        (
            redirect === "watchlist.html" ||
            allowedMovieRedirect.test(redirect) ||
            allowedPlayerRedirect.test(redirect)
        )
    ) {
        return redirect;
    }

    return "index.html";
}

// Registration
async function handleSignup(event) {
    event.preventDefault();

    const name = document
        .getElementById("fullName")
        .value.trim();

    const email = normalizeEmail(
        document.getElementById("email").value
    );

    const password =
        document.getElementById("password").value;

    const confirmPassword =
        document.getElementById("confirmPassword").value;

    if (name.length < 2 || name.length > 80) {
        showMessage("Enter a valid full name.");
        return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        showMessage("Enter a valid email address.");
        return;
    }

    if (
        password.length < 8 ||
        new TextEncoder().encode(password).length > 72
    ) {
        showMessage(
            "Password must have at least 8 characters and at most 72 UTF-8 bytes."
        );
        return;
    }

    if (password !== confirmPassword) {
        showMessage("Passwords do not match.");
        return;
    }

    setLoading(signupForm, true, "Creating account...");

    try {
        await registerUser({
            name,
            email,
            password
        });

        const params = new URLSearchParams({
            registered: "true",
            redirect: getSafeRedirect()
        });

        window.location.href =
            `signin.html?${params.toString()}`;

    } catch (error) {
        console.error("Registration failed:", error);

        showMessage(
            error.message || "Unable to create account."
        );

    } finally {
        setLoading(signupForm, false, "Create Account");
    }
}

// Login
async function handleSignin(event) {
    event.preventDefault();

    const email = normalizeEmail(
        document.getElementById("email").value
    );

    const password =
        document.getElementById("password").value;

    if (!email || !password) {
        showMessage("Please enter email and password.");
        return;
    }

    setLoading(signinForm, true, "Signing in...");

    try {
        await loginUser({
            email,
            password
        });

        window.location.href = getSafeRedirect();

    } catch (error) {
        console.error("Login failed:", error);

        showMessage(
            error.message || "Unable to sign in."
        );

    } finally {
        setLoading(signinForm, false, "Sign In");
    }
}

// Registration success message
function checkRegistrationStatus() {
    const params = new URLSearchParams(
        window.location.search
    );

    if (params.get("registered") === "true") {
        showMessage(
            "Account created successfully. Please sign in.",
            "success"
        );

        params.delete("registered");

        const query = params.toString();

        window.history.replaceState(
            {},
            "",
            `${window.location.pathname}${query ? `?${query}` : ""}`
        );
    }
}

function preserveRedirectOnAuthLinks() {
    const params = new URLSearchParams(window.location.search);
    const redirect = params.get("redirect");

    if (!redirect) return;

    document.querySelectorAll('.auth-footer a[href="signup.html"], .auth-footer a[href="signin.html"]').forEach(link => {
        const target = link.getAttribute("href");
        link.href = `${target}?redirect=${encodeURIComponent(getSafeRedirect())}`;
    });
}

// Initialize authentication
function initializeAuth() {
    initializePasswordToggle();
    preserveRedirectOnAuthLinks();

    if (signupForm) {
        signupForm.addEventListener("submit", handleSignup);
    }

    if (signinForm) {
        signinForm.addEventListener("submit", handleSignin);
        checkRegistrationStatus();
    }
}

initializeAuth();