import {
    saveUser,
    findUserByEmail,
    createSession
} from "./storage.js";

const DEMO_USER = {
    id: "demo-user",
    name: "Demo User",
    email: "demo@cinescope.com",
    password: "Demo1234"
};

const ITERATIONS = 600000;

const signinForm = document.getElementById("signinForm");
const signupForm = document.getElementById("signupForm");

const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");

const togglePassword = document.getElementById("togglePassword");
const authMessage = document.getElementById("authMessage");

// Display status messages

function showMessage(message, type = "error") {
    if (!authMessage) return;

    authMessage.textContent = message;
    authMessage.className = `${type}-message`;
}

// Normalize email

function normalizeEmail(email) {
    return email.trim().toLowerCase();
}

// Convert bytes to hexadecimal

function toHex(bytes) {
    return Array.from(bytes, byte =>
        byte.toString(16).padStart(2, "0")
    ).join("");
}

function fromHex(hex) {
    return Uint8Array.from(
        hex.match(/.{2}/g),
        byte => parseInt(byte, 16)
    );
}

// Generate password hash

async function hashPassword(password, salt) {
    const encoder = new TextEncoder();

    const key = await crypto.subtle.importKey(
        "raw",
        encoder.encode(password),
        "PBKDF2",
        false,
        ["deriveBits"]
    );

    const hash = await crypto.subtle.deriveBits(
        {
            name: "PBKDF2",
            salt: fromHex(salt),
            iterations: ITERATIONS,
            hash: "SHA-256"
        },
        key,
        256
    );

    return toHex(new Uint8Array(hash));
}

// Password visibility

if (togglePassword && passwordInput) {
    togglePassword.addEventListener("click", () => {
        const isHidden = passwordInput.type === "password";

        passwordInput.type = isHidden
            ? "text"
            : "password";

        togglePassword.textContent = isHidden
            ? "Hide"
            : "Show";

        togglePassword.setAttribute(
            "aria-label",
            isHidden ? "Hide password" : "Show password"
        );
    });
}

// User registration

async function handleSignup(event) {
    event.preventDefault();

    const name = document
        .getElementById("fullName")
        .value.trim();

    const email = normalizeEmail(emailInput.value);
    const password = passwordInput.value;

    const confirmPassword = document
        .getElementById("confirmPassword")
        .value;

    const submitButton = signupForm.querySelector(
        'button[type="submit"]'
    );

    if (name.length < 2) {
        showMessage("Please enter a valid name.");
        return;
    }

    if (password.length < 8) {
        showMessage(
            "Password must contain at least 8 characters."
        );
        return;
    }

    if (password !== confirmPassword) {
        showMessage("Passwords do not match.");
        return;
    }

    submitButton.disabled = true;
    submitButton.textContent = "Creating account...";

    try {
        const existingUser = findUserByEmail(email);

        if (existingUser || email === DEMO_USER.email) {
            showMessage("This email is already registered.");
            return;
        }

        const salt = toHex(
            crypto.getRandomValues(new Uint8Array(16))
        );

        const passwordHash = await hashPassword(
            password,
            salt
        );

        const user = {
            id: crypto.randomUUID(),
            name,
            email,
            passwordHash,
            salt,
            createdAt: new Date().toISOString()
        };

        saveUser(user);

        window.location.href = "signin.html?registered=true";

    } catch (error) {
        console.error("Registration failed:", error);

        showMessage(
            "Unable to create account. Please try again."
        );

    } finally {
        submitButton.disabled = false;
        submitButton.textContent = "Create Account";
    }
}

// User sign in

async function handleSignin(event) {
    event.preventDefault();

    const email = normalizeEmail(emailInput.value);
    const password = passwordInput.value;

    const submitButton = signinForm.querySelector(
        'button[type="submit"]'
    );

    submitButton.disabled = true;
    submitButton.textContent = "Signing in...";

    try {
        // Existing demo account

        if (
            email === DEMO_USER.email &&
            password === DEMO_USER.password
        ) {
            createSession(DEMO_USER);

            window.location.href = "index.html";
            return;
        }

        // Registered account

        const user = findUserByEmail(email);

        if (!user) {
            showMessage("Invalid email or password.");
            return;
        }

        const passwordHash = await hashPassword(
            password,
            user.salt
        );

        if (passwordHash !== user.passwordHash) {
            showMessage("Invalid email or password.");
            return;
        }

        createSession(user);

        window.location.href = "index.html";

    } catch (error) {
        console.error("Sign in failed:", error);

        showMessage("Unable to sign in. Please try again.");

    } finally {
        submitButton.disabled = false;
        submitButton.textContent = "Sign In";
    }
}

// Initialize authentication forms

if (signupForm) {
    signupForm.addEventListener("submit", handleSignup);
}

if (signinForm) {
    signinForm.addEventListener("submit", handleSignin);

    const params = new URLSearchParams(
        window.location.search
    );

    if (params.get("registered") === "true") {
        showMessage(
            "Account created successfully! Please sign in.",
            "success"
        );

        window.history.replaceState(
            null,
            "",
            window.location.pathname
        );
    }
}