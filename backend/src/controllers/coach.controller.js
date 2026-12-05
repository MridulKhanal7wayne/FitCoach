
const { db } = require("../config/database");

const {
    usersTable,
    workoutsTable,
    mealsTable,
    mealItemsTable,
    coachFeedbackTable
} = require("../db/schema");

const { eq, asc, desc, inArray, and } = require("drizzle-orm");
// ======================================
// GET ALL STUDENTS
// ======================================

async function getAllStudents(req, res) {
    try {
        const students = await db
            .select({
                id: usersTable.id,
                name: usersTable.name,
                email: usersTable.email,
                role: usersTable.role,
                createdAt: usersTable.createdAt
            })
            .from(usersTable)
            .where(eq(usersTable.role, "student"))
            .orderBy(asc(usersTable.name));

        return res.status(200).json({
            success: true,
            count: students.length,
            students
        });

    } catch (error) {
        console.error("Get students error:", error);

        return res.status(500).json({
            success: false,
            message: "Could not fetch students"
        });
    }
}

// ======================================
// GET STUDENT WORKOUTS
// ======================================

async function getStudentWorkouts(req, res) {
    try {
        const { studentId } = req.params;

        // Check whether student exists
        const [student] = await db
            .select({
                id: usersTable.id,
                name: usersTable.name,
                email: usersTable.email,
                role: usersTable.role
            })
            .from(usersTable)
            .where(eq(usersTable.id, studentId))
            .limit(1);

        if (!student || student.role !== "student") {
            return res.status(404).json({
                success: false,
                message: "Student not found"
            });
        }

        // Fetch student's workouts
        const workouts = await db
            .select()
            .from(workoutsTable)
            .where(eq(workoutsTable.studentId, studentId))
            .orderBy(desc(workoutsTable.workoutDate));

        return res.status(200).json({
            success: true,
            student,
            count: workouts.length,
            workouts
        });

    } catch (error) {
        console.error("Get student workouts error:", error);

        return res.status(500).json({
            success: false,
            message: "Could not fetch student workouts"
        });
    }
}

async function getStudentMeals(req, res) {
    try {
        const { studentId } = req.params;

        // Verify student exists.
        const [student] = await db
            .select({
                id: usersTable.id,
                name: usersTable.name,
                email: usersTable.email,
                role: usersTable.role
            })
            .from(usersTable)
            .where(eq(usersTable.id, studentId))
            .limit(1);

        if (!student || student.role !== "student") {
            return res.status(404).json({
                success: false,
                message: "Student not found"
            });
        }

        // Get student's meals.
        const meals = await db
            .select()
            .from(mealsTable)
            .where(eq(mealsTable.studentId, studentId))
            .orderBy(desc(mealsTable.mealTime));

        const mealIds = meals.map((meal) => meal.id);

        let items = [];

        if (mealIds.length > 0) {
            items = await db
                .select()
                .from(mealItemsTable)
                .where(inArray(mealItemsTable.mealId, mealIds));
        }

        const mealsWithNutrition = meals.map((meal) => {
            const mealItems = items.filter(
                (item) => item.mealId === meal.id
            );

            const databaseCalories = mealItems.reduce(
                (total, item) => total + Number(item.calories),
                0
            );

            const protein = mealItems.reduce(
                (total, item) => total + Number(item.protein),
                0
            );

            const carbs = mealItems.reduce(
                (total, item) => total + Number(item.carbs),
                0
            );

            const fat = mealItems.reduce(
                (total, item) => total + Number(item.fat),
                0
            );

            const manualCalories = Number(meal.manualCalories || 0);

            return {
                ...meal,
                items: mealItems,
                nutrition: {
                    manualCalories,
                    databaseCalories: Math.round(databaseCalories * 100) / 100,
                    totalCalories:
                        Math.round((manualCalories + databaseCalories) * 100) / 100,
                    protein: Math.round(protein * 100) / 100,
                    carbs: Math.round(carbs * 100) / 100,
                    fat: Math.round(fat * 100) / 100
                }
            };
        });

        return res.status(200).json({
            success: true,
            student,
            count: mealsWithNutrition.length,
            meals: mealsWithNutrition
        });

    } catch (error) {
        console.error("Get student meals error:", error);

        return res.status(500).json({
            success: false,
            message: "Could not fetch student meals"
        });
    }
}

async function createMealFeedback(req, res) {
    try {
        const { studentId, mealId } = req.params;
        const { comment } = req.body;

        // Validate IDs
        const isValidUUID = (value) =>
            typeof value === "string" &&
            /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);

        if (!isValidUUID(studentId) || !isValidUUID(mealId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid student or meal ID"
            });
        }

        // Validate comment
        if (
            typeof comment !== "string" ||
            comment.trim().length === 0
        ) {
            return res.status(400).json({
                success: false,
                message: "Feedback comment is required"
            });
        }

        // Verify that the meal belongs to this student.
        const [meal] = await db
            .select({
                id: mealsTable.id,
                studentId: mealsTable.studentId,
                mealType: mealsTable.mealType
            })
            .from(mealsTable)
            .where(
                and(
                    eq(mealsTable.id, mealId),
                    eq(mealsTable.studentId, studentId)
                )
            )
            .limit(1);

        if (!meal) {
            return res.status(404).json({
                success: false,
                message: "Meal not found for this student"
            });
        }

        // Save feedback
        const [feedback] = await db
            .insert(coachFeedbackTable)
            .values({
                coachId: req.user.id,
                studentId,
                mealId,
                comment: comment.trim()
            })
            .returning();

        return res.status(201).json({
            success: true,
            message: "Meal feedback added successfully",
            feedback
        });

    } catch (error) {
        console.error("Create meal feedback error:", error);

        return res.status(500).json({
            success: false,
            message: "Could not create meal feedback"
        });
    }
}

async function updateMealFeedback(req, res) {
    try {
        const { feedbackId } = req.params;
        const { comment } = req.body;

        const isValidUUID = (value) =>
            typeof value === "string" &&
            /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);

        if (!isValidUUID(feedbackId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid feedback ID"
            });
        }

        if (typeof comment !== "string" || !comment.trim()) {
            return res.status(400).json({
                success: false,
                message: "Feedback comment is required"
            });
        }

        const [updatedFeedback] = await db
            .update(coachFeedbackTable)
            .set({
                comment: comment.trim(),
                updatedAt: new Date()
            })
            .where(
                and(
                    eq(coachFeedbackTable.id, feedbackId),
                    eq(coachFeedbackTable.coachId, req.user.id)
                )
            )
            .returning();

        if (!updatedFeedback) {
            return res.status(404).json({
                success: false,
                message: "Feedback not found or you cannot edit it"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Feedback updated successfully",
            feedback: updatedFeedback
        });

    } catch (error) {
        console.error("Update feedback error:", error);

        return res.status(500).json({
            success: false,
            message: "Could not update feedback"
        });
    }
}

async function deleteMealFeedback(req, res) {
    try {
        const { feedbackId } = req.params;

        const isValidUUID = (value) =>
            typeof value === "string" &&
            /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);

        if (!isValidUUID(feedbackId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid feedback ID"
            });
        }

        const [deletedFeedback] = await db
            .delete(coachFeedbackTable)
            .where(
                and(
                    eq(coachFeedbackTable.id, feedbackId),
                    eq(coachFeedbackTable.coachId, req.user.id)
                )
            )
            .returning();

        if (!deletedFeedback) {
            return res.status(404).json({
                success: false,
                message: "Feedback not found or you cannot delete it"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Feedback deleted successfully"
        });

    } catch (error) {
        console.error("Delete feedback error:", error);

        return res.status(500).json({
            success: false,
            message: "Could not delete feedback"
        });
    }
}

// ======================================
// EXPORT CONTROLLERS
// ======================================
module.exports = {
    getAllStudents,
    getStudentWorkouts,
    getStudentMeals,
    createMealFeedback,
    updateMealFeedback,
    deleteMealFeedback
};