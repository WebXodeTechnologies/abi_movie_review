import { MOVIES_API_URL } from "./config.js";
import { getCurrentUser } from "./auth_api.js";

// ========================================
// API Configuration
// ========================================

const API_BASE_URL = MOVIES_API_URL;

// ========================================
// DOM Elements
// ========================================

const videoContainer =
    document.getElementById("videoContainer");

const playerTitle =
    document.getElementById("playerTitle");

const playerSubtitle =
    document.getElementById("playerSubtitle");

const trailerName =
    document.getElementById("trailerName");

const playerMessage =
    document.getElementById("playerMessage");

const movieDetailsLink =
    document.getElementById("movieDetailsLink");

const youtubeLink =
    document.getElementById("youtubeLink");

// ========================================
// Get Movie ID
// ========================================

function getMovieId() {

    const params = new URLSearchParams(
        window.location.search
    );

    const movieId = params.get("id");

    if (!movieId || !/^[1-9]\d*$/.test(movieId)) {

        return null;
    }

    return movieId;
}

// ========================================
// Authentication Guard
// ========================================

async function checkAuthentication(movieId) {

    try {

        const user = await getCurrentUser();

        if (user?.id) {

            return true;
        }

    } catch (error) {

        console.error(
            "Session verification failed:",
            error
        );
    }

    const redirectUrl =
        `player.html?id=${encodeURIComponent(movieId)}`;

    window.location.replace(
        `signin.html?redirect=${encodeURIComponent(redirectUrl)}`
    );

    return false;
}

// ========================================
// Fetch Movie Trailer
// ========================================

async function fetchTrailer(movieId) {

    const response = await fetch(
        `${API_BASE_URL}/${encodeURIComponent(movieId)}/trailer`,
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
            `Trailer request failed: ${response.status}`
        );
    }

    const result = await response.json();

    if (!result.success || !result.data) {

        throw new Error("Invalid trailer response.");
    }

    return result.data;
}

// ========================================
// Display Player Error
// ========================================

function showPlayerError(title, message) {

    const errorContainer =
        document.createElement("div");

    errorContainer.className = "player-error";

    const icon = document.createElement("span");

    icon.className = "player-error-icon";

    icon.textContent = "⚠";

    icon.setAttribute("aria-hidden", "true");

    const heading = document.createElement("h2");

    heading.textContent = title;

    const description = document.createElement("p");

    description.textContent = message;

    errorContainer.append(
        icon,
        heading,
        description
    );

    videoContainer.replaceChildren(errorContainer);

    videoContainer.setAttribute(
        "aria-busy",
        "false"
    );
}

// ========================================
// Render YouTube Trailer
// ========================================

function renderTrailer(trailer) {

    // Validate the video source

    if (
        trailer.site !== "YouTube" ||
        typeof trailer.key !== "string" ||
        !/^[a-zA-Z0-9_-]{11}$/.test(trailer.key)
    ) {

        throw new Error("Invalid trailer video source.");
    }

    const iframe = document.createElement("iframe");

    const videoUrl = new URL(
        `https://www.youtube-nocookie.com/embed/${trailer.key}`
    );

    videoUrl.searchParams.set("autoplay", "1");

    videoUrl.searchParams.set("rel", "0");

    videoUrl.searchParams.set("playsinline", "1");

    iframe.src = videoUrl.toString();

    iframe.title =
        trailer.name || "Movie Trailer";

    iframe.allow =
        "accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen";

    iframe.allowFullscreen = true;

    iframe.referrerPolicy =
        "strict-origin-when-cross-origin";

    // Display the video

    videoContainer.replaceChildren(iframe);

    videoContainer.setAttribute(
        "aria-busy",
        "false"
    );

    // Update page information

    playerTitle.textContent =
        trailer.name || "Movie Trailer";

    trailerName.textContent =
        trailer.name || "Movie Trailer";

    playerSubtitle.textContent =
        "Sit back, relax and enjoy the trailer.";

    document.title =
        `${trailer.name || "Movie Trailer"} | Cinevora`;

    // External playback fallback

    youtubeLink.href =
        `https://www.youtube.com/watch?v=${trailer.key}`;

    youtubeLink.hidden = false;

    playerMessage.textContent =
        "If playback does not start automatically, press the play button.";
}

// ========================================
// Initialize Movie Player
// ========================================

async function initializePlayer() {

    if (!videoContainer) {

        return;
    }

    const movieId = getMovieId();

    // Validate movie ID

    if (!movieId) {

        showPlayerError(
            "Invalid Movie",
            "Please select a movie from the homepage."
        );

        return;
    }

    // Verify authentication before loading video

    if (!(await checkAuthentication(movieId))) {

        return;
    }

    // Configure movie details link

    movieDetailsLink.href =
        `movie-details.html?id=${encodeURIComponent(movieId)}`;

    try {

        const trailer = await fetchTrailer(movieId);

        // Handle unavailable trailers

        if (!trailer) {

            showPlayerError(
                "Trailer Unavailable",
                "A trailer is not currently available for this movie."
            );

            playerSubtitle.textContent =
                "Explore other movies on Cinevora.";

            return;
        }

        // Render trailer

        renderTrailer(trailer);

    } catch (error) {

        console.error(
            "Player initialization failed:",
            error
        );

        showPlayerError(
            "Unable to Load Trailer",
            "Please check your connection and try again."
        );
    }
}

// ========================================
// Application Entry Point
// ========================================

initializePlayer();