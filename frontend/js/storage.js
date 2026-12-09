const STORAGE_KEYS = Object.freeze({
    USERS: "cinevora_users",
    SESSION: "cinevora_session"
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

// ========================================
// Review Storage
// ========================================

const REVIEWS_KEY = "cinevora_reviews";

export function getReviews(movieId) {
    const reviews = readStorage(REVIEWS_KEY, []);

    if (!Array.isArray(reviews)) {
        throw new Error("Invalid review storage.");
    }

    return reviews
        .filter(review =>
            String(review.movieId) === String(movieId)
        )
        .sort((a, b) =>
            new Date(b.updatedAt) - new Date(a.updatedAt)
        );
}

export function saveReview(movieId, rating, comment) {
    const session = getSession();

    if (!session || !session.id) {
        throw new Error("Please sign in to write a review.");
    }

    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
        throw new Error("Please select a valid rating.");
    }

    const reviewText = comment.trim();

    if (reviewText.length < 10 || reviewText.length > 1000) {
        throw new Error(
            "Review must contain 10 to 1000 characters."
        );
    }

    const reviews = readStorage(REVIEWS_KEY, []);

    if (!Array.isArray(reviews)) {
        throw new Error("Invalid review storage.");
    }

    const existingIndex = reviews.findIndex(review =>
        String(review.movieId) === String(movieId) &&
        review.userId === session.id
    );

    const now = new Date().toISOString();

    const review = {
        id: existingIndex !== -1
            ? reviews[existingIndex].id
            : crypto.randomUUID(),

        movieId: String(movieId),
        userId: session.id,
        userName: session.name || "User",
        rating: rating,
        comment: reviewText,

        createdAt: existingIndex !== -1
            ? reviews[existingIndex].createdAt
            : now,

        updatedAt: now
    };

    if (existingIndex !== -1) {
        reviews[existingIndex] = review;
    } else {
        reviews.push(review);
    }

    writeStorage(REVIEWS_KEY, reviews);

    return review;
}

// ========================================
// Watchlist Storage
// ========================================

const WATCHLIST_KEY = "cinevora_watchlist";
const LEGACY_WATCHLIST_KEY = "cinescope_watchlist";

function getWatchlistRecords() {
    let records = readStorage(WATCHLIST_KEY, null);

    if (records === null) {
        const legacyRecords = readStorage(LEGACY_WATCHLIST_KEY, []);
        if (Array.isArray(legacyRecords) && legacyRecords.length > 0) {
            writeStorage(WATCHLIST_KEY, legacyRecords);
            records = legacyRecords;
        } else {
            records = [];
        }
    }

    if (!Array.isArray(records)) {
        throw new Error("Invalid watchlist storage.");
    }

    return records;
}

function requireWatchlistSession() {
    const session = getSession();

    if (!session?.id) {
        throw new Error("Please sign in to manage your watchlist.");
    }

    return session;
}

// Get current user's watchlist
export function getWatchlist() {
    const session = getSession();

    if (!session?.id) return [];

    return getWatchlistRecords().filter(
        item => item.userId === session.id
    );
}

// Check whether a movie is saved
export function isInWatchlist(movieId) {
    return getWatchlist().some(
        item => item.movieId === String(movieId)
    );
}

// Add movie
export function addToWatchlist(movieId) {
    const session = requireWatchlistSession();

    const records = getWatchlistRecords();

    const exists = records.some(
        item =>
            item.userId === session.id &&
            item.movieId === String(movieId)
    );

    if (exists) return false;

    records.push({
        userId: session.id,
        movieId: String(movieId),
        addedAt: new Date().toISOString()
    });

    writeStorage(WATCHLIST_KEY, records);

    return true;
}

// Remove movie
export function removeFromWatchlist(movieId) {
    const session = requireWatchlistSession();

    const records = getWatchlistRecords();

    const updatedRecords = records.filter(
        item => !(
            item.userId === session.id &&
            item.movieId === String(movieId)
        )
    );

    writeStorage(WATCHLIST_KEY, updatedRecords);
}