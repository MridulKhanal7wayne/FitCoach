
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");

const { pool } = require("./config/database");

const app = express();

const PORT = process.env.PORT || 8000;

// Validate required environment variables
if (!process.env.DATABASE_URL || !process.env.JWT_SECRET) {
    throw new Error("Missing required environment variables");
}

if (process.env.JWT_SECRET.length < 32) {
    throw new Error("JWT_SECRET must be at least 32 characters");
}

// Middleware
app.use(cors({
    origin: process.env.FRONTEND_URL || "http://localhost:5173",
    credentials: true
}));

app.use(express.json({ limit: "20kb" }));
app.use(cookieParser());

// Health check
app.get("/health", (req, res) => {
    res.json({
        success: true,
        message: "FitCoach API is running"
    });
});

// Authentication rate limiter


// Routes
app.use("/api/auth", require("./routes/auth.routes"));

app.use(
    "/api/workouts",
    require("./routes/workout.routes")
);
app.use(
    "/api/coach",
    require("./routes/coach.routes")
);
app.use("/api/meals", require("./routes/meal.routes")); 
app.use("/api/summaries", require("./routes/summary.routes"));
app.use("/api/foods", require("./routes/food.routes"));
// Start server after checking database
async function startServer() {
    try {
        await pool.query("SELECT 1");

        app.listen(PORT, () => {
            console.log(`FitCoach API running on port ${PORT}`);
        });

    } catch (error) {
        console.error("Database connection failed:", error);
        process.exit(1);
    }
}

startServer();
