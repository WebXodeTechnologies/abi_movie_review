/**
 * Fetch movies from the local JSON dataset.
 */
export async function fetchMovies() {
    const url = new URL("../data/movies.json", import.meta.url);

    const response = await fetch(url);

    if (!response.ok) {
        throw new Error(
            `Failed to load movies: HTTP ${response.status}`
        );
    }

    const movies = await response.json();

    if (!Array.isArray(movies)) {
        throw new Error("Invalid movie dataset");
    }

    console.log("Movies loaded successfully:", movies);

    return movies;
}

/**
 * Filter movies by title, genre and language.
 */
export function filterMovies(movies, filters) {
    const searchTerm = filters.search.trim().toLowerCase();

    return movies.filter(movie => {
        const matchesSearch = movie.title
            .toLowerCase()
            .includes(searchTerm);

        const matchesGenre =
            filters.genre === "all" ||
            movie.genre === filters.genre;

        const matchesLanguage =
            filters.language === "all" ||
            movie.language === filters.language;

        return matchesSearch &&
               matchesGenre &&
               matchesLanguage;
    });
}

/**
 * Create an image fallback without external dependencies.
 */
function getFallbackImage() {
    const svg = `
        <svg xmlns="http://www.w3.org/2000/svg"
             width="400" height="600">

            <rect width="100%" height="100%" fill="#20232e"/>

            <text x="50%" y="48%"
                  fill="#a1a1aa"
                  font-family="Arial"
                  font-size="24"
                  text-anchor="middle">
                CineScope
            </text>

            <text x="50%" y="54%"
                  fill="#a1a1aa"
                  font-family="Arial"
                  font-size="16"
                  text-anchor="middle">
                Poster unavailable
            </text>

        </svg>
    `;

    return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

/**
 * Create a DOM element with optional class and text.
 */
function createElement(tag, className, text) {
    const element = document.createElement(tag);

    if (className) {
        element.className = className;
    }

    if (text !== undefined) {
        element.textContent = text;
    }

    return element;
}

/**
 * Create a reusable movie card.
 */
export function createMovieCard(movie) {
    const card = createElement("article", "movie-card");

    const posterWrapper = createElement("div", "poster-wrapper");

    const poster = createElement("img", "movie-poster");

    poster.alt = `${movie.title} movie poster`;
    poster.loading = "lazy";
    poster.decoding = "async";

    poster.addEventListener("error", () => {
        poster.src = getFallbackImage();
    }, { once: true });

    poster.src = movie.poster || getFallbackImage();

    const rating = createElement(
        "span",
        "rating-badge",
        `★ ${movie.rating}`
    );

    posterWrapper.append(poster, rating);

    const info = createElement("div", "movie-info");

    const title = createElement(
        "h3",
        "movie-title",
        movie.title
    );

    const meta = createElement(
        "p",
        "movie-meta",
        `${movie.year} · ${movie.genre}`
    );

    const language = createElement(
        "p",
        "movie-meta",
        movie.language
    );

    const detailsLink = createElement(
        "a",
        "btn btn-outline",
        "View Details"
    );

    detailsLink.href =
        `movie-details.html?id=${encodeURIComponent(movie.id)}`;

    detailsLink.setAttribute(
        "aria-label",
        `View details for ${movie.title}`
    );

    info.append(title, meta, language, detailsLink);

    card.append(posterWrapper, info);

    return card;
}