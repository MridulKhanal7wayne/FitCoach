
const express = require("express");

const router = express.Router();

const {
    createWorkout,
    getMyWorkouts,
    getWorkoutById,
    updateWorkout,
    deleteWorkout
} = require("../controllers/workout.controller");

const { authenticateUser } = require("../middleware/auth.middleware");

// Create workout
router.post("/", authenticateUser, createWorkout);

// Get all my workouts
router.get("/", authenticateUser, getMyWorkouts);

// Get one workout by ID
router.get("/:id", authenticateUser, getWorkoutById);

router.patch("/:id", authenticateUser, updateWorkout);
router.delete("/:id", authenticateUser, deleteWorkout);
module.exports = router;
