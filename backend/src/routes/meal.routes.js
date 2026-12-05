
const express = require("express");
const router = express.Router();

const {
    createMeal,
    getMyMeals,
    getMealById,
    deleteMeal,
    updateMeal,
    getMealFeedback
} = require("../controllers/meal.controller");
const { authenticateUser } = require("../middleware/auth.middleware");
const { authorizeRole } = require("../middleware/role.middleware");

router.post("/", authenticateUser, authorizeRole("student"), createMeal);

router.get("/", authenticateUser, authorizeRole("student"), getMyMeals);

router.get("/:id", authenticateUser, authorizeRole("student"), getMealById);

router.patch("/:id", authenticateUser, authorizeRole("student"), updateMeal);

router.delete("/:id", authenticateUser, authorizeRole("student"), deleteMeal);
router.get(
    "/:mealId/feedback",
    authenticateUser,
    authorizeRole("student"),
    getMealFeedback
);



module.exports = router;
