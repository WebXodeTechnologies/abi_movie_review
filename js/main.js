import {
    fetchMovies,
    filterMovies,
    createMovieCard
} from "./movies.js";

// DOM References
const elements = {
    movieContainer: document.getElementById("movieContainer"),
    searchInput: document.getElementById("searchInput"),
    languageFilter: document.getElementById("languageFilter"),
    genreList: document.getElementById("genreList"),
    movieCount: document.getElementById("movieCount")
};

// Application State
const state = {
    movies: [],
    filters: {
        search: "",
        genre: "all",
        language: "all"
    }
};

/**
 * Display a status message.
 */
function showMessage(message) {
    const paragraph = document.createElement("p");

    paragraph.className = "status-message";
    paragraph.textContent = message;

    elements.movieContainer.replaceChildren(paragraph);
}

/**
 * Render the filtered movie collection.
 */
function renderMovies() {
    const movies = filterMovies(
        state.movies,
        state.filters
    );

    elements.movieCount.textContent =
        `${movies.length} movie${movies.length === 1 ? "" : "s"} found`;

    if (movies.length === 0) {
        showMessage("No movies found. Try another search.");
        return;
    }

    const fragment = document.createDocumentFragment();

    movies.forEach(movie => {
        fragment.appendChild(createMovieCard(movie));
    });

    elements.movieContainer.replaceChildren(fragment);
}

/**
 * Handle genre selection.
 */
function handleGenreChange(event) {
    const button = event.target.closest("[data-genre]");

    if (!button) {
        return;
    }

    state.filters.genre = button.dataset.genre;

    elements.genreList
        .querySelectorAll("[data-genre]")
        .forEach(item => {
            const isActive = item === button;

            item.classList.toggle("active", isActive);
            item.setAttribute("aria-pressed", String(isActive));
        });

    renderMovies();
}

/**
 * Register application event listeners.
 */
function registerEvents() {
    elements.searchInput.addEventListener("input", event => {
        state.filters.search = event.target.value;
        renderMovies();
    });

    elements.languageFilter.addEventListener("change", event => {
        state.filters.language = event.target.value;
        renderMovies();
    });

    elements.genreList.addEventListener(
        "click",
        handleGenreChange
    );
}

/**
 * Initialize the homepage.
 */
async function initializeApp() {
    try {
        elements.movieContainer.setAttribute("aria-busy", "true");

        state.movies = await fetchMovies();

        registerEvents();
        renderMovies();

    } catch (error) {
        console.error("CineScope initialization failed:", error);

        showMessage(
            "Unable to load movies. Please refresh the page."
        );

    } finally {
        elements.movieContainer.setAttribute("aria-busy", "false");
    }
}

initializeApp();