const express = require("express");
const { rateLimit } = require("express-rate-limit");

const {
    register,
    login,
    getCurrentUser,
    logout
} = require("../controllers/auth.controller");

const router = express.Router();

const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 30,
    message: {
        success: false,
        message: "Too many requests. Please try again later."
    }
});

router.post("/register", authLimiter, register);
router.post("/login", authLimiter, login);
router.get("/me", getCurrentUser);
router.post("/logout", logout);

module.exports = router;