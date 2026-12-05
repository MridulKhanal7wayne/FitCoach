
const { db } = require("../config/database");
const { foodsTable } = require("../db/schema");
const { asc } = require("drizzle-orm");

async function getAllFoods(req, res) {
  try {
    const foods = await db
      .select()
      .from(foodsTable)
      .orderBy(asc(foodsTable.name));

    return res.status(200).json({
      success: true,
      count: foods.length,
      foods,
    });
  } catch (error) {
    console.error("Get foods error:", error);

    return res.status(500).json({
      success: false,
      message: "Could not fetch foods",
    });
  }
}

module.exports = {
  getAllFoods,
};
