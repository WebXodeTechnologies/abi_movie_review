import {
    fetchMovies,
    filterMovies,
    createMovieCard
} from "./movies.js";

import {
    getCurrentUser,
    logoutUser
} from "./auth_api.js";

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
                const isSelected = item === button;
                item.classList.toggle("active", isSelected);
                item.setAttribute("aria-pressed", String(isSelected));
            });

        renderMovies();
    });
}

// ========================================
// Authentication Navigation
// ========================================

async function updateAuthNavigation() {
    if (!navAuth) return;

    try {
        const user = await getCurrentUser();

        navAuth.replaceChildren();

        if (!user) {
            const signinLink = document.createElement("a");

            signinLink.href = "signin.html";
            signinLink.className = "btn btn-primary";
            signinLink.textContent = "Sign In";

            navAuth.appendChild(signinLink);

            return;
        }

        const username = document.createElement("span");

        username.className = "nav-username";
        username.textContent = user.name;

        const logoutButton = document.createElement("button");

        logoutButton.type = "button";
        logoutButton.className = "btn btn-outline";
        logoutButton.textContent = "Logout";

        logoutButton.addEventListener("click", async () => {
            logoutButton.disabled = true;

            try {
                await logoutUser();

                window.location.href = "index.html";

            } catch (error) {
                console.error("Logout failed:", error);
                alert("Unable to logout. Please try again.");

            } finally {
                logoutButton.disabled = false;
            }
        });

        navAuth.append(username, logoutButton);

    } catch (error) {
        console.error("Authentication check failed:", error);
    }
}

// ========================================
// Initialize Application
// ========================================

function populateLanguageOptions(movies) {
    if (!languageFilter) return;

    const existingValues = new Set(
        Array.from(languageFilter.options).map(option => option.value)
    );

    const extraLanguages = [
        ...new Set(
            movies
                .map(movie => movie.language)
                .filter(lang => lang && lang !== "Unknown" && !existingValues.has(lang))
        )
    ].sort((a, b) => a.localeCompare(b));

    extraLanguages.forEach(language => {
        const option = document.createElement("option");
        option.value = language;
        option.textContent = language;
        languageFilter.appendChild(option);
    });
}

async function initializeApp() {

    await updateAuthNavigation();
    initializeSearch();
    initializeLanguageFilter();
    initializeGenreFilter();

    if (!movieContainer) return;

    try {
        showMessage("Loading movies...");

        state.movies = await fetchMovies();
        populateLanguageOptions(state.movies);

        renderMovies();

        console.log("Movies loaded:", state.movies.length);

    } catch (error) {
        console.error("Movie loading failed:", error);

        showMessage("Unable to load movies. Please try again.");
    } finally {
        movieContainer.setAttribute("aria-busy", "false");
    }
}

// ========================================
// Application Entry Point
// ========================================

initializeApp();