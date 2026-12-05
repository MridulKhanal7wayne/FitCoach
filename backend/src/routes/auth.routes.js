
const express = require("express");
const rateLimit = require("express-rate-limit");

const router = express.Router();

const {
    login,
    logout,
    getCurrentUser,
    createStudent
} = require("../controllers/auth.controller");

const { authenticateUser } = require("../middleware/auth.middleware");
const { authorizeRole } = require("../middleware/role.middleware");

// Rate limit login attempts only
const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
        success: false,
        message: "Too many login attempts. Please try again later."
    }
});

router.post("/login", loginLimiter, login);

router.post("/logout", authenticateUser, logout);

router.get("/me", authenticateUser, getCurrentUser);

router.post(
    "/students",
    authenticateUser,
    authorizeRole("coach"),
    createStudent
);

module.exports = router;
