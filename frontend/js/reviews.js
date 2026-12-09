import {
    getSession,
    getReviews,
    saveReview
} from "./storage.js";

// ========================================
// Initialize Reviews
// ========================================

export function initializeReviews(movieId) {
    const container = document.getElementById("reviews");

    if (!container) return;

    container.innerHTML = `
        <div class="reviews-header">
            <h2>Ratings & Reviews</h2>
            <div id="averageRating"></div>
        </div>

        <div id="reviewFormContainer"></div>

        <div class="audience-reviews">
            <h3>Audience Reviews</h3>
            <div id="reviewsList"></div>
        </div>
    `;

    try {
        renderReviewForm(movieId);
        renderReviews(movieId);

    } catch (error) {
        console.error("Review initialization failed:", error);

        container.textContent =
            "Unable to load reviews. Please try again.";
    }
}

// ========================================
// Render Review Form
// ========================================

function renderReviewForm(movieId) {
    const container =
        document.getElementById("reviewFormContainer");

    const session = getSession();

    // Guest user
    if (!session) {
        container.innerHTML = `
            <div class="review-login-message">
                <p>Sign in to rate and review this movie.</p>

                <a id="reviewSigninLink"
                   class="btn btn-primary">
                    Sign In to Review
                </a>
            </div>
        `;

        const redirect =
            `movie-details.html?id=${encodeURIComponent(movieId)}#reviews`;

        document.getElementById("reviewSigninLink").href =
            `signin.html?redirect=${encodeURIComponent(redirect)}`;

        return;
    }

    // Find existing user review
    const existingReview = getReviews(movieId).find(
        review => review.userId === session.id
    );

    let selectedRating = existingReview?.rating || 0;

    container.innerHTML = `
        <form id="reviewForm" class="review-form">

            <h3 id="reviewFormTitle">Write a Review</h3>

            <p class="review-subtitle">
                Share your cinematic experience.
            </p>

            <fieldset class="rating-fieldset">

                <legend>Your Rating</legend>

                <div class="star-rating">

                    <button type="button"
                            class="star-btn"
                            data-rating="1"
                            aria-label="1 star"
                            aria-pressed="false">★</button>

                    <button type="button"
                            class="star-btn"
                            data-rating="2"
                            aria-label="2 stars"
                            aria-pressed="false">★</button>

                    <button type="button"
                            class="star-btn"
                            data-rating="3"
                            aria-label="3 stars"
                            aria-pressed="false">★</button>

                    <button type="button"
                            class="star-btn"
                            data-rating="4"
                            aria-label="4 stars"
                            aria-pressed="false">★</button>

                    <button type="button"
                            class="star-btn"
                            data-rating="5"
                            aria-label="5 stars"
                            aria-pressed="false">★</button>

                    <span id="ratingValue"
                          aria-live="polite">0/5</span>

                </div>

            </fieldset>

            <label for="reviewText">Your Review</label>

            <textarea
                id="reviewText"
                placeholder="What did you think about this movie?"
                minlength="10"
                maxlength="1000"
                rows="5"
                required
            ></textarea>

            <div class="review-character-count"
                 id="characterCount">
                0/1000 characters
            </div>

            <p id="reviewMessage"
               class="review-message"
               role="status"></p>

            <button type="submit"
                    id="submitReview"
                    class="submit-review-btn">
                Submit Review
            </button>

        </form>
    `;

    const form = document.getElementById("reviewForm");
    const textarea = document.getElementById("reviewText");
    const message = document.getElementById("reviewMessage");
    const submitButton = document.getElementById("submitReview");

    const stars = container.querySelectorAll(".star-btn");

    if (existingReview) {
        textarea.value = existingReview.comment;

        document.getElementById("reviewFormTitle")
            .textContent = "Edit Your Review";

        submitButton.textContent = "Update Review";
    }

    // Update selected stars
    function updateStars() {
        stars.forEach(star => {
            const value = Number(star.dataset.rating);

            star.classList.toggle(
                "selected",
                value <= selectedRating
            );

            star.setAttribute(
                "aria-pressed",
                String(value === selectedRating)
            );
        });

        document.getElementById("ratingValue")
            .textContent = `${selectedRating}/5`;
    }

    // Update character count
    function updateCharacterCount() {
        document.getElementById("characterCount")
            .textContent =
                `${textarea.value.length}/1000 characters`;
    }

    // Star selection
    stars.forEach(star => {
        star.addEventListener("click", () => {
            selectedRating = Number(star.dataset.rating);

            updateStars();

            message.textContent = "";
        });
    });

    textarea.addEventListener(
        "input",
        updateCharacterCount
    );

    updateStars();
    updateCharacterCount();

    // Submit review
    form.addEventListener("submit", event => {
        event.preventDefault();

        message.className = "review-message";

        if (selectedRating === 0) {
            message.textContent =
                "Please select a star rating.";

            message.classList.add("error");

            return;
        }

        const comment = textarea.value.trim();

        if (comment.length < 10) {
            message.textContent =
                "Please enter at least 10 characters.";

            message.classList.add("error");

            return;
        }

        submitButton.disabled = true;

        try {
            saveReview(movieId, selectedRating, comment);

            renderReviews(movieId);

            message.textContent =
                "Your review has been saved successfully!";

            message.classList.add("success");

            submitButton.textContent = "Update Review";

            document.getElementById("reviewFormTitle")
                .textContent = "Edit Your Review";

        } catch (error) {
            console.error("Review submission failed:", error);

            message.textContent = error.message;
            message.classList.add("error");

        } finally {
            submitButton.disabled = false;
        }
    });
}

// ========================================
// Render Audience Reviews
// ========================================

function renderReviews(movieId) {
    const reviews = getReviews(movieId);

    const container =
        document.getElementById("reviewsList");

    const averageContainer =
        document.getElementById("averageRating");

    container.replaceChildren();

    // Calculate average rating
    const average = reviews.length
        ? reviews.reduce(
            (total, review) => total + review.rating,
            0
        ) / reviews.length
        : 0;

    averageContainer.textContent = reviews.length
        ? `★ ${average.toFixed(1)}/5 · ${reviews.length} reviews`
        : "Not rated yet";

    // Empty state
    if (reviews.length === 0) {
        const emptyMessage = document.createElement("p");

        emptyMessage.className = "reviews-empty";

        emptyMessage.textContent =
            "No reviews yet. Be the first to review this movie.";

        container.appendChild(emptyMessage);

        return;
    }

    const fragment = document.createDocumentFragment();

    reviews.forEach(review => {
        const card = document.createElement("article");

        card.className = "user-review-card";

        const header = document.createElement("div");

        header.className = "user-review-header";

        const user = document.createElement("div");

        user.className = "review-user";

        const avatar = document.createElement("div");

        avatar.className = "review-avatar";

        avatar.textContent =
            (review.userName || "User")
                .charAt(0)
                .toUpperCase();

        const username = document.createElement("strong");

        username.textContent = review.userName;

        user.append(avatar, username);

        const rating = document.createElement("span");

        rating.className = "user-review-rating";

        rating.textContent =
            "★".repeat(review.rating) +
            "☆".repeat(5 - review.rating);

        rating.setAttribute(
            "aria-label",
            `${review.rating} out of 5 stars`
        );

        header.append(user, rating);

        const comment = document.createElement("p");

        comment.className = "user-review-comment";

        comment.textContent = review.comment;

        const date = document.createElement("time");

        date.className = "review-date";

        date.dateTime = review.updatedAt;

        date.textContent = new Date(
            review.updatedAt
        ).toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric"
        });

        card.append(header, comment, date);

        fragment.appendChild(card);
    });

    container.appendChild(fragment);
}