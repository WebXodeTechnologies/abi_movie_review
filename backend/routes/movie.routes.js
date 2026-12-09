const express = require("express");

const {
    getPopularMovies,
    getMovieTrailer
} = require("../controllers/movie.controller");

const router = express.Router();

// Popular movies

router.get("/popular", getPopularMovies);

// Movie trailer

router.get("/:id/trailer", getMovieTrailer);

module.exports = router;