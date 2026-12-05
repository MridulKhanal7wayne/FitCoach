
const { db } = require("../config/database");

const {
    usersTable,
    coachFeedbackTable
} = require("../db/schema");

const { eq, and, desc } = require("drizzle-orm");

// ======================================
// DATE VALIDATION
// ======================================

function isValidDate(date) {
    if (
        typeof date !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(date)
    ) {
        return false;
    }

    const [year, month, day] = date.split("-").map(Number);
    const parsed = new Date(Date.UTC(year, month - 1, day));

    return (
        parsed.getUTCFullYear() === year &&
        parsed.getUTCMonth() === month - 1 &&
        parsed.getUTCDate() === day
    );
}

// Check whether a date is Monday.
function isMonday(date) {
    const [year, month, day] = date.split("-").map(Number);
    const parsed = new Date(Date.UTC(year, month - 1, day));

    return parsed.getUTCDay() === 1;
}

// ======================================
// COACH CREATES DAILY / WEEKLY FEEDBACK
// ======================================

async function createSummaryFeedback(req, res) {
    try {
        const { studentId } = req.params;
        const { targetType, date, weekStart, comment } = req.body;

        // Validate student ID
        const uuidRegex =
            /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

        if (!uuidRegex.test(studentId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid student ID"
            });
        }

        // Validate comment
        if (
            typeof comment !== "string" ||
            !comment.trim() ||
            comment.trim().length > 2000
        ) {
            return res.status(400).json({
                success: false,
                message: "Comment is required and must be under 2000 characters"
            });
        }

        // Validate target type
        if (!["daily", "weekly"].includes(targetType)) {
            return res.status(400).json({
                success: false,
                message: "targetType must be daily or weekly"
            });
        }

        // Validate selected date
        if (targetType === "daily") {
            if (!isValidDate(date)) {
                return res.status(400).json({
                    success: false,
                    message: "Provide a valid date in YYYY-MM-DD format"
                });
            }
        }

        // Validate weekly start date
        if (targetType === "weekly") {
            if (!isValidDate(weekStart) || !isMonday(weekStart)) {
                return res.status(400).json({
                    success: false,
                    message: "weekStart must be a valid Monday in YYYY-MM-DD format"
                });
            }
        }

        // Verify student exists
        const [student] = await db
            .select({
                id: usersTable.id,
                name: usersTable.name,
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

        // Insert feedback
        const [feedback] = await db
            .insert(coachFeedbackTable)
            .values({
                coachId: req.user.id,
                studentId,
                workoutId: null,
                mealId: null,
                summaryDate: targetType === "daily" ? date : null,
                weekStart: targetType === "weekly" ? weekStart : null,
                comment: comment.trim()
            })
            .returning();

        return res.status(201).json({
            success: true,
            message: `${targetType} summary feedback added successfully`,
            student: {
                id: student.id,
                name: student.name
            },
            feedback
        });

    } catch (error) {
        console.error("Create summary feedback error:", error);

        return res.status(500).json({
            success: false,
            message: "Could not create summary feedback"
        });
    }
}

async function getMySummaryFeedback(req, res) {
    try {
        const { targetType, date, weekStart } = req.query;

        if (!["daily", "weekly"].includes(targetType)) {
            return res.status(400).json({
                success: false,
                message: "targetType must be daily or weekly"
            });
        }

        let condition;

        if (targetType === "daily") {
            if (!isValidDate(date)) {
                return res.status(400).json({
                    success: false,
                    message: "Provide a valid date in YYYY-MM-DD format"
                });
            }

            condition = and(
                eq(coachFeedbackTable.studentId, req.user.id),
                eq(coachFeedbackTable.summaryDate, date)
            );
        }

        if (targetType === "weekly") {
            if (!isValidDate(weekStart) || !isMonday(weekStart)) {
                return res.status(400).json({
                    success: false,
                    message: "weekStart must be a valid Monday in YYYY-MM-DD format"
                });
            }

            condition = and(
                eq(coachFeedbackTable.studentId, req.user.id),
                eq(coachFeedbackTable.weekStart, weekStart)
            );
        }

        const feedback = await db
            .select({
                id: coachFeedbackTable.id,
                coachId: coachFeedbackTable.coachId,
                comment: coachFeedbackTable.comment,
                summaryDate: coachFeedbackTable.summaryDate,
                weekStart: coachFeedbackTable.weekStart,
                createdAt: coachFeedbackTable.createdAt,
                updatedAt: coachFeedbackTable.updatedAt
            })
            .from(coachFeedbackTable)
            .where(condition)
            .orderBy(desc(coachFeedbackTable.createdAt));

        return res.status(200).json({
            success: true,
            targetType,
            count: feedback.length,
            feedback
        });

    } catch (error) {
        console.error("Get summary feedback error:", error);

        return res.status(500).json({
            success: false,
            message: "Could not retrieve summary feedback"
        });
    }
}

async function updateSummaryFeedback(req, res) {
    try {
        const { feedbackId } = req.params;
        const { comment } = req.body;

        const uuidRegex =
            /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

        if (!uuidRegex.test(feedbackId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid feedback ID"
            });
        }

        if (
            typeof comment !== "string" ||
            !comment.trim() ||
            comment.trim().length > 2000
        ) {
            return res.status(400).json({
                success: false,
                message: "Comment is required and must be under 2000 characters"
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
                    eq(coachFeedbackTable.coachId, req.user.id),
                    eq(coachFeedbackTable.workoutId, null),
                    eq(coachFeedbackTable.mealId, null)
                )
            )
            .returning();

        if (!updatedFeedback) {
            return res.status(404).json({
                success: false,
                message: "Summary feedback not found or you cannot edit it"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Summary feedback updated successfully",
            feedback: updatedFeedback
        });

    } catch (error) {
        console.error("Update summary feedback error:", error);

        return res.status(500).json({
            success: false,
            message: "Could not update summary feedback"
        });
    }
}

async function deleteSummaryFeedback(req, res) {
    try {
        const { feedbackId } = req.params;

        const uuidRegex =
            /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

        if (!uuidRegex.test(feedbackId)) {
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
                    eq(coachFeedbackTable.coachId, req.user.id),
                    eq(coachFeedbackTable.workoutId, null),
                    eq(coachFeedbackTable.mealId, null)
                )
            )
            .returning();

        if (!deletedFeedback) {
            return res.status(404).json({
                success: false,
                message: "Summary feedback not found or you cannot delete it"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Summary feedback deleted successfully"
        });

    } catch (error) {
        console.error("Delete summary feedback error:", error);

        return res.status(500).json({
            success: false,
            message: "Could not delete summary feedback"
        });
    }
}

module.exports = {
    createSummaryFeedback,
    getMySummaryFeedback,
    updateSummaryFeedback,
    deleteSummaryFeedback
};