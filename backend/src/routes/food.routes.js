
const express = require("express");
const router = express.Router();

const { getAllFoods } = require("../controllers/food.controller");
const { authenticateUser } = require("../middleware/auth.middleware");
const { authorizeRole } = require("../middleware/role.middleware");

router.get(
  "/",
  authenticateUser,
  authorizeRole("student"),
  getAllFoods
);

module.exports = router;
