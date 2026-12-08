import { getSession } from "./storage.js";
import { initializeReviews } from "./reviews.js";
import { createWatchlistButton } from "./watchlist.js";

// ========================================
// Movie Data Configuration
// ========================================

const MOVIES_URL = new URL("../data/movies.json", import.meta.url);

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
// Fetch Movies
// ========================================

export async function fetchMovies() {
  const response = await fetch(MOVIES_URL);

  if (!response.ok) {
    throw new Error(`Failed to fetch movies: ${response.status}`);
  }

  const movies = await response.json();

  if (!Array.isArray(movies)) {
    throw new Error("Invalid movie data format.");
  }

  return movies;
}

// ========================================
// Filter Movies
// ========================================

export function filterMovies(movies, filters = {}) {
  const { search = "", genre = "all", language = "all" } = filters;

  const searchTerm = search.trim().toLowerCase();

  return movies.filter((movie) => {
    const matchesSearch = movie.title.toLowerCase().includes(searchTerm);

    const matchesGenre =
      genre.toLowerCase() === "all" ||
      movie.genre.toLowerCase() === genre.toLowerCase();

    const matchesLanguage =
      language.toLowerCase() === "all" ||
      movie.language.toLowerCase() === language.toLowerCase();

    return matchesSearch && matchesGenre && matchesLanguage;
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
    { once: true },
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
  const reviewUrl = `${getMovieDetailsUrl(movieId)}#reviews`;

  try {
    const session = getSession();

    if (!session) {
      window.location.href = `signin.html?redirect=${encodeURIComponent(reviewUrl)}`;

      return;
    }

    window.location.href = reviewUrl;
  } catch (error) {
    console.error("Review navigation failed:", error);

    window.location.href = `signin.html?redirect=${encodeURIComponent(reviewUrl)}`;
  }
}

// ========================================
// Create Movie Card
// ========================================

export function createMovieCard(movie) {
  // Main movie card
  const card = document.createElement("article");

  card.className = "movie-card";

  // Poster container
  const posterWrapper = document.createElement("div");

  posterWrapper.className = "movie-poster-wrapper";

  // Movie poster
  const poster = document.createElement("img");

  poster.className = "movie-poster";
  poster.loading = "lazy";

  configurePoster(poster, movie);

  posterWrapper.appendChild(poster);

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

  metadata.textContent = `${movie.year} · ${movie.genre} · ${movie.language}`;

  // Movie rating
  const rating = document.createElement("p");

  rating.className = "movie-rating";
  rating.textContent = `★ ${movie.rating}`;

  // Action buttons container
  const actions = document.createElement("div");

  actions.className = "movie-actions";

  // View Details button
  const detailsLink = document.createElement("a");

  detailsLink.className = "btn btn-primary details-btn";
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

  // Append action buttons
  const watchlistButton = createWatchlistButton(movie.id);

  actions.append(detailsLink, reviewButton, watchlistButton);

  // Append movie information
  cardBody.append(title, metadata, rating, actions);

  // Assemble movie card
  card.append(posterWrapper, cardBody);

  return card;
}

// ========================================
// Cinematic Background
// ========================================

function createMovieBackdrop(movie) {
  const existingBackdrop = document.querySelector(".details-backdrop");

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
    { once: true },
  );

  backdropImage.src = movie.backdrop || movie.poster || FALLBACK_POSTER;

  backdrop.appendChild(backdropImage);

  document.body.prepend(backdrop);
}

// ========================================
// Load Movie Details Page
// ========================================

async function loadMovieDetails() {
  const container = document.getElementById("movieDetails");

  // Run only on the movie details page
  if (!container) return;

  try {
    const params = new URLSearchParams(window.location.search);

    const movieId = params.get("id");

    if (!movieId) {
      container.textContent = "No movie selected.";
      return;
    }

    const movies = await fetchMovies();

    const movie = movies.find((item) => String(item.id) === movieId);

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
                    Review functionality coming soon.
                </p>

            </section>
        `;

    // Set poster
    const poster = document.getElementById("detailsPoster");

    configurePoster(poster, movie);

    // Set movie information
    document.getElementById("detailsGenre").textContent = movie.genre;

    document.getElementById("detailsTitle").textContent = movie.title;

    document.getElementById("detailsMeta").textContent =
      `★ ${movie.rating} | ${movie.year} | ${movie.language}`;

    document.getElementById("detailsDescription").textContent =
      movie.description || "Movie description coming soon.";

    // Review button on details page
    document
      .getElementById("detailsReviewButton")
      .addEventListener("click", () => {
        if (!getSession()) {
          navigateToReview(movie.id);
          return;
        }

        const reviewSection = document.getElementById("reviews");

        reviewSection.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });

        document.getElementById("reviewText")?.focus({ preventScroll: true });
      });

    // Create cinematic background
    createMovieBackdrop(movie);
    initializeReviews(movie.id);

    const detailsActions = container.querySelector(".details-actions");

    if (detailsActions) {
      detailsActions.appendChild(createWatchlistButton(movie.id));
    }
    // Scroll to reviews after dynamic rendering
    if (window.location.hash === "#reviews") {
      document.getElementById("reviews").scrollIntoView({
        behavior: "smooth",
      });
    }
  } catch (error) {
    console.error("Movie details loading failed:", error);

    container.textContent = "Unable to load movie details. Please try again.";
  }
}

// ========================================
// Application Entry Point
// ========================================

loadMovieDetails();
