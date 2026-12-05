
const { db } = require("../config/database");

const {
    usersTable,
    workoutsTable,
    mealsTable,
    mealItemsTable
} = require("../db/schema");

const {
    and,
    gte,
    lt,
    eq,
    inArray,
    asc
} = require("drizzle-orm");

// Round numbers to 2 decimal places
function round(value) {
    return Number(Number(value || 0).toFixed(2));
}

// Get today's date in Indian Standard Time
function getTodayIST() {
    return new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Kolkata",
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
    }).format(new Date());
}

// Validate YYYY-MM-DD and calculate IST day boundaries
function getDateRange(date) {
    if (
        typeof date !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(date)
    ) {
        return null;
    }

    const [year, month, day] = date.split("-").map(Number);

    const checkDate = new Date(Date.UTC(year, month - 1, day));

    if (
        checkDate.getUTCFullYear() !== year ||
        checkDate.getUTCMonth() !== month - 1 ||
        checkDate.getUTCDate() !== day
    ) {
        return null;
    }

    const nextDay = new Date(
        Date.UTC(year, month - 1, day + 1)
    ).toISOString().slice(0, 10);

    return {
        start: new Date(`${date}T00:00:00+05:30`),
        end: new Date(`${nextDay}T00:00:00+05:30`)
    };
}

// ======================================
// GET STUDENT DAILY SUMMARY
// ======================================

async function getDailySummary(req, res) {
    try {
        const date = req.query.date || getTodayIST();

        const dateRange = getDateRange(date);

        if (!dateRange) {
            return res.status(400).json({
                success: false,
                message: "Invalid date. Use YYYY-MM-DD format."
            });
        }

        // Fetch workouts for the selected day
        const workouts = await db
            .select()
            .from(workoutsTable)
            .where(
                and(
                    eq(workoutsTable.studentId, req.user.id),
                    gte(workoutsTable.workoutDate, dateRange.start),
                    lt(workoutsTable.workoutDate, dateRange.end)
                )
            )
            .orderBy(asc(workoutsTable.workoutDate));

        // Fetch meals for the selected day
        const meals = await db
            .select()
            .from(mealsTable)
            .where(
                and(
                    eq(mealsTable.studentId, req.user.id),
                    gte(mealsTable.mealTime, dateRange.start),
                    lt(mealsTable.mealTime, dateRange.end)
                )
            )
            .orderBy(asc(mealsTable.mealTime));

        // Fetch food items belonging to these meals
        const mealIds = meals.map(meal => meal.id);

        let mealItems = [];

        if (mealIds.length > 0) {
            mealItems = await db
                .select()
                .from(mealItemsTable)
                .where(inArray(mealItemsTable.mealId, mealIds));
        }

        // ======================================
        // WORKOUT CALCULATIONS
        // ======================================

        const workoutSummary = {
            totalWorkouts: workouts.length,
            totalDurationMinutes: 0,
            totalDistanceKm: 0,
            runningDistanceKm: 0,
            cyclingDistanceKm: 0,
            categoryBreakdown: {
                run: 0,
                cycling: 0,
                gym: 0,
                cardio: 0
            }
        };

        workouts.forEach(workout => {
            const duration = Number(workout.durationMinutes || 0);
            const distance = Number(workout.distanceKm || 0);

            workoutSummary.totalDurationMinutes += duration;
            workoutSummary.totalDistanceKm += distance;

            if (workoutSummary.categoryBreakdown[workout.category] !== undefined) {
                workoutSummary.categoryBreakdown[workout.category]++;
            }

            if (workout.category === "run") {
                workoutSummary.runningDistanceKm += distance;
            }

            if (workout.category === "cycling") {
                workoutSummary.cyclingDistanceKm += distance;
            }
        });

        // ======================================
        // NUTRITION CALCULATIONS
        // ======================================

        const itemsByMeal = {};

        mealItems.forEach(item => {
            if (!itemsByMeal[item.mealId]) {
                itemsByMeal[item.mealId] = [];
            }

            itemsByMeal[item.mealId].push(item);
        });

        const nutritionSummary = {
            totalCalories: 0,
            totalProtein: 0,
            totalCarbs: 0,
            totalFat: 0
        };

        const mealDetails = meals.map(meal => {
            const items = itemsByMeal[meal.id] || [];

            const itemNutrition = items.reduce(
                (totals, item) => {
                    totals.calories += Number(item.calories || 0);
                    totals.protein += Number(item.protein || 0);
                    totals.carbs += Number(item.carbs || 0);
                    totals.fat += Number(item.fat || 0);

                    return totals;
                },
                {
                    calories: 0,
                    protein: 0,
                    carbs: 0,
                    fat: 0
                }
            );

            // Manual calories are added to database food calories
            // for mixed mode. Manual mode has no food items.
            const manualCalories = Number(meal.manualCalories || 0);

            const mealNutrition = {
                calories: itemNutrition.calories + manualCalories,
                protein: itemNutrition.protein,
                carbs: itemNutrition.carbs,
                fat: itemNutrition.fat
            };

            nutritionSummary.totalCalories += mealNutrition.calories;
            nutritionSummary.totalProtein += mealNutrition.protein;
            nutritionSummary.totalCarbs += mealNutrition.carbs;
            nutritionSummary.totalFat += mealNutrition.fat;

            return {
                id: meal.id,
                mealType: meal.mealType,
                mealTime: meal.mealTime,
                calorieMode: meal.calorieMode,
                comments: meal.comments,
                items,
                nutrition: {
                    calories: round(mealNutrition.calories),
                    protein: round(mealNutrition.protein),
                    carbs: round(mealNutrition.carbs),
                    fat: round(mealNutrition.fat)
                }
            };
        });

        // ======================================
        // FINAL RESPONSE
        // ======================================

        return res.status(200).json({
            success: true,
            date,
            student: {
                id: req.user.id,
                name: req.user.name
            },
            workouts: {
                ...workoutSummary,
                totalDurationMinutes: round(workoutSummary.totalDurationMinutes),
                totalDistanceKm: round(workoutSummary.totalDistanceKm),
                runningDistanceKm: round(workoutSummary.runningDistanceKm),
                cyclingDistanceKm: round(workoutSummary.cyclingDistanceKm),
                records: workouts
            },
            nutrition: {
                totalMeals: meals.length,
                totalCalories: round(nutritionSummary.totalCalories),
                totalProtein: round(nutritionSummary.totalProtein),
                totalCarbs: round(nutritionSummary.totalCarbs),
                totalFat: round(nutritionSummary.totalFat),
                records: mealDetails
            }
        });

    } catch (error) {
        console.error("Get daily summary error:", error);

        return res.status(500).json({
            success: false,
            message: "Could not generate daily summary"
        });
    }
}

async function getWeeklySummary(req, res) {
    try {
        const selectedDate = req.query.date || getTodayIST();

        // Validate selected date
        if (!getDateRange(selectedDate)) {
            return res.status(400).json({
                success: false,
                message: "Invalid date. Use YYYY-MM-DD format."
            });
        }

        // Find Monday of the selected week.
        const [year, month, day] = selectedDate.split("-").map(Number);

        const selectedUTC = new Date(
            Date.UTC(year, month - 1, day)
        );

        const dayOfWeek = selectedUTC.getUTCDay();

        // Sunday (0) moves back 6 days; other days move back to Monday.
        const daysSinceMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;

        const monday = new Date(selectedUTC);
        monday.setUTCDate(monday.getUTCDate() - daysSinceMonday);

        const nextMonday = new Date(monday);
        nextMonday.setUTCDate(nextMonday.getUTCDate() + 7);

        const formatDate = (date) => date.toISOString().slice(0, 10);

        const weekStart = formatDate(monday);
        const weekEnd = formatDate(new Date(nextMonday.getTime() - 86400000));

        // IST day boundaries
        const start = new Date(`${weekStart}T00:00:00+05:30`);
        const end = new Date(`${formatDate(nextMonday)}T00:00:00+05:30`);

        // Fetch workouts
        const workouts = await db
            .select()
            .from(workoutsTable)
            .where(
                and(
                    eq(workoutsTable.studentId, req.user.id),
                    gte(workoutsTable.workoutDate, start),
                    lt(workoutsTable.workoutDate, end)
                )
            )
            .orderBy(asc(workoutsTable.workoutDate));

        // Fetch meals
        const meals = await db
            .select()
            .from(mealsTable)
            .where(
                and(
                    eq(mealsTable.studentId, req.user.id),
                    gte(mealsTable.mealTime, start),
                    lt(mealsTable.mealTime, end)
                )
            )
            .orderBy(asc(mealsTable.mealTime));

        // Fetch meal items
        const mealIds = meals.map(meal => meal.id);

        let mealItems = [];

        if (mealIds.length > 0) {
            mealItems = await db
                .select()
                .from(mealItemsTable)
                .where(inArray(mealItemsTable.mealId, mealIds));
        }

        // Convert timestamps to their IST calendar date.
        const getISTDate = (value) =>
            new Intl.DateTimeFormat("en-CA", {
                timeZone: "Asia/Kolkata",
                year: "numeric",
                month: "2-digit",
                day: "2-digit"
            }).format(new Date(value));

        // Create all seven days, including days with no activity.
        const dailyBreakdown = {};

        for (let i = 0; i < 7; i++) {
            const date = new Date(monday);
            date.setUTCDate(date.getUTCDate() + i);

            const dateString = formatDate(date);

            dailyBreakdown[dateString] = {
                date: dateString,
                workouts: 0,
                durationMinutes: 0,
                distanceKm: 0,
                calories: 0,
                protein: 0,
                carbs: 0,
                fat: 0
            };
        }

        // Workout totals
        const workoutSummary = {
            totalWorkouts: workouts.length,
            totalDurationMinutes: 0,
            totalDistanceKm: 0,
            runningDistanceKm: 0,
            cyclingDistanceKm: 0,
            categoryBreakdown: {
                run: 0,
                cycling: 0,
                gym: 0,
                cardio: 0
            }
        };

        workouts.forEach(workout => {
            const duration = Number(workout.durationMinutes || 0);
            const distance = Number(workout.distanceKm || 0);
            const date = getISTDate(workout.workoutDate);

            workoutSummary.totalDurationMinutes += duration;
            workoutSummary.totalDistanceKm += distance;

            if (workoutSummary.categoryBreakdown[workout.category] !== undefined) {
                workoutSummary.categoryBreakdown[workout.category]++;
            }

            if (workout.category === "run") {
                workoutSummary.runningDistanceKm += distance;
            }

            if (workout.category === "cycling") {
                workoutSummary.cyclingDistanceKm += distance;
            }

            if (dailyBreakdown[date]) {
                dailyBreakdown[date].workouts++;
                dailyBreakdown[date].durationMinutes += duration;
                dailyBreakdown[date].distanceKm += distance;
            }
        });

        // Group food items by meal
        const itemsByMeal = {};

        mealItems.forEach(item => {
            if (!itemsByMeal[item.mealId]) {
                itemsByMeal[item.mealId] = [];
            }

            itemsByMeal[item.mealId].push(item);
        });

        // Nutrition totals
        const nutritionSummary = {
            totalMeals: meals.length,
            totalCalories: 0,
            totalProtein: 0,
            totalCarbs: 0,
            totalFat: 0
        };

        meals.forEach(meal => {
            const items = itemsByMeal[meal.id] || [];

            const itemTotals = items.reduce(
                (totals, item) => {
                    totals.calories += Number(item.calories || 0);
                    totals.protein += Number(item.protein || 0);
                    totals.carbs += Number(item.carbs || 0);
                    totals.fat += Number(item.fat || 0);
                    return totals;
                },
                { calories: 0, protein: 0, carbs: 0, fat: 0 }
            );

            const mealTotals = {
                calories: itemTotals.calories + Number(meal.manualCalories || 0),
                protein: itemTotals.protein,
                carbs: itemTotals.carbs,
                fat: itemTotals.fat
            };

            nutritionSummary.totalCalories += mealTotals.calories;
            nutritionSummary.totalProtein += mealTotals.protein;
            nutritionSummary.totalCarbs += mealTotals.carbs;
            nutritionSummary.totalFat += mealTotals.fat;

            const date = getISTDate(meal.mealTime);

            if (dailyBreakdown[date]) {
                dailyBreakdown[date].calories += mealTotals.calories;
                dailyBreakdown[date].protein += mealTotals.protein;
                dailyBreakdown[date].carbs += mealTotals.carbs;
                dailyBreakdown[date].fat += mealTotals.fat;
            }
        });

        // Round daily values
        const dailyRecords = Object.values(dailyBreakdown).map(day => ({
            ...day,
            durationMinutes: round(day.durationMinutes),
            distanceKm: round(day.distanceKm),
            calories: round(day.calories),
            protein: round(day.protein),
            carbs: round(day.carbs),
            fat: round(day.fat)
        }));

        return res.status(200).json({
            success: true,
            selectedDate,
            week: {
                start: weekStart,
                end: weekEnd
            },
            student: {
                id: req.user.id,
                name: req.user.name
            },
            workouts: {
                ...workoutSummary,
                totalDurationMinutes: round(workoutSummary.totalDurationMinutes),
                totalDistanceKm: round(workoutSummary.totalDistanceKm),
                runningDistanceKm: round(workoutSummary.runningDistanceKm),
                cyclingDistanceKm: round(workoutSummary.cyclingDistanceKm)
            },
            nutrition: {
                ...nutritionSummary,
                totalCalories: round(nutritionSummary.totalCalories),
                totalProtein: round(nutritionSummary.totalProtein),
                totalCarbs: round(nutritionSummary.totalCarbs),
                totalFat: round(nutritionSummary.totalFat),
                averageCaloriesPerDay: round(nutritionSummary.totalCalories / 7),
                averageProteinPerDay: round(nutritionSummary.totalProtein / 7)
            },
            dailyBreakdown: dailyRecords
        });

    } catch (error) {
        console.error("Get weekly summary error:", error);

        return res.status(500).json({
            success: false,
            message: "Could not generate weekly summary"
        });
    }
}

// ======================================
// COACH: GET STUDENT SUMMARY
// ======================================

async function getCoachStudentSummary(req, res, summaryHandler) {
    try {
        const { studentId } = req.params;

        const isValidUUID = (value) =>
            typeof value === "string" &&
            /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);

        if (!isValidUUID(studentId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid student ID"
            });
        }

        // Verify that the student exists.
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

        // Reuse the existing summary calculation.
        // The summary function receives the selected student's ID.
        return summaryHandler(
            {
                query: req.query,
                user: student
            },
            res
        );

    } catch (error) {
        console.error("Coach student summary error:", error);

        return res.status(500).json({
            success: false,
            message: "Could not retrieve student summary"
        });
    }
}

// ======================================
// COACH: DAILY SUMMARY
// ======================================

async function getCoachDailySummary(req, res) {
    return getCoachStudentSummary(req, res, getDailySummary);
}

// ======================================
// COACH: WEEKLY SUMMARY
// ======================================

async function getCoachWeeklySummary(req, res) {
    return getCoachStudentSummary(req, res, getWeeklySummary);
}

module.exports = {
    getDailySummary,
    getWeeklySummary,
    getCoachDailySummary,
    getCoachWeeklySummary
};
