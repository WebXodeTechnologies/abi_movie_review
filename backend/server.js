require("dotenv").config();

const path = require("node:path");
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
const IS_PRODUCTION = process.env.NODE_ENV === "production";
const FRONTEND_DIR = path.join(__dirname, "../frontend");

const ALLOWED_ORIGINS = (process.env.FRONTEND_ORIGIN || "")
    .split(",")
    .map(origin => origin.trim())
    .filter(Boolean);

function isAllowedOrigin(origin, req) {
    if (!origin) return true;
    if (ALLOWED_ORIGINS.includes(origin)) return true;

    if (req && req.get("host")) {
        const sameOrigin = `${req.protocol}://${req.get("host")}`;
        if (origin === sameOrigin) return true;
    }

    return false;
}

app.disable("x-powered-by");

if (IS_PRODUCTION) {
    app.set("trust proxy", 1);
}

app.use(cors((req, callback) => {
    const requestOrigin = req.header("Origin");

    if (isAllowedOrigin(requestOrigin, req)) {
        return callback(null, {
            origin: requestOrigin || true,
            credentials: true
        });
    }

    return callback(null, { origin: false });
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

// API root endpoint
app.get("/api", (req, res) => {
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
            process.env.SESSION_SECRET.length < 32
        ) {
            throw new Error("SESSION_SECRET must be at least 32 characters");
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
                !isAllowedOrigin(req.headers.origin, req)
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

        // Unknown API endpoints
        app.use("/api", (req, res) => {
            res.status(404).json({
                success: false,
                message: "Endpoint not found"
            });
        });

        // Serve frontend static assets
        app.use(express.static(FRONTEND_DIR));

        // Unknown frontend routes
        app.use((req, res) => {
            res.status(404).json({
                success: false,
                message: "Resource not found"
            });
        });

        // Start server only after database connection
        const server = app.listen(PORT, () => {
            console.log(
                `Cinevora server running at http://localhost:${PORT}`
            );
        });

        const shutdown = async (signal) => {
            console.log(`Received ${signal}. Shutting down gracefully...`);
            server.close(async () => {
                await mongoose.connection.close();
                process.exit(0);
            });
        };

        process.on("SIGINT", () => shutdown("SIGINT"));
        process.on("SIGTERM", () => shutdown("SIGTERM"));

    } catch (error) {
        console.error("Server startup failed:", error.message || error.name);

        process.exit(1);
    }
}

startServer();
