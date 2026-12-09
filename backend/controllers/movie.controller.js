const { fetchFromTMDB } = require("../services/tmdb.service");

// Get popular movies
async function getPopularMovies(req, res) {
    try {
        const data = await fetchFromTMDB("/movie/popular", {
            language: "en-US",
            page: 1
        });

        return res.status(200).json({
            success: true,
            data: data.results
        });

    } catch (error) {
        console.error("Movie fetching failed:", error.message);

        return res.status(502).json({
            success: false,
            message: "Unable to fetch popular movies"
        });
    }
}

// Select the best available video
function selectBestVideo(videos) {
    const validVideos = videos.filter(video =>
        video.site === "YouTube" &&
        typeof video.key === "string" &&
        /^[a-zA-Z0-9_-]{11}$/.test(video.key)
    );

    return (
        validVideos.find(video =>
            video.type === "Trailer" && video.official
        ) ||
        validVideos.find(video =>
            video.type === "Trailer"
        ) ||
        validVideos.find(video =>
            video.type === "Teaser" && video.official
        ) ||
        validVideos.find(video =>
            video.type === "Teaser"
        ) ||
        null
    );
}

// Get movie trailer
async function getMovieTrailer(req, res) {
    const { id } = req.params;

    if (!/^[1-9]\d*$/.test(id)) {
        return res.status(400).json({
            success: false,
            message: "Invalid movie ID"
        });
    }

    try {
        // Retrieve the movie's original language
        const movie = await fetchFromTMDB(`/movie/${id}`);

        // Search English and original-language videos
        const languages = [
            ...new Set([
                "en-US",
                movie.original_language
            ].filter(Boolean))
        ];

        const results = await Promise.all(
            languages.map(language =>
                fetchFromTMDB(`/movie/${id}/videos`, {
                    language
                })
            )
        );

        const videos = results.flatMap(result =>
            Array.isArray(result.results)
                ? result.results
                : []
        );

        const trailer = selectBestVideo(videos);

        if (!trailer) {
            return res.status(404).json({
                success: false,
                message: "Trailer not available"
            });
        }

        return res.status(200).json({
            success: true,
            data: {
                movieId: id,
                name: trailer.name,
                key: trailer.key,
                site: trailer.site,
                type: trailer.type,
                official: trailer.official
            }
        });

    } catch (error) {
        console.error("Trailer fetching failed:", {
            message: error.message,
            code: error.code || error.cause?.code
        });

        return res.status(502).json({
            success: false,
            message: "Unable to fetch movie trailer"
        });
    }
}

module.exports = {
    getPopularMovies,
    getMovieTrailer
};