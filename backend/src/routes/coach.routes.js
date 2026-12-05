
const express = require("express");

const router = express.Router();

// Import coach controllers only once
const {
    getAllStudents,
    getStudentWorkouts,
    getStudentMeals,
    createMealFeedback,
    updateMealFeedback,
    deleteMealFeedback
} = require("../controllers/coach.controller");

const {
    getCoachDailySummary,
    getCoachWeeklySummary
} = require("../controllers/summary.controller");
const {
    createSummaryFeedback
} = require("../controllers/summaryFeedback.controller");
const {
    updateSummaryFeedback,
    deleteSummaryFeedback
} = require("../controllers/summaryFeedback.controller");
// Import middleware
const { authenticateUser } = require("../middleware/auth.middleware");
const { authorizeRole } = require("../middleware/role.middleware");

// ======================================
// GET ALL STUDENTS
// ======================================

router.get(
    "/students",
    authenticateUser,
    authorizeRole("coach"),
    getAllStudents
);

// ======================================
// GET STUDENT WORKOUTS
// ======================================

router.get(
    "/students/:studentId/workouts",
    authenticateUser,
    authorizeRole("coach"),
    getStudentWorkouts
);


// ======================================
// GET STUDENT MEALS
// ======================================

router.get(
    "/students/:studentId/meals",
    authenticateUser,
    authorizeRole("coach"),
    getStudentMeals
);


// ======================================
// CREATE MEAL FEEDBACK
// ======================================

router.post(
    "/students/:studentId/meals/:mealId/feedback",
    authenticateUser,
    authorizeRole("coach"),
    createMealFeedback
);


router.patch(
    "/feedback/:feedbackId",
    authenticateUser,
    authorizeRole("coach"),
    updateMealFeedback
);

router.delete(
    "/feedback/:feedbackId",
    authenticateUser,
    authorizeRole("coach"),
    deleteMealFeedback
);

// ======================================
// GET STUDENT DAILY SUMMARY
// ======================================

router.get(
    "/students/:studentId/summary/daily",
    authenticateUser,
    authorizeRole("coach"),
    getCoachDailySummary
);

// ======================================
// GET STUDENT WEEKLY SUMMARY
// ======================================

router.get(
    "/students/:studentId/summary/weekly",
    authenticateUser,
    authorizeRole("coach"),
    getCoachWeeklySummary
);
// ======================================
// CREATE DAILY / WEEKLY SUMMARY FEEDBACK
// ======================================

router.post(
    "/students/:studentId/summary-feedback",
    authenticateUser,
    authorizeRole("coach"),
    createSummaryFeedback
);

// ======================================
// UPDATE SUMMARY FEEDBACK
// ======================================

router.patch(
    "/summary-feedback/:feedbackId",
    authenticateUser,
    authorizeRole("coach"),
    updateSummaryFeedback
);

// ======================================
// DELETE SUMMARY FEEDBACK
// ======================================

router.delete(
    "/summary-feedback/:feedbackId",
    authenticateUser,
    authorizeRole("coach"),
    deleteSummaryFeedback
);

module.exports = router;
