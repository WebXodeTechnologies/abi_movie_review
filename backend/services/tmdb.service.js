const https = require("node:https");

const TMDB_BASE_URL = process.env.TMDB_BASE_URL;
const TMDB_API_KEY = process.env.TMDB_API_KEY;

const REQUEST_TIMEOUT = 15000;

async function fetchFromTMDB(endpoint, params = {}) {

    // Validate environment configuration
    if (!TMDB_BASE_URL || !TMDB_API_KEY) {
        throw new Error("TMDB configuration is missing");
    }

    // Construct TMDB API URL
    const url = new URL(`${TMDB_BASE_URL}${endpoint}`);

    url.search = new URLSearchParams({
        ...params,
        api_key: TMDB_API_KEY
    }).toString();

    return new Promise((resolve, reject) => {

        const request = https.get(
            url,
            {
                headers: {
                    Accept: "application/json"
                }
            },
            (response) => {

                let data = "";

                response.setEncoding("utf8");

                response.on("data", (chunk) => {
                    data += chunk;
                });

                response.on("error", reject);

                response.on("end", () => {

                    const statusCode = response.statusCode;

                    if (statusCode < 200 || statusCode >= 300) {
                        reject(
                            new Error(
                                `TMDB request failed: ${statusCode}`
                            )
                        );
                        return;
                    }

                    try {
                        const result = JSON.parse(data);
                        resolve(result);

                    } catch {
                        reject(
                            new Error("Invalid JSON response from TMDB")
                        );
                    }
                });
            }
        );

        // Enforce request deadline
        const timeout = setTimeout(() => {
            request.destroy(
                new Error("TMDB request timed out")
            );
        }, REQUEST_TIMEOUT);

        request.on("close", () => {
            clearTimeout(timeout);
        });

        // Handle network errors
        request.on("error", (error) => {
            reject(error);
        });
    });
}

module.exports = {
    fetchFromTMDB
};