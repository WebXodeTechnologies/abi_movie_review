const STORAGE_KEYS = Object.freeze({
    USERS: "cinescope_users",
    SESSION: "cinescope_session"
});

function readStorage(key, fallback = null) {
    const value = localStorage.getItem(key);

    if (value === null) {
        return fallback;
    }

    return JSON.parse(value);
}

function writeStorage(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
}

// User management

export function getUsers() {
    const users = readStorage(STORAGE_KEYS.USERS, []);

    if (!Array.isArray(users)) {
        throw new Error("Invalid user storage.");
    }

    return users;
}

export function saveUser(user) {
    const users = getUsers();

    if (users.some(existing => existing.email === user.email)) {
        throw new Error("Email address already registered.");
    }

    users.push(user);

    writeStorage(STORAGE_KEYS.USERS, users);
}

export function findUserByEmail(email) {
    return getUsers().find(user => user.email === email);
}

// Session management

export function createSession(user) {
    const session = {
        id: user.id,
        name: user.name,
        email: user.email,
        signedInAt: new Date().toISOString()
    };

    writeStorage(STORAGE_KEYS.SESSION, session);
}

export function getSession() {
    return readStorage(STORAGE_KEYS.SESSION);
}

export function clearSession() {
    localStorage.removeItem(STORAGE_KEYS.SESSION);
}