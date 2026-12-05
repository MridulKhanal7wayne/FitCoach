
const { db } = require("../config/database");

const {
    mealsTable,
    mealItemsTable,
    foodsTable,
    coachFeedbackTable
} = require("../db/schema");
const { eq, inArray, desc, and } = require("drizzle-orm");


// ALLOWED VALUES

const allowedMealTypes = [
    "breakfast",
    "lunch",
    "dinner",
    "snack",
    "other"
];

const allowedCalorieModes = [
    "manual",
    "database",
    "mixed"
];


// HELPER FUNCTIONS

const isValidUUID = (value) =>
    typeof value === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);

const roundToTwo = (value) =>
    Math.round((value + Number.EPSILON) * 100) / 100;


// CALCULATE NUTRITION TOTALS

function calculateNutrition(meal, items) {
    const databaseCalories = items.reduce(
        (total, item) => total + Number(item.calories),
        0
    );

    const protein = items.reduce(
        (total, item) => total + Number(item.protein),
        0
    );

    const carbs = items.reduce(
        (total, item) => total + Number(item.carbs),
        0
    );

    const fat = items.reduce(
        (total, item) => total + Number(item.fat),
        0
    );

    const manualCalories = Number(meal.manualCalories || 0);

    return {
        manualCalories,
        databaseCalories: roundToTwo(databaseCalories),
        totalCalories: roundToTwo(
            manualCalories + databaseCalories
        ),
        protein: roundToTwo(protein),
        carbs: roundToTwo(carbs),
        fat: roundToTwo(fat)
    };
}


// CREATE MEAL

async function createMeal(req, res) {
    try {
        const {
            mealType,
            mealTime,
            calorieMode,
            manualCalories,
            comments,
            items = []
        } = req.body;

        // Validate meal type
        if (!allowedMealTypes.includes(mealType)) {
            return res.status(400).json({
                success: false,
                message: "Invalid meal type"
            });
        }

        // Validate meal time
        const parsedMealTime = new Date(mealTime);

        if (
            !mealTime ||
            Number.isNaN(parsedMealTime.getTime())
        ) {
            return res.status(400).json({
                success: false,
                message: "A valid meal time is required"
            });
        }

        // Validate calorie mode
        if (!allowedCalorieModes.includes(calorieMode)) {
            return res.status(400).json({
                success: false,
                message: "Invalid calorie mode"
            });
        }

        // Validate items
        if (!Array.isArray(items)) {
            return res.status(400).json({
                success: false,
                message: "Items must be an array"
            });
        }

        // Validate manual calories
        if (
            (calorieMode === "manual" || calorieMode === "mixed") &&
            (!Number.isInteger(manualCalories) || manualCalories < 0)
        ) {
            return res.status(400).json({
                success: false,
                message: "Valid manual calories are required"
            });
        }

        if (
            calorieMode === "database" &&
            manualCalories != null
        ) {
            return res.status(400).json({
                success: false,
                message: "Manual calories must not be provided in database mode"
            });
        }

        // Manual mode cannot contain database food items
        if (calorieMode === "manual" && items.length > 0) {
            return res.status(400).json({
                success: false,
                message: "Manual mode does not accept database food items"
            });
        }

        // Database and mixed modes require food items
        if (
            (calorieMode === "database" || calorieMode === "mixed") &&
            items.length === 0
        ) {
            return res.status(400).json({
                success: false,
                message: "Add at least one food item"
            });
        }

        // Validate food item fields
        for (const item of items) {
            if (
                !item ||
                !isValidUUID(item.foodId) ||
                typeof item.quantityGrams !== "number" ||
                !Number.isFinite(item.quantityGrams) ||
                item.quantityGrams <= 0
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Each item needs a valid foodId and positive quantityGrams"
                });
            }
        }

        // Prevent duplicate food IDs
        const foodIds = items.map((item) => item.foodId);

        if (new Set(foodIds).size !== foodIds.length) {
            return res.status(400).json({
                success: false,
                message: "Duplicate food items are not allowed. Combine their quantities."
            });
        }

        // Create meal using a transaction
        const result = await db.transaction(async (tx) => {

            let foodRecords = [];

            // Fetch food database records
            if (items.length > 0) {
                foodRecords = await tx
                    .select()
                    .from(foodsTable)
                    .where(inArray(foodsTable.id, foodIds));

                if (foodRecords.length !== foodIds.length) {
                    const foundIds = new Set(
                        foodRecords.map((food) => food.id)
                    );

                    const missingFoodIds = foodIds.filter(
                        (id) => !foundIds.has(id)
                    );

                    const error = new Error(
                        "One or more foods were not found"
                    );

                    error.statusCode = 400;
                    error.missingFoodIds = missingFoodIds;

                    throw error;
                }
            }

            const foodMap = new Map(
                foodRecords.map((food) => [food.id, food])
            );

            // Calculate nutrition for each food item
            const calculatedItems = items.map((item) => {
                const food = foodMap.get(item.foodId);

                const quantity = item.quantityGrams / 100;

                return {
                    foodId: food.id,
                    foodName: food.name,

                    quantityGrams: item.quantityGrams.toFixed(2),

                    calories: roundToTwo(
                        Number(food.caloriesPer100g) * quantity
                    ).toFixed(2),

                    protein: roundToTwo(
                        Number(food.proteinPer100g) * quantity
                    ).toFixed(2),

                    carbs: roundToTwo(
                        Number(food.carbsPer100g) * quantity
                    ).toFixed(2),

                    fat: roundToTwo(
                        Number(food.fatPer100g) * quantity
                    ).toFixed(2)
                };
            });

            // Insert meal
            const [meal] = await tx
                .insert(mealsTable)
                .values({
                    studentId: req.user.id,
                    mealType,
                    mealTime: parsedMealTime,
                    calorieMode,

                    manualCalories:
                        calorieMode === "database"
                            ? null
                            : manualCalories,

                    comments: comments || null
                })
                .returning();

            // Insert meal items
            let savedItems = [];

            if (calculatedItems.length > 0) {
                savedItems = await tx
                    .insert(mealItemsTable)
                    .values(
                        calculatedItems.map((item) => ({
                            ...item,
                            mealId: meal.id
                        }))
                    )
                    .returning();
            }

            return {
                meal,
                items: savedItems,
                nutrition: calculateNutrition(meal, savedItems)
            };
        });

        return res.status(201).json({
            success: true,
            message: "Meal created successfully",
            ...result
        });

    } catch (error) {

        if (error.statusCode) {
            return res.status(error.statusCode).json({
                success: false,
                message: error.message,
                missingFoodIds: error.missingFoodIds
            });
        }

        console.error("Create meal error:", error);

        return res.status(500).json({
            success: false,
            message: "Could not create meal"
        });
    }
}


// GET ALL MY MEALS

async function getMyMeals(req, res) {
    try {
        const meals = await db
            .select()
            .from(mealsTable)
            .where(eq(mealsTable.studentId, req.user.id))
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

            return {
                ...meal,
                items: mealItems,
                nutrition: calculateNutrition(meal, mealItems)
            };
        });

        return res.status(200).json({
            success: true,
            count: mealsWithNutrition.length,
            meals: mealsWithNutrition
        });

    } catch (error) {
        console.error("Get meals error:", error);

        return res.status(500).json({
            success: false,
            message: "Could not fetch meals"
        });
    }
}


// GET SINGLE MEAL BY ID

async function getMealById(req, res) {
    try {
        const { id } = req.params;

        if (!isValidUUID(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid meal ID"
            });
        }

        const [meal] = await db
            .select()
            .from(mealsTable)
            .where(
                and(
                    eq(mealsTable.id, id),
                    eq(mealsTable.studentId, req.user.id)
                )
            )
            .limit(1);

        if (!meal) {
            return res.status(404).json({
                success: false,
                message: "Meal not found"
            });
        }

        const items = await db
            .select()
            .from(mealItemsTable)
            .where(eq(mealItemsTable.mealId, id));

        return res.status(200).json({
            success: true,
            meal: {
                ...meal,
                items,
                nutrition: calculateNutrition(meal, items)
            }
        });

    } catch (error) {
        console.error("Get meal by ID error:", error);

        return res.status(500).json({
            success: false,
            message: "Could not fetch meal"
        });
    }
}


// DELETE MEAL

async function deleteMeal(req, res) {
    try {
        const { id } = req.params;

        if (!isValidUUID(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid meal ID"
            });
        }

        // Delete only if the meal belongs to the logged-in student
        const deletedMeals = await db
            .delete(mealsTable)
            .where(
                and(
                    eq(mealsTable.id, id),
                    eq(mealsTable.studentId, req.user.id)
                )
            )
            .returning({
                id: mealsTable.id
            });

        if (deletedMeals.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Meal not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Meal deleted successfully"
        });

    } catch (error) {
        console.error("Delete meal error:", error);

        return res.status(500).json({
            success: false,
            message: "Could not delete meal"
        });
    }
}


async function updateMeal(req, res) {
    try {
        const { id } = req.params;

        if (!isValidUUID(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid meal ID"
            });
        }

        const {
            mealType,
            mealTime,
            calorieMode,
            manualCalories,
            comments,
            items
        } = req.body;

        if (Object.keys(req.body).length === 0) {
            return res.status(400).json({
                success: false,
                message: "Provide at least one field to update"
            });
        }

        // Update everything in one transaction.
        const result = await db.transaction(async (tx) => {

            // Find the meal and verify ownership.
            const [existingMeal] = await tx
                .select()
                .from(mealsTable)
                .where(
                    and(
                        eq(mealsTable.id, id),
                        eq(mealsTable.studentId, req.user.id)
                    )
                )
                .limit(1);

            if (!existingMeal) {
                const error = new Error("Meal not found");
                error.statusCode = 404;
                throw error;
            }

            // Validate meal type if supplied.
            if (
                mealType !== undefined &&
                !allowedMealTypes.includes(mealType)
            ) {
                const error = new Error("Invalid meal type");
                error.statusCode = 400;
                throw error;
            }

            // Validate meal time if supplied.
            let parsedMealTime = existingMeal.mealTime;

            if (mealTime !== undefined) {
                parsedMealTime = new Date(mealTime);

                if (
                    !mealTime ||
                    Number.isNaN(parsedMealTime.getTime())
                ) {
                    const error = new Error("A valid meal time is required");
                    error.statusCode = 400;
                    throw error;
                }
            }

            // Determine final calorie mode.
            const finalCalorieMode =
                calorieMode !== undefined
                    ? calorieMode
                    : existingMeal.calorieMode;

            if (!allowedCalorieModes.includes(finalCalorieMode)) {
                const error = new Error("Invalid calorie mode");
                error.statusCode = 400;
                throw error;
            }

            // Validate comments.
            if (
                comments !== undefined &&
                comments !== null &&
                typeof comments !== "string"
            ) {
                const error = new Error("Comments must be text or null");
                error.statusCode = 400;
                throw error;
            }

            // Determine final manual calories.
            let finalManualCalories =
                manualCalories !== undefined
                    ? manualCalories
                    : existingMeal.manualCalories;

            if (finalCalorieMode === "database") {
                if (
                    manualCalories !== undefined &&
                    manualCalories !== null
                ) {
                    const error = new Error(
                        "Manual calories must not be provided in database mode"
                    );
                    error.statusCode = 400;
                    throw error;
                }

                finalManualCalories = null;
            } else {
                if (
                    !Number.isInteger(finalManualCalories) ||
                    finalManualCalories < 0
                ) {
                    const error = new Error(
                        "Valid manual calories are required"
                    );
                    error.statusCode = 400;
                    throw error;
                }
            }

            // Get existing food items.
            const existingItems = await tx
                .select()
                .from(mealItemsTable)
                .where(eq(mealItemsTable.mealId, id));

            // If items are supplied, replace the existing items.
            const itemsProvided = Object.prototype.hasOwnProperty.call(
                req.body,
                "items"
            );

            if (itemsProvided && !Array.isArray(items)) {
                const error = new Error("Items must be an array");
                error.statusCode = 400;
                throw error;
            }

            // Manual mode does not use database food items.
            if (
                finalCalorieMode === "manual" &&
                itemsProvided &&
                items.length > 0
            ) {
                const error = new Error(
                    "Manual mode does not accept database food items"
                );
                error.statusCode = 400;
                throw error;
            }

            let finalItems = existingItems;

            if (finalCalorieMode === "manual") {
                finalItems = [];
            } else if (itemsProvided) {
                finalItems = items;
            }

            // Database and mixed modes need at least one food item.
            if (
                (finalCalorieMode === "database" ||
                    finalCalorieMode === "mixed") &&
                finalItems.length === 0
            ) {
                const error = new Error("Add at least one food item");
                error.statusCode = 400;
                throw error;
            }

            // Validate supplied food items.
            if (itemsProvided) {
                for (const item of items) {
                    if (
                        !item ||
                        !isValidUUID(item.foodId) ||
                        typeof item.quantityGrams !== "number" ||
                        !Number.isFinite(item.quantityGrams) ||
                        item.quantityGrams <= 0
                    ) {
                        const error = new Error(
                            "Each item needs a valid foodId and positive quantityGrams"
                        );
                        error.statusCode = 400;
                        throw error;
                    }
                }

                const foodIds = items.map((item) => item.foodId);

                if (new Set(foodIds).size !== foodIds.length) {
                    const error = new Error(
                        "Duplicate food items are not allowed"
                    );
                    error.statusCode = 400;
                    throw error;
                }

                // Fetch foods from the database.
                const foodRecords = items.length > 0
                    ? await tx
                        .select()
                        .from(foodsTable)
                        .where(inArray(foodsTable.id, foodIds))
                    : [];

                if (foodRecords.length !== foodIds.length) {
                    const foundIds = new Set(
                        foodRecords.map((food) => food.id)
                    );

                    const missingFoodIds = foodIds.filter(
                        (foodId) => !foundIds.has(foodId)
                    );

                    const error = new Error(
                        "One or more foods were not found"
                    );

                    error.statusCode = 400;
                    error.missingFoodIds = missingFoodIds;
                    throw error;
                }

                const foodMap = new Map(
                    foodRecords.map((food) => [food.id, food])
                );

                // Calculate nutrition for the new food items.
                finalItems = items.map((item) => {
                    const food = foodMap.get(item.foodId);
                    const quantity = item.quantityGrams / 100;

                    return {
                        mealId: id,
                        foodId: food.id,
                        foodName: food.name,
                        quantityGrams: item.quantityGrams.toFixed(2),

                        calories: roundToTwo(
                            Number(food.caloriesPer100g) * quantity
                        ).toFixed(2),

                        protein: roundToTwo(
                            Number(food.proteinPer100g) * quantity
                        ).toFixed(2),

                        carbs: roundToTwo(
                            Number(food.carbsPer100g) * quantity
                        ).toFixed(2),

                        fat: roundToTwo(
                            Number(food.fatPer100g) * quantity
                        ).toFixed(2)
                    };
                });
            }

            // Update meal details.
            const [updatedMeal] = await tx
                .update(mealsTable)
                .set({
                    mealType:
                        mealType !== undefined
                            ? mealType
                            : existingMeal.mealType,

                    mealTime: parsedMealTime,

                    calorieMode: finalCalorieMode,

                    manualCalories: finalManualCalories,

                    comments:
                        comments !== undefined
                            ? comments
                            : existingMeal.comments
                })
                .where(
                    and(
                        eq(mealsTable.id, id),
                        eq(mealsTable.studentId, req.user.id)
                    )
                )
                .returning();

            // Replace food items when supplied or when switching to manual mode.
            if (itemsProvided || finalCalorieMode === "manual") {
                await tx
                    .delete(mealItemsTable)
                    .where(eq(mealItemsTable.mealId, id));

                if (finalCalorieMode !== "manual" && finalItems.length > 0) {
                    await tx
                        .insert(mealItemsTable)
                        .values(finalItems);
                }
            }

            // Fetch final saved food items.
            const savedItems = await tx
                .select()
                .from(mealItemsTable)
                .where(eq(mealItemsTable.mealId, id));

            return {
                meal: updatedMeal,
                items: savedItems,
                nutrition: calculateNutrition(updatedMeal, savedItems)
            };
        });

        return res.status(200).json({
            success: true,
            message: "Meal updated successfully",
            ...result
        });

    } catch (error) {
        if (error.statusCode) {
            return res.status(error.statusCode).json({
                success: false,
                message: error.message,
                missingFoodIds: error.missingFoodIds
            });
        }

        console.error("Update meal error:", error);

        return res.status(500).json({
            success: false,
            message: "Could not update meal"
        });
    }
}

async function getMealFeedback(req, res) {
    try {
        const { mealId } = req.params;

        const isValidUUID = (value) =>
            typeof value === "string" &&
            /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);

        if (!isValidUUID(mealId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid meal ID"
            });
        }

        // Verify that this meal belongs to the logged-in student.
        const [meal] = await db
            .select({
                id: mealsTable.id
            })
            .from(mealsTable)
            .where(
                and(
                    eq(mealsTable.id, mealId),
                    eq(mealsTable.studentId, req.user.id)
                )
            )
            .limit(1);

        if (!meal) {
            return res.status(404).json({
                success: false,
                message: "Meal not found"
            });
        }

        // Get feedback for this meal.
        const feedback = await db
            .select({
                id: coachFeedbackTable.id,
                coachId: coachFeedbackTable.coachId,
                comment: coachFeedbackTable.comment,
                createdAt: coachFeedbackTable.createdAt,
                updatedAt: coachFeedbackTable.updatedAt
            })
            .from(coachFeedbackTable)
            .where(
                and(
                    eq(coachFeedbackTable.mealId, mealId),
                    eq(coachFeedbackTable.studentId, req.user.id)
                )
            )
            .orderBy(desc(coachFeedbackTable.createdAt));

        return res.status(200).json({
            success: true,
            count: feedback.length,
            feedback
        });

    } catch (error) {
        console.error("Get meal feedback error:", error);

        return res.status(500).json({
            success: false,
            message: "Could not retrieve meal feedback"
        });
    }
}

async function getMealFeedback(req, res) {
    try {
        const { mealId } = req.params;

        const isValidUUID = (value) =>
            typeof value === "string" &&
            /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);

        if (!isValidUUID(mealId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid meal ID"
            });
        }

        // Verify that this meal belongs to the logged-in student.
        const [meal] = await db
            .select({
                id: mealsTable.id
            })
            .from(mealsTable)
            .where(
                and(
                    eq(mealsTable.id, mealId),
                    eq(mealsTable.studentId, req.user.id)
                )
            )
            .limit(1);

        if (!meal) {
            return res.status(404).json({
                success: false,
                message: "Meal not found"
            });
        }

        // Get feedback for this meal.
        const feedback = await db
            .select({
                id: coachFeedbackTable.id,
                coachId: coachFeedbackTable.coachId,
                comment: coachFeedbackTable.comment,
                createdAt: coachFeedbackTable.createdAt,
                updatedAt: coachFeedbackTable.updatedAt
            })
            .from(coachFeedbackTable)
            .where(
                and(
                    eq(coachFeedbackTable.mealId, mealId),
                    eq(coachFeedbackTable.studentId, req.user.id)
                )
            )
            .orderBy(desc(coachFeedbackTable.createdAt));

        return res.status(200).json({
            success: true,
            count: feedback.length,
            feedback
        });

    } catch (error) {
        console.error("Get meal feedback error:", error);

        return res.status(500).json({
            success: false,
            message: "Could not retrieve meal feedback"
        });
    }
}

// EXPORT CONTROLLER FUNCTIONS
module.exports = {
    createMeal,
    getMyMeals,
    getMealById,
    deleteMeal,
    updateMeal,
    getMealFeedback
};