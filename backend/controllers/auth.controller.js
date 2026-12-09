const bcrypt = require("bcryptjs");
const User = require("../models/user.model");

function publicUser(user) {
    return {
        id: user._id.toString(),
        name: user.name,
        email: user.email
    };
}

// Register user
async function register(req, res) {
    try {
        const { name, email, password } = req.body || {};

        if (
            typeof name !== "string" ||
            typeof email !== "string" ||
            typeof password !== "string"
        ) {
            return res.status(400).json({
                success: false,
                message: "All fields are required"
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        if (
            name.trim().length < 2 ||
            name.trim().length > 80 ||
            normalizedEmail.length > 254 ||
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail) ||
            password.length < 8 ||
            Buffer.byteLength(password, "utf8") > 72
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid name, email or password"
            });
        }

        const existingUser = await User.findOne({
            email: normalizedEmail
        });

        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: "Email already registered"
            });
        }

        const passwordHash = await bcrypt.hash(password, 12);

        const user = await User.create({
            name: name.trim(),
            email: normalizedEmail,
            passwordHash
        });

        return res.status(201).json({
            success: true,
            message: "Registration successful",
            data: publicUser(user)
        });

    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "Email already registered"
            });
        }

        console.error("Registration failed:", error.name);

        return res.status(500).json({
            success: false,
            message: "Unable to register user"
        });
    }
}

// Login user
async function login(req, res) {
    try {
        const { email, password } = req.body || {};

        if (
            typeof email !== "string" ||
            typeof password !== "string" ||
            Buffer.byteLength(password, "utf8") > 72
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid credentials"
            });
        }

        const user = await User.findOne({
            email: email.trim().toLowerCase()
        }).select("+passwordHash");

        if (!user || !(await bcrypt.compare(
            password,
            user.passwordHash
        ))) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password"
            });
        }

        // Prevent session fixation
        await new Promise((resolve, reject) => {
            req.session.regenerate(error => {
                if (error) return reject(error);
                resolve();
            });
        });

        req.session.userId = user._id.toString();

        await new Promise((resolve, reject) => {
            req.session.save(error => {
                if (error) return reject(error);
                resolve();
            });
        });

        return res.status(200).json({
            success: true,
            message: "Login successful",
            data: publicUser(user)
        });

    } catch (error) {
        console.error("Login failed:", error.name);

        return res.status(500).json({
            success: false,
            message: "Unable to sign in"
        });
    }
}

// Get authenticated user
async function getCurrentUser(req, res) {
    try {
        if (!req.session.userId) {
            return res.status(401).json({
                success: false,
                message: "Not authenticated"
            });
        }

        const user = await User.findById(req.session.userId);

        if (!user) {
            return res.status(401).json({
                success: false,
                message: "User not found"
            });
        }

        return res.json({
            success: true,
            data: publicUser(user)
        });

    } catch (error) {
        console.error("Session lookup failed:", error.name);

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve user"
        });
    }
}

// Logout user
function logout(req, res) {
    req.session.destroy(error => {
        if (error) {
            return res.status(500).json({
                success: false,
                message: "Logout failed"
            });
        }

        res.clearCookie("cinevora.sid", {
            path: "/",
            httpOnly: true,
            sameSite: "lax",
            secure: process.env.NODE_ENV === "production"
        });

        return res.json({
            success: true,
            message: "Logout successful"
        });
    });
}

module.exports = {
    register,
    login,
    getCurrentUser,
    logout
};