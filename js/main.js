import {
    fetchMovies,
    filterMovies,
    createMovieCard
} from "./movies.js";

import {
    getSession,
    clearSession
} from "./storage.js";

// ========================================
// DOM Elements
// ========================================

const movieContainer = document.getElementById("movieContainer");
const searchInput = document.getElementById("searchInput");
const languageFilter = document.getElementById("languageFilter");
const genreList = document.getElementById("genreList");
const movieCount = document.getElementById("movieCount");
const navAuth = document.getElementById("navAuth");

// ========================================
// Application State
// ========================================

const state = {
    movies: [],
    search: "",
    genre: "all",
    language: "all"
};

// ========================================
// Display Messages
// ========================================

function showMessage(message) {
    if (!movieContainer) return;

    const paragraph = document.createElement("p");

    paragraph.className = "empty-message";
    paragraph.textContent = message;

    movieContainer.replaceChildren(paragraph);
}

// ========================================
// Render Movies
// ========================================

function renderMovies() {
    if (!movieContainer) return;

    const filteredMovies = filterMovies(state.movies, {
        search: state.search,
        genre: state.genre,
        language: state.language
    });

    movieContainer.replaceChildren();

    if (movieCount) {
        movieCount.textContent =
            `${filteredMovies.length} movies found`;
    }

    if (filteredMovies.length === 0) {
        showMessage("No movies found.");
        return;
    }

    const fragment = document.createDocumentFragment();

    filteredMovies.forEach(movie => {
        fragment.appendChild(createMovieCard(movie));
    });

    movieContainer.appendChild(fragment);
}

// ========================================
// Search Functionality
// ========================================

function initializeSearch() {
    if (!searchInput) return;

    searchInput.addEventListener("input", event => {
        state.search = event.target.value.trim();

        renderMovies();
    });
}

// ========================================
// Language Filtering
// ========================================

function initializeLanguageFilter() {
    if (!languageFilter) return;

    languageFilter.addEventListener("change", event => {
        state.language = event.target.value;

        renderMovies();
    });
}

// ========================================
// Genre Filtering
// ========================================

function initializeGenreFilter() {
    if (!genreList) return;

    genreList.addEventListener("click", event => {
        const button = event.target.closest("[data-genre]");

        if (!button) return;

        state.genre = button.dataset.genre;

        genreList.querySelectorAll("[data-genre]")
            .forEach(item => {
                item.classList.remove("active");
            });

        button.classList.add("active");

        renderMovies();
    });
}

// ========================================
// Authentication Navigation
// ========================================

function updateAuthNavigation() {
    if (!navAuth) return;

    try {
        const session = getSession();

        navAuth.replaceChildren();

        // Guest user
        if (!session) {
            const signinLink = document.createElement("a");

            signinLink.href = "signin.html";
            signinLink.className = "btn btn-primary";
            signinLink.textContent = "Sign In";

            navAuth.appendChild(signinLink);

            return;
        }

        // Signed-in user
        const username = document.createElement("span");

        username.className = "nav-username";
        username.textContent = session.name || "User";

        // Logout button
        const logoutButton = document.createElement("button");

        logoutButton.type = "button";
        logoutButton.className = "btn btn-outline";
        logoutButton.textContent = "Logout";

        logoutButton.addEventListener("click", () => {
            try {
                clearSession();

                window.location.href = "index.html";

            } catch (error) {
                console.error("Logout failed:", error);
            }
        });

        navAuth.append(username, logoutButton);

    } catch (error) {
        console.error("Authentication navigation failed:", error);
    }
}

// ========================================
// Initialize Application
// ========================================

async function initializeApp() {

    updateAuthNavigation();

    initializeSearch();
    initializeLanguageFilter();
    initializeGenreFilter();

    if (!movieContainer) return;

    try {
        showMessage("Loading movies...");

        state.movies = await fetchMovies();

        renderMovies();

        console.log("Movies loaded:", state.movies.length);

    } catch (error) {
        console.error("Movie loading failed:", error);

        showMessage("Unable to load movies. Please try again.");
    }
}

// ========================================
// Application Entry Point
// ========================================

initializeApp();