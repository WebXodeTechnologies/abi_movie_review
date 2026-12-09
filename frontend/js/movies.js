import { MOVIES_API_URL } from "./config.js";
import { getCurrentUser } from "./auth_api.js";
import { getSession } from "./storage.js";
import { initializeReviews } from "./reviews.js";
import { createWatchlistButton } from "./watchlist.js";

// ========================================
// API Configuration
// ========================================

const MOVIES_URL = `${MOVIES_API_URL}/popular`;

const TMDB_IMAGE_URL = "https://image.tmdb.org/t/p/w500";

const TMDB_BACKDROP_URL = "https://image.tmdb.org/t/p/w1280";

// ========================================
// Fallback Poster
// ========================================

const FALLBACK_POSTER =
    "data:image/svg+xml;charset=UTF-8," +
    encodeURIComponent(`
        <svg xmlns="http://www.w3.org/2000/svg"
             width="300" height="450">

            <rect width="100%" height="100%" fill="#171923"/>

            <text x="50%" y="50%"
                  fill="#9ca3af"
                  font-size="18"
                  text-anchor="middle">
                No Poster Available
            </text>

        </svg>
    `);

// ========================================
// TMDB Genre Mapping
// ========================================

const GENRE_MAP = Object.freeze({
    28: "Action",
    12: "Adventure",
    16: "Animation",
    35: "Comedy",
    80: "Crime",
    99: "Documentary",
    18: "Drama",
    10751: "Family",
    14: "Fantasy",
    36: "History",
    27: "Horror",
    10402: "Music",
    9648: "Mystery",
    10749: "Romance",
    878: "Sci-Fi",
    10770: "TV Movie",
    53: "Thriller",
    10752: "War",
    37: "Western"
});

// ========================================
// Language Configuration
// ========================================

const LANGUAGE_NAMES = new Intl.DisplayNames(
    ["en"],
    {
        type: "language"
    }
);

// ========================================
// Normalize TMDB Movie Data
// ========================================

function formatLanguage(code) {
    if (!code) return "Unknown";

    try {
        return LANGUAGE_NAMES.of(code) || code;
    } catch {
        return code;
    }
}

function normalizeMovie(movie) {

    const genreIds =
        movie.genre_ids ??
        movie.genres?.map(genre => genre.id) ??
        [];

    const genres = genreIds
        .map(id => GENRE_MAP[id])
        .filter(Boolean);

    return {
        id: movie.id,

        title: movie.title || "Untitled",

        description:
            movie.overview || "No description available.",

        year: movie.release_date
            ? movie.release_date.substring(0, 4)
            : "N/A",

        rating: Number.isFinite(movie.vote_average)
            ? movie.vote_average.toFixed(1)
            : "N/A",

        genre: genres.join(", ") || "Unknown",

        genres: genres,

        language: formatLanguage(movie.original_language),

        poster: movie.poster_path
            ? `${TMDB_IMAGE_URL}${movie.poster_path}`
            : FALLBACK_POSTER,

        backdrop: movie.backdrop_path
            ? `${TMDB_BACKDROP_URL}${movie.backdrop_path}`
            : null
    };
}

// ========================================
// Fetch Movies from Backend API
// ========================================

export async function fetchMovies() {

    const response = await fetch(MOVIES_URL, {
        method: "GET",

        headers: {
            Accept: "application/json"
        },

        signal: AbortSignal.timeout(15000)
    });

    if (!response.ok) {
        throw new Error(
            `Failed to fetch movies: ${response.status}`
        );
    }

    const result = await response.json();

    if (!result.success || !Array.isArray(result.data)) {
        throw new Error("Invalid movie data format.");
    }

    return result.data.map(normalizeMovie);
}

export async function fetchMovieById(movieId) {
    const response = await fetch(
        `${MOVIES_API_URL}/${encodeURIComponent(movieId)}`,
        {
            method: "GET",
            headers: {
                Accept: "application/json"
            },
            signal: AbortSignal.timeout(15000)
        }
    );

    if (response.status === 404) {
        return null;
    }

    if (!response.ok) {
        throw new Error(
            `Failed to fetch movie: ${response.status}`
        );
    }

    const result = await response.json();

    if (!result.success || !result.data) {
        throw new Error("Invalid movie data format.");
    }

    return normalizeMovie(result.data);
}

// ========================================
// Filter Movies
// ========================================

export function filterMovies(movies, filters = {}) {

    const {
        search = "",
        genre = "all",
        language = "all"
    } = filters;

    const searchTerm = search.trim().toLowerCase();

    const selectedGenre = genre.toLowerCase();

    const selectedLanguage = language.toLowerCase();

    return movies.filter(movie => {

        const matchesSearch = movie.title
            .toLowerCase()
            .includes(searchTerm);

        const movieGenres = movie.genres ??
            [movie.genre || "Unknown"];

        const matchesGenre =
            selectedGenre === "all" ||
            movieGenres.some(
                item => item.toLowerCase() === selectedGenre
            );

        const matchesLanguage =
            selectedLanguage === "all" ||
            movie.language.toLowerCase() === selectedLanguage;

        return (
            matchesSearch &&
            matchesGenre &&
            matchesLanguage
        );
    });
}

// ========================================
// Poster Error Handling
// ========================================

function configurePoster(image, movie) {

    image.alt = `${movie.title} poster`;

    image.addEventListener(
        "error",
        () => {
            image.src = FALLBACK_POSTER;
        },
        {
            once: true
        }
    );

    image.src = movie.poster || FALLBACK_POSTER;
}

// ========================================
// Movie Details URL
// ========================================

function getMovieDetailsUrl(movieId) {

    return `movie-details.html?id=${encodeURIComponent(movieId)}`;
}

// ========================================
// Review Navigation
// ========================================

function navigateToReview(movieId) {

    const reviewUrl =
        `${getMovieDetailsUrl(movieId)}#reviews`;

    try {

        const session = getSession();

        if (!session) {

            window.location.href =
                `signin.html?redirect=${encodeURIComponent(reviewUrl)}`;

            return;
        }

        window.location.href = reviewUrl;

    } catch (error) {

        console.error("Review navigation failed:", error);

        window.location.href =
            `signin.html?redirect=${encodeURIComponent(reviewUrl)}`;
    }
}

// ========================================
// Movie Playback Navigation
// ========================================

function navigateToPlayer(movieId) {

    const playerUrl =
        `player.html?id=${encodeURIComponent(movieId)}`;

    try {

        const session = getSession();

        if (!session?.id) {

            window.location.href =
                `signin.html?redirect=${encodeURIComponent(playerUrl)}`;

            return;
        }

        window.location.href = playerUrl;

    } catch (error) {

        console.error("Playback navigation failed:", error);

        window.location.href =
            `signin.html?redirect=${encodeURIComponent(playerUrl)}`;
    }
}
// ========================================
// Create Movie Card
// ========================================


export function createMovieCard(movie) {

    // Main movie card
    const card = document.createElement("article");
    card.className = "movie-card";

    // Clickable movie poster
    const posterWrapper = document.createElement("button");

    posterWrapper.type = "button";

    posterWrapper.className =
        "movie-poster-wrapper playable-poster";

    posterWrapper.setAttribute(
        "aria-label",
        `Play ${movie.title}`
    );

    // Movie poster
    const poster = document.createElement("img");

    poster.className = "movie-poster";
    poster.loading = "lazy";

    configurePoster(poster, movie);

    // Play overlay
    const playOverlay = document.createElement("span");

    playOverlay.className = "play-overlay";
    playOverlay.setAttribute("aria-hidden", "true");

    // Play icon
    const playIcon = document.createElement("span");

    playIcon.className = "play-icon";
    playIcon.textContent = "▶";

    playOverlay.appendChild(playIcon);

    posterWrapper.append(poster, playOverlay);

    // Handle poster click
    posterWrapper.addEventListener("click", () => {
        navigateToPlayer(movie.id);
    });

    // Movie information container
    const cardBody = document.createElement("div");
    cardBody.className = "movie-info";

    // Movie title
    const title = document.createElement("h3");
    title.className = "movie-title";
    title.textContent = movie.title;

    // Movie metadata
    const metadata = document.createElement("p");
    metadata.className = "movie-meta";

    metadata.textContent =
        `${movie.year} · ${movie.genre} · ${movie.language}`;

    // Movie rating
    const rating = document.createElement("p");
    rating.className = "movie-rating";
    rating.textContent = `★ ${movie.rating}`;

    // Action buttons container
    const actions = document.createElement("div");
    actions.className = "movie-actions";

    // View Details button
    const detailsLink = document.createElement("a");

    detailsLink.className =
        "btn btn-primary details-btn";

    detailsLink.textContent = "View Details";
    detailsLink.href = getMovieDetailsUrl(movie.id);

    // Write Review button
    const reviewButton = document.createElement("button");

    reviewButton.type = "button";
    reviewButton.className = "review-btn";
    reviewButton.textContent = "✎ Write Review";

    reviewButton.addEventListener("click", () => {
        navigateToReview(movie.id);
    });

    // Watchlist button
    const watchlistButton =
        createWatchlistButton(movie.id);

    // Append action buttons
    actions.append(
        detailsLink,
        reviewButton,
        watchlistButton
    );

    // Append movie information
    cardBody.append(
        title,
        metadata,
        rating,
        actions
    );

    // Assemble movie card
    card.append(
        posterWrapper,
        cardBody
    );

    return card;
}
// ========================================
// Cinematic Background
// ========================================

function createMovieBackdrop(movie) {

    const existingBackdrop =
        document.querySelector(".details-backdrop");

    if (existingBackdrop) {

        existingBackdrop.remove();
    }

    const backdrop = document.createElement("div");

    backdrop.className = "details-backdrop";

    backdrop.setAttribute("aria-hidden", "true");

    const backdropImage = document.createElement("img");

    backdropImage.alt = "";

    backdropImage.addEventListener(
        "error",
        () => {
            backdrop.remove();
        },
        {
            once: true
        }
    );

    backdropImage.src =
        movie.backdrop ||
        movie.poster ||
        FALLBACK_POSTER;

    backdrop.appendChild(backdropImage);

    document.body.prepend(backdrop);
}

// ========================================
// Load Movie Details Page
// ========================================

async function loadMovieDetails() {

    const container =
        document.getElementById("movieDetails");

    // Run only on the movie details page

    if (!container) return;

    try {

        const params = new URLSearchParams(
            window.location.search
        );

        const movieId = params.get("id");

        // Validate movie ID

        if (!movieId || !/^[1-9]\d*$/.test(movieId)) {

            container.textContent = "Invalid movie selected.";

            return;
        }

        // Sync session with backend before rendering auth-aware UI
        await getCurrentUser().catch(() => null);

        // Fetch movie from popular list or fallback to movie endpoint

        let movie = null;
        try {
            const movies = await fetchMovies();
            movie = movies.find(
                item => String(item.id) === movieId
            ) || null;
        } catch {
            movie = null;
        }

        if (!movie) {
            movie = await fetchMovieById(movieId);
        }

        if (!movie) {

            container.textContent = "Movie not found.";

            return;
        }

        // Update browser title

        document.title = `${movie.title} | Cinevora`;

        // Movie details structure

        container.innerHTML = `

            <div class="details-layout">

                <div class="details-image-wrapper">

                    <img
                        id="detailsPoster"
                        class="details-poster"
                    >

                </div>

                <div class="details-content">

                    <span
                        id="detailsGenre"
                        class="details-genre">
                    </span>

                    <h1 id="detailsTitle"></h1>

                    <p
                        id="detailsMeta"
                        class="details-meta">
                    </p>

                    <div class="details-divider"></div>

                    <h2>Overview</h2>

                    <p id="detailsDescription"></p>

                    <div class="details-actions">

                        <button
                            type="button"
                            id="detailsWatchButton"
                            class="btn btn-primary">

                            ▶ Watch Trailer

                        </button>

                        <button
                            type="button"
                            id="detailsReviewButton"
                            class="review-btn">

                            ✎ Write Review

                        </button>

                    </div>

                </div>

            </div>

            <section id="reviews" class="reviews-section">

                <h2>Ratings & Reviews</h2>

                <p class="reviews-empty">
                    Loading reviews...
                </p>

            </section>

        `;

        // Set movie poster

        const poster =
            document.getElementById("detailsPoster");

        configurePoster(poster, movie);

        // Set movie genre

        document.getElementById(
            "detailsGenre"
        ).textContent = movie.genre;

        // Set movie title

        document.getElementById(
            "detailsTitle"
        ).textContent = movie.title;

        // Set movie metadata

        document.getElementById(
            "detailsMeta"
        ).textContent =
            `★ ${movie.rating} | ${movie.year} | ${movie.language}`;

        // Set movie description

        document.getElementById(
            "detailsDescription"
        ).textContent =
            movie.description || "No description available.";

        // Watch trailer button functionality

        document
            .getElementById("detailsWatchButton")
            .addEventListener("click", () => {
                navigateToPlayer(movie.id);
            });

        // Review button functionality

        document
            .getElementById("detailsReviewButton")
            .addEventListener("click", () => {

                if (!getSession()) {

                    navigateToReview(movie.id);

                    return;
                }

                const reviewSection =
                    document.getElementById("reviews");

                reviewSection.scrollIntoView({
                    behavior: "smooth",
                    block: "start"
                });

                document
                    .getElementById("reviewText")
                    ?.focus({
                        preventScroll: true
                    });
            });

        // Create cinematic background

        createMovieBackdrop(movie);

        // Initialize reviews

        initializeReviews(movie.id);

        // Initialize watchlist button

        const detailsActions =
            container.querySelector(".details-actions");

        if (detailsActions) {

            detailsActions.appendChild(
                createWatchlistButton(movie.id)
            );
        }

        // Scroll to reviews after dynamic rendering

        if (window.location.hash === "#reviews") {

            document
                .getElementById("reviews")
                .scrollIntoView({
                    behavior: "smooth"
                });
        }

    } catch (error) {

        console.error(
            "Movie details loading failed:",
            error
        );

        container.textContent =
            "Unable to load movie details. Please try again.";
    }
}

// ========================================
// Application Entry Point
// ========================================

loadMovieDetails();