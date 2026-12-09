const path = require("node:path");

require("dotenv").config({
    path: path.join(__dirname, ".env")
});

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

/* =========================================================
   CONFIGURATION
========================================================= */

const PORT = Number(process.env.PORT) || 5000;

const IS_PRODUCTION =
    process.env.NODE_ENV === "production";

const FRONTEND_DIR = path.resolve(
    __dirname,
    "../frontend"
);

const ALLOWED_ORIGINS = (
    process.env.FRONTEND_ORIGIN || ""
)
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

/* =========================================================
   ORIGIN VALIDATION
========================================================= */

function isAllowedOrigin(origin, req) {
    // Requests such as server-to-server requests may not
    // contain an Origin header.
    if (!origin) {
        return true;
    }

    if (ALLOWED_ORIGINS.includes(origin)) {
        return true;
    }

    // Allow frontend and backend when served by
    // this same Express application.
    if (req?.get("host")) {
        const protocol =
            IS_PRODUCTION
                ? "https"
                : req.protocol;

        const sameOrigin =
            `${protocol}://${req.get("host")}`;

        if (origin === sameOrigin) {
            return true;
        }
    }

    return false;
}

/* =========================================================
   EXPRESS SECURITY / PROXY SETTINGS
========================================================= */

app.disable("x-powered-by");

if (IS_PRODUCTION) {
    app.set("trust proxy", 1);
}

/* =========================================================
   CORS
========================================================= */

app.use(
    cors((req, callback) => {
        const requestOrigin =
            req.header("Origin");

        if (
            isAllowedOrigin(
                requestOrigin,
                req
            )
        ) {
            callback(null, {
                origin:
                    requestOrigin || true,
                credentials: true
            });

            return;
        }

        callback(null, {
            origin: false
        });
    })
);

/* =========================================================
   REQUEST PARSING
========================================================= */

app.use(
    express.json({
        limit: "16kb"
    })
);

app.use(
    express.urlencoded({
        extended: false,
        limit: "16kb"
    })
);

/* =========================================================
   PUBLIC API ROUTES
========================================================= */

// Health check used by Render.
app.get("/api/health", (req, res) => {
    const databaseConnected =
        mongoose.connection.readyState === 1;

    return res
        .status(
            databaseConnected ? 200 : 503
        )
        .json({
            success:
                databaseConnected,

            message:
                "Cinevora backend is running",

            database:
                databaseConnected
                    ? "connected"
                    : "disconnected"
        });
});

app.get("/api", (req, res) => {
    return res.status(200).json({
        success: true,
        message:
            "Welcome to Cinevora API"
    });
});

// Movie API
app.use(
    "/api/movies",
    movieRoutes
);

/* =========================================================
   START APPLICATION
========================================================= */

async function startServer() {
    let server;

    try {
        /* -------------------------------------------------
           Validate required environment variables
        ------------------------------------------------- */

        if (
            !process.env.SESSION_SECRET ||
            process.env.SESSION_SECRET.length <
            32
        ) {
            throw new Error(
                "SESSION_SECRET must contain at least 32 characters."
            );
        }

        /* -------------------------------------------------
           MongoDB
        ------------------------------------------------- */

        await connectDB();

        // Ensure MongoDB indexes such as unique email
        // are created before accepting requests.
        await User.init();

        /* -------------------------------------------------
           SESSION CONFIGURATION
        ------------------------------------------------- */

        const sessionMiddleware =
            session({
                name: "cinevora.sid",

                secret:
                    process.env
                        .SESSION_SECRET,

                resave: false,

                saveUninitialized:
                    false,

                store:
                    MongoStore.create({
                        client:
                            mongoose.connection.getClient(),

                        collectionName:
                            "sessions",

                        ttl:
                            24 * 60 * 60
                    }),

                cookie: {
                    httpOnly: true,

                    secure:
                        IS_PRODUCTION,

                    sameSite: "lax",

                    maxAge:
                        24 *
                        60 *
                        60 *
                        1000
                }
            });

        /*
         * Authentication currently uses sessions.
         *
         * If additional protected APIs are added later,
         * mount this middleware on those APIs too.
         */
        app.use(
            "/api/auth",
            sessionMiddleware
        );

        /* -------------------------------------------------
           BASIC CSRF / ORIGIN PROTECTION
        ------------------------------------------------- */

        app.use(
            "/api/auth",
            (req, res, next) => {
                const unsafeMethods =
                    new Set([
                        "POST",
                        "PUT",
                        "PATCH",
                        "DELETE"
                    ]);

                if (
                    unsafeMethods.has(
                        req.method
                    ) &&
                    req.headers.origin &&
                    !isAllowedOrigin(
                        req.headers.origin,
                        req
                    )
                ) {
                    return res
                        .status(403)
                        .json({
                            success:
                                false,

                            message:
                                "Origin not allowed"
                        });
                }

                return next();
            }
        );

        /* -------------------------------------------------
           AUTHENTICATION ROUTES
        ------------------------------------------------- */

        app.use(
            "/api/auth",
            authRoutes
        );

        /* -------------------------------------------------
           UNKNOWN API ROUTES
        ------------------------------------------------- */

        app.use(
            "/api",
            (req, res) => {
                return res
                    .status(404)
                    .json({
                        success:
                            false,

                        message:
                            "API endpoint not found"
                    });
            }
        );

        /* -------------------------------------------------
           FRONTEND
        ------------------------------------------------- */

        app.use(
            express.static(
                FRONTEND_DIR,
                {
                    index:
                        "index.html"
                }
            )
        );

        /*
         * Your frontend uses real .html pages such as:
         *
         * /movie-details.html
         * /player.html
         * /signin.html
         *
         * express.static() handles those automatically.
         */

        /* -------------------------------------------------
           FRONTEND 404
        ------------------------------------------------- */

        app.use((req, res) => {
            /*
             * Return JSON for API requests.
             */
            if (
                req.path.startsWith(
                    "/api/"
                )
            ) {
                return res
                    .status(404)
                    .json({
                        success:
                            false,

                        message:
                            "API endpoint not found"
                    });
            }

            /*
             * Return normal 404 for missing
             * frontend resources/pages.
             */
            return res
                .status(404)
                .send(
                    "404 - Resource not found"
                );
        });

        /* -------------------------------------------------
           START HTTP SERVER
        ------------------------------------------------- */

        server = app.listen(
            PORT,
            "0.0.0.0",
            () => {
                console.log(
                    `Cinevora server running on port ${PORT}`
                );

                console.log(
                    `Environment: ${IS_PRODUCTION
                        ? "production"
                        : "development"
                    }`
                );
            }
        );

        /* -------------------------------------------------
           GRACEFUL SHUTDOWN
        ------------------------------------------------- */

        let isShuttingDown =
            false;

        const shutdown =
            async (signal) => {
                if (
                    isShuttingDown
                ) {
                    return;
                }

                isShuttingDown =
                    true;

                console.log(
                    `Received ${signal}. Shutting down...`
                );

                server.close(
                    async () => {
                        try {
                            await mongoose.connection.close();

                            console.log(
                                "MongoDB connection closed."
                            );

                            process.exit(
                                0
                            );
                        } catch (
                        error
                        ) {
                            console.error(
                                "Shutdown error:",
                                error.message
                            );

                            process.exit(
                                1
                            );
                        }
                    }
                );
            };

        process.once(
            "SIGINT",
            () =>
                shutdown(
                    "SIGINT"
                )
        );

        process.once(
            "SIGTERM",
            () =>
                shutdown(
                    "SIGTERM"
                )
        );
    } catch (error) {
        console.error(
            "Server startup failed:",
            error.message ||
            error.name
        );

        if (
            mongoose.connection
                .readyState !== 0
        ) {
            try {
                await mongoose.connection.close();
            } catch (
            closeError
            ) {
                console.error(
                    "MongoDB cleanup failed:",
                    closeError.message
                );
            }
        }

        process.exit(1);
    }
}

startServer();