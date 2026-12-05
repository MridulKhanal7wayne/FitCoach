
const express = require("express");

const router = express.Router();

const {
    getDailySummary,
    getWeeklySummary
} = require("../controllers/summary.controller");

const {
    authenticateUser
} = require("../middleware/auth.middleware");

const {
    authorizeRole
} = require("../middleware/role.middleware");

const {
    getMySummaryFeedback
} = require("../controllers/summaryFeedback.controller");
// ======================================
// GET STUDENT DAILY SUMMARY
// ======================================

router.get(
    "/daily",
    authenticateUser,
    authorizeRole("student"),
    getDailySummary
);

// ======================================
// GET STUDENT WEEKLY SUMMARY
// ======================================
router.get(
    "/weekly",
    authenticateUser,
    authorizeRole("student"),
    getWeeklySummary
);

// ======================================
// GET STUDENT DAILY / WEEKLY FEEDBACK
// ======================================

router.get(
    "/feedback",
    authenticateUser,
    authorizeRole("student"),
    getMySummaryFeedback
);
module.exports = router;
