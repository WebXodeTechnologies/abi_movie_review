const express = require("express");

const {
    getPopularMovies,
    getMovieById,
    getMovieTrailer
} = require("../controllers/movie.controller");

const router = express.Router();

// Popular movies
router.get("/popular", getPopularMovies);

// Movie trailer
router.get("/:id/trailer", getMovieTrailer);

// Movie details by ID
router.get("/:id", getMovieById);

module.exports = router;