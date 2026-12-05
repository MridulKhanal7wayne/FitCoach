
const { db } = require("../config/database");
const { workoutsTable } = require("../db/schema");

const { eq, desc, and } = require("drizzle-orm");

// Allowed workout categories
const allowedCategories = [
    "run",
    "cycling",
    "gym",
    "cardio"
];

// Allowed workout feelings
const allowedFeelings = [
    "excellent",
    "good",
    "average",
    "tired",
    "exhausted"
];

// ======================================
// CREATE WORKOUT
// ======================================

async function createWorkout(req, res) {
    try {
        const {
            category,
            workoutDate,
            durationMinutes,
            distanceKm,
            feeling,
            details,
            comments
        } = req.body;

        // 1. Validate category
        if (!allowedCategories.includes(category)) {
            return res.status(400).json({
                success: false,
                message: "Invalid workout category"
            });
        }

        // 2. Validate workout date
        if (
            typeof workoutDate !== "string" ||
            !workoutDate.trim() ||
            Number.isNaN(new Date(workoutDate).getTime())
        ) {
            return res.status(400).json({
                success: false,
                message: "A valid workout date is required"
            });
        }

        const parsedDate = new Date(workoutDate);

        // 3. Validate duration
        if (
            !Number.isInteger(durationMinutes) ||
            durationMinutes <= 0
        ) {
            return res.status(400).json({
                success: false,
                message: "Duration must be a positive integer"
            });
        }

        // 4. Validate distance
        if (
            distanceKm !== undefined &&
            distanceKm !== null &&
            (
                typeof distanceKm !== "number" ||
                !Number.isFinite(distanceKm) ||
                distanceKm < 0
            )
        ) {
            return res.status(400).json({
                success: false,
                message: "Distance must be a non-negative number"
            });
        }

        // 5. Validate feeling
        if (
            feeling !== undefined &&
            feeling !== null &&
            !allowedFeelings.includes(feeling)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid workout feeling"
            });
        }

        // 6. Validate details and comments
        if (
            (details !== undefined &&
                details !== null &&
                typeof details !== "string") ||
            (comments !== undefined &&
                comments !== null &&
                typeof comments !== "string")
        ) {
            return res.status(400).json({
                success: false,
                message: "Details and comments must be text"
            });
        }

        // 7. Calculate pace automatically
        let pace = null;

        if (
            distanceKm !== undefined &&
            distanceKm !== null &&
            distanceKm > 0 &&
            ["run", "cycling"].includes(category)
        ) {
            pace = Number(
                (durationMinutes / distanceKm).toFixed(2)
            );
        }

        // 8. Insert workout into PostgreSQL
        const [newWorkout] = await db
            .insert(workoutsTable)
            .values({
                studentId: req.user.id,
                category,
                workoutDate: parsedDate,
                durationMinutes,
                distanceKm: distanceKm ?? null,
                pace,
                feeling: feeling ?? null,
                details: details?.trim() || null,
                comments: comments?.trim() || null
            })
            .returning();

        // 9. Return response
        return res.status(201).json({
            success: true,
            message: "Workout logged successfully",
            workout: newWorkout
        });

    } catch (error) {
        console.error("Create workout error:", error);

        return res.status(500).json({
            success: false,
            message: "Could not log workout"
        });
    }
}

// ======================================
// GET MY WORKOUTS
// ======================================

async function getMyWorkouts(req, res) {
    try {
        const workouts = await db
            .select()
            .from(workoutsTable)
            .where(eq(workoutsTable.studentId, req.user.id))
            .orderBy(desc(workoutsTable.workoutDate));

        return res.status(200).json({
            success: true,
            count: workouts.length,
            workouts
        });

    } catch (error) {
        console.error("Get workouts error:", error);

        return res.status(500).json({
            success: false,
            message: "Could not fetch workouts"
        });
    }
}

// ======================================
// GET SINGLE WORKOUT
// ======================================

async function getWorkoutById(req, res) {
    try {
        const { id } = req.params;

        // Find workout belonging to logged-in student
        const [workout] = await db
            .select()
            .from(workoutsTable)
            .where(
                and(
                    eq(workoutsTable.id, id),
                    eq(workoutsTable.studentId, req.user.id)
                )
            )
            .limit(1);

        // Workout not found or doesn't belong to student
        if (!workout) {
            return res.status(404).json({
                success: false,
                message: "Workout not found"
            });
        }

        return res.status(200).json({
            success: true,
            workout
        });

    } catch (error) {
        console.error("Get workout by ID error:", error);

        return res.status(500).json({
            success: false,
            message: "Could not fetch workout"
        });
    }
}

// ======================================
// UPDATE WORKOUT
// ======================================

async function updateWorkout(req, res) {
    try {
        const { id } = req.params;

        const {
            category,
            workoutDate,
            durationMinutes,
            distanceKm,
            feeling,
            details,
            comments
        } = req.body;

        // Find workout belonging to logged-in student
        const [existingWorkout] = await db
            .select()
            .from(workoutsTable)
            .where(
                and(
                    eq(workoutsTable.id, id),
                    eq(workoutsTable.studentId, req.user.id)
                )
            )
            .limit(1);

        if (!existingWorkout) {
            return res.status(404).json({
                success: false,
                message: "Workout not found"
            });
        }

        // Validate category
        const newCategory = category ?? existingWorkout.category;

        if (!allowedCategories.includes(newCategory)) {
            return res.status(400).json({
                success: false,
                message: "Invalid workout category"
            });
        }

        // Validate duration
        const newDuration =
            durationMinutes ?? existingWorkout.durationMinutes;

        if (
            !Number.isInteger(newDuration) ||
            newDuration <= 0
        ) {
            return res.status(400).json({
                success: false,
                message: "Duration must be a positive integer"
            });
        }

        // Validate distance
        const newDistance =
            distanceKm === undefined
                ? existingWorkout.distanceKm === null
                    ? null
                    : Number(existingWorkout.distanceKm)
                : distanceKm;

        if (
            newDistance !== null &&
            (
                typeof newDistance !== "number" ||
                !Number.isFinite(newDistance) ||
                newDistance < 0
            )
        ) {
            return res.status(400).json({
                success: false,
                message: "Distance must be a non-negative number"
            });
        }

        // Validate feeling
        const newFeeling = feeling ?? existingWorkout.feeling;

        if (
            newFeeling !== null &&
            !allowedFeelings.includes(newFeeling)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid workout feeling"
            });
        }

        // Validate workout date
        let newWorkoutDate = existingWorkout.workoutDate;

        if (workoutDate !== undefined) {
            if (
                typeof workoutDate !== "string" ||
                !workoutDate.trim() ||
                Number.isNaN(new Date(workoutDate).getTime())
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid workout date"
                });
            }

            newWorkoutDate = new Date(workoutDate);
        }

        // Validate optional text fields
        if (
            (details !== undefined && details !== null &&
                typeof details !== "string") ||
            (comments !== undefined && comments !== null &&
                typeof comments !== "string")
        ) {
            return res.status(400).json({
                success: false,
                message: "Details and comments must be text"
            });
        }

        // Recalculate pace
        let pace = null;

        if (
            newDistance !== null &&
            newDistance > 0 &&
            ["run", "cycling"].includes(newCategory)
        ) {
            pace = Number(
                (newDuration / newDistance).toFixed(2)
            );
        }

        // Update workout
        const [updatedWorkout] = await db
            .update(workoutsTable)
            .set({
                category: newCategory,
                workoutDate: newWorkoutDate,
                durationMinutes: newDuration,
                distanceKm: newDistance,
                pace,
                feeling: newFeeling,
                details: details === undefined
                    ? existingWorkout.details
                    : details?.trim() || null,
                comments: comments === undefined
                    ? existingWorkout.comments
                    : comments?.trim() || null
            })
            .where(
                and(
                    eq(workoutsTable.id, id),
                    eq(workoutsTable.studentId, req.user.id)
                )
            )
            .returning();

        return res.status(200).json({
            success: true,
            message: "Workout updated successfully",
            workout: updatedWorkout
        });

    } catch (error) {
        console.error("Update workout error:", error);

        return res.status(500).json({
            success: false,
            message: "Could not update workout"
        });
    }
}

 // ======================================
 // DELETE WORKOUT
 // ======================================

async function deleteWorkout(req, res) {
    try {
        const { id } = req.params;

        // Delete only if the workout belongs to logged-in student
        const [deletedWorkout] = await db
            .delete(workoutsTable)
            .where(
                and(
                    eq(workoutsTable.id, id),
                    eq(workoutsTable.studentId, req.user.id)
                )
            )
            .returning({
                id: workoutsTable.id
            });

        if (!deletedWorkout) {
            return res.status(404).json({
                success: false,
                message: "Workout not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Workout deleted successfully",
            workoutId: deletedWorkout.id
        });

    } catch (error) {
        console.error("Delete workout error:", error);

        return res.status(500).json({
            success: false,
            message: "Could not delete workout"
        });
    }
}

// ======================================
// EXPORT CONTROLLERS
// ======================================

module.exports = {
    createWorkout,
    getMyWorkouts,
    getWorkoutById,
    updateWorkout,
    deleteWorkout
};