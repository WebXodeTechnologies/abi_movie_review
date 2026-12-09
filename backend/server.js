require("dotenv").config();

const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const session = require("express-session");

const connectMongo = require("connect-mongo");
const MongoStore =
    connectMongo.default ||
    connectMongo.MongoStore ||
    connectMongo;

const connectDB = require("./config/db");
const User = require("./models/user.model");

const movieRoutes = require("./routes/movie.routes");
const authRoutes = require("./routes/auth.routes");

const app = express();

const PORT = process.env.PORT || 5000;
const FRONTEND_ORIGIN = process.env.FRONTEND_ORIGIN;
const IS_PRODUCTION = process.env.NODE_ENV === "production";

app.disable("x-powered-by");

app.use(cors({
    origin: FRONTEND_ORIGIN,
    credentials: true
}));

app.use(express.json({ limit: "16kb" }));

// Health check
app.get("/api/health", (req, res) => {
    const connected = mongoose.connection.readyState === 1;

    return res.status(connected ? 200 : 503).json({
        success: connected,
        message: "Cinevora backend is running",
        database: connected ? "connected" : "disconnected"
    });
});

// Root endpoint
app.get("/", (req, res) => {
    res.json({
        success: true,
        message: "Welcome to Cinevora API"
    });
});

// Existing movie routes
app.use("/api/movies", movieRoutes);

async function startServer() {
    try {
        if (
            !process.env.SESSION_SECRET ||
            process.env.SESSION_SECRET.length < 32 ||
            !FRONTEND_ORIGIN
        ) {
            throw new Error("Missing server configuration");
        }

        // Connect MongoDB
        await connectDB();

        // Ensure the unique email index exists
        await User.init();

        // Configure server-side sessions
        app.use("/api/auth", session({
            name: "cinevora.sid",

            secret: process.env.SESSION_SECRET,

            resave: false,
            saveUninitialized: false,

            store: MongoStore.create({
                client: mongoose.connection.getClient(),
                collectionName: "sessions"
            }),

            cookie: {
                httpOnly: true,
                secure: IS_PRODUCTION,
                sameSite: "lax",
                maxAge: 24 * 60 * 60 * 1000
            }
        }));

        // Reject untrusted browser origins for write operations
        app.use("/api/auth", (req, res, next) => {
            if (
                req.method === "POST" &&
                req.headers.origin &&
                req.headers.origin !== FRONTEND_ORIGIN
            ) {
                return res.status(403).json({
                    success: false,
                    message: "Origin not allowed"
                });
            }

            next();
        });

        // Authentication routes
        app.use("/api/auth", authRoutes);

        // Unknown endpoints
        app.use((req, res) => {
            res.status(404).json({
                success: false,
                message: "Endpoint not found"
            });
        });

        // Start server only after database connection
        app.listen(PORT, () => {
            console.log(
                `Cinevora server running at http://localhost:${PORT}`
            );
        });

    } catch (error) {
        console.error("Server startup failed:", error.name);

        process.exit(1);
    }
}

startServer();