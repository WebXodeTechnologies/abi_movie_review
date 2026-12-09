import { getCurrentUser } from "./auth_api.js";
import {
    getSession,
    getWatchlist,
    isInWatchlist,
    addToWatchlist,
    removeFromWatchlist
} from "./storage.js";

// ========================================
// Create Watchlist Button
// ========================================

export function createWatchlistButton(movieId, onChange) {
    const button = document.createElement("button");

    button.type = "button";
    button.className = "watchlist-btn";

    function updateButton() {
        const saved = isInWatchlist(movieId);

        button.textContent = saved
            ? "✓ Added to Watchlist"
            : "+ Add to Watchlist";

        button.classList.toggle("saved", saved);

        button.setAttribute(
            "aria-pressed",
            String(saved)
        );
    }

    updateButton();

    button.addEventListener("click", () => {
        try {
            if (!getSession()) {
                const redirect =
                    `movie-details.html?id=${encodeURIComponent(movieId)}`;

                window.location.href =
                    `signin.html?redirect=${encodeURIComponent(redirect)}`;

                return;
            }

            if (isInWatchlist(movieId)) {
                removeFromWatchlist(movieId);
            } else {
                addToWatchlist(movieId);
            }

            updateButton();

            if (typeof onChange === "function") {
                onChange();
            }

        } catch (error) {
            console.error("Watchlist update failed:", error);

            alert("Unable to update your watchlist.");
        }
    });

    return button;
}

// ========================================
// Watchlist Empty State
// ========================================

function renderEmptyState(container, isGuest = false) {
    container.innerHTML = `
        <div class="watchlist-empty">

            <div class="watchlist-empty-icon">
                &#9825;
            </div>

            <h2></h2>

            <p></p>

            <a class="btn btn-primary"></a>

        </div>
    `;

    const heading = container.querySelector("h2");
    const description = container.querySelector("p");
    const link = container.querySelector("a");

    if (isGuest) {
        heading.textContent = "Your personal watchlist";

        description.textContent =
            "Sign in to save and manage your favourite movies.";

        link.textContent = "Sign In";

        link.href = "signin.html?redirect=watchlist.html";

    } else {
        heading.textContent = "Your watchlist is empty";

        description.textContent =
            "Discover movies and save them to watch later.";

        link.textContent = "Explore Movies";

        link.href = "index.html";
    }
}

// ========================================
// Initialize Watchlist Page
// ========================================

async function initializeWatchlist() {
    const container =
        document.getElementById("watchlistContainer");

    const count =
        document.getElementById("watchlistCount");

    const message =
        document.getElementById("watchlistMessage");

    if (!container) return;

    try {
        const user = await getCurrentUser().catch(() => null);

        if (!user?.id) {
            count.textContent = "0 saved movies";

            renderEmptyState(container, true);

            return;
        }

        // Dynamic import avoids circular initialization
        const {
            fetchMovies,
            fetchMovieById,
            createMovieCard
        } = await import("./movies.js");

        const movies = await fetchMovies();
        const movieMap = new Map(
            movies.map(movie => [
                String(movie.id),
                movie
            ])
        );

        const initialRecords = getWatchlist();
        const missingIds = initialRecords
            .map(record => record.movieId)
            .filter(id => !movieMap.has(id));

        if (missingIds.length > 0) {
            const extraMovies = await Promise.allSettled(
                missingIds.map(id => fetchMovieById(id))
            );

            extraMovies.forEach(result => {
                if (result.status === "fulfilled" && result.value) {
                    movieMap.set(String(result.value.id), result.value);
                }
            });
        }

        function renderWatchlist() {
            const records = getWatchlist();

            const savedMovies = records
                .map(record => movieMap.get(record.movieId))
                .filter(Boolean);

            count.textContent =
                `${savedMovies.length} saved ${
                    savedMovies.length === 1 ? "movie" : "movies"
                }`;

            container.replaceChildren();

            if (savedMovies.length === 0) {
                renderEmptyState(container);
                return;
            }

            const fragment =
                document.createDocumentFragment();

            savedMovies.forEach(movie => {
                const card = createMovieCard(movie);

                const actions =
                    card.querySelector(".movie-actions");

                // Remove the regular watchlist toggle
                actions.querySelector(".watchlist-btn")?.remove();

                const removeButton =
                    document.createElement("button");

                removeButton.type = "button";

                removeButton.className = "remove-watchlist-btn";

                removeButton.textContent = "Remove from Watchlist";

                removeButton.addEventListener("click", () => {
                    try {
                        removeFromWatchlist(movie.id);

                        renderWatchlist();

                        message.textContent =
                            `${movie.title} removed from your watchlist.`;

                    } catch (error) {
                        console.error("Remove failed:", error);

                        message.textContent =
                            "Unable to remove this movie.";
                    }
                });

                actions.appendChild(removeButton);

                fragment.appendChild(card);
            });

            container.appendChild(fragment);
        }

        renderWatchlist();

    } catch (error) {
        console.error("Watchlist loading failed:", error);

        container.textContent =
            "Unable to load your watchlist. Please try again.";
    }
}

initializeWatchlist();