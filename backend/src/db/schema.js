
const {
    pgTable,
    pgEnum,
    uuid,
    varchar,
    text,
    integer,
    numeric,
    timestamp,
    date,
    check,
    index,
    uniqueIndex
} = require("drizzle-orm/pg-core");

const { sql } = require("drizzle-orm");

// ENUMS

const userRoleEnum = pgEnum("user_role", [
    "coach",
    "student"
]);

const workoutCategoryEnum = pgEnum("workout_category", [
    "run",
    "cycling",
    "gym",
    "cardio"
]);

const feelingEnum = pgEnum("workout_feeling", [
    "excellent",
    "good",
    "average",
    "tired",
    "exhausted"
]);

const mealTypeEnum = pgEnum("meal_type", [
    "breakfast",
    "lunch",
    "dinner",
    "snack",
    "other"
]);

const calorieModeEnum = pgEnum("calorie_mode", [
    "manual",
    "database",
    "mixed"
]);

const planStatusEnum = pgEnum("plan_status", [
    "assigned",
    "completed",
    "missed"
]);

// USERS TABLE

const usersTable = pgTable("users", {
    id: uuid("id").defaultRandom().primaryKey(),

    name: varchar("name", {
        length: 150
    }).notNull(),

    email: varchar("email", {
        length: 255
    }).notNull().unique(),

    passwordHash: text("password_hash").notNull(),

    role: userRoleEnum("role")
        .notNull()
        .default("student"),

    createdAt: timestamp("created_at", {
        withTimezone: true
    }).defaultNow().notNull()
});

// WORKOUTS TABLE

const workoutsTable = pgTable("workouts", {
    id: uuid("id").defaultRandom().primaryKey(),

    studentId: uuid("student_id")
        .references(() => usersTable.id, {
            onDelete: "cascade"
        })
        .notNull(),

    category: workoutCategoryEnum("category").notNull(),

    workoutDate: timestamp("workout_date", {
        withTimezone: true
    }).notNull(),

    durationMinutes: integer("duration_minutes").notNull(),

    distanceKm: numeric("distance_km", {
        precision: 8,
        scale: 2
    }),
pace: numeric("pace", {
    precision: 8,
    scale: 2
}),
    feeling: feelingEnum("feeling"),

    details: text("details"),

    comments: text("comments"),

    createdAt: timestamp("created_at", {
        withTimezone: true
    }).defaultNow().notNull()
}, (table) => [
    index("workouts_student_date_idx")
        .on(table.studentId, table.workoutDate),

    check(
        "workout_duration_positive",
        sql`${table.durationMinutes} > 0`
    ),

    check(
        "workout_distance_nonnegative",
        sql`${table.distanceKm} IS NULL OR ${table.distanceKm} >= 0`
    )
]);

// FOODS TABLE

const foodsTable = pgTable("foods", {
    id: uuid("id").defaultRandom().primaryKey(),

    name: varchar("name", {
        length: 150
    }).notNull(),

    caloriesPer100g: numeric("calories_per_100g", {
        precision: 8,
        scale: 2
    }).notNull(),

    proteinPer100g: numeric("protein_per_100g", {
        precision: 8,
        scale: 2
    }).default("0").notNull(),

    carbsPer100g: numeric("carbs_per_100g", {
        precision: 8,
        scale: 2
    }).default("0").notNull(),

    fatPer100g: numeric("fat_per_100g", {
        precision: 8,
        scale: 2
    }).default("0").notNull()
});

// MEALS TABLE

const mealsTable = pgTable("meals", {
    id: uuid("id").defaultRandom().primaryKey(),

    studentId: uuid("student_id")
        .references(() => usersTable.id, {
            onDelete: "cascade"
        })
        .notNull(),

    mealType: mealTypeEnum("meal_type")
        .notNull(),

    mealTime: timestamp("meal_time", {
        withTimezone: true
    }).notNull(),

    calorieMode: calorieModeEnum("calorie_mode")
        .notNull(),

    manualCalories: integer("manual_calories"),

    comments: text("comments"),

    createdAt: timestamp("created_at", {
        withTimezone: true
    }).defaultNow().notNull()
}, (table) => [
    index("meals_student_time_idx")
        .on(table.studentId, table.mealTime),

    check(
        "meal_calories_nonnegative",
        sql`${table.manualCalories} IS NULL OR ${table.manualCalories} >= 0`
    ),

    check(
        "meal_calorie_mode_check",
        sql`(
            (${table.calorieMode} = 'manual' AND ${table.manualCalories} IS NOT NULL)
            OR
            (${table.calorieMode} = 'database' AND ${table.manualCalories} IS NULL)
            OR
            (${table.calorieMode} = 'mixed' AND ${table.manualCalories} IS NOT NULL)
        )`
    )
]);

// MEAL ITEMS TABLE

const mealItemsTable = pgTable("meal_items", {
    id: uuid("id").defaultRandom().primaryKey(),

    mealId: uuid("meal_id")
        .references(() => mealsTable.id, {
            onDelete: "cascade"
        })
        .notNull(),

    foodId: uuid("food_id")
        .references(() => foodsTable.id, {
            onDelete: "set null"
        }),

    foodName: varchar("food_name", {
        length: 150
    }).notNull(),

    quantityGrams: numeric("quantity_grams", {
        precision: 8,
        scale: 2
    }).notNull(),

    calories: numeric("calories", {
        precision: 10,
        scale: 2
    }).notNull(),

    protein: numeric("protein", {
        precision: 10,
        scale: 2
    }).default("0").notNull(),

    carbs: numeric("carbs", {
        precision: 10,
        scale: 2
    }).default("0").notNull(),

    fat: numeric("fat", {
        precision: 10,
        scale: 2
    }).default("0").notNull()
}, (table) => [
    check(
        "meal_item_quantity_positive",
        sql`${table.quantityGrams} > 0`
    ),
    check(
        "meal_item_calories_nonnegative",
        sql`${table.calories} >= 0`
    )
]);

// COACH FEEDBACK TABLE

const coachFeedbackTable = pgTable("coach_feedback", {
    id: uuid("id").defaultRandom().primaryKey(),

    coachId: uuid("coach_id")
        .references(() => usersTable.id)
        .notNull(),

    studentId: uuid("student_id")
        .references(() => usersTable.id, {
            onDelete: "cascade"
        })
        .notNull(),

    workoutId: uuid("workout_id")
        .references(() => workoutsTable.id, {
            onDelete: "cascade"
        }),

    mealId: uuid("meal_id")
        .references(() => mealsTable.id, {
            onDelete: "cascade"
        }),

    summaryDate: date("summary_date"),

    weekStart: date("week_start"),

    comment: text("comment").notNull(),

    createdAt: timestamp("created_at", {
        withTimezone: true
    }).defaultNow().notNull(),

    updatedAt: timestamp("updated_at", {
        withTimezone: true
    }).defaultNow().notNull()
}, (table) => [
    check(
        "feedback_exactly_one_target",
        sql`(
            (${table.workoutId} IS NOT NULL)::int +
            (${table.mealId} IS NOT NULL)::int +
            (${table.summaryDate} IS NOT NULL)::int +
            (${table.weekStart} IS NOT NULL)::int
        ) = 1`
    ),

    index("feedback_student_idx")
        .on(table.studentId, table.createdAt)
]);

// TRAINING PLANS TABLE

const trainingPlansTable = pgTable("training_plans", {
    id: uuid("id").defaultRandom().primaryKey(),

    studentId: uuid("student_id")
        .references(() => usersTable.id, {
            onDelete: "cascade"
        })
        .notNull(),

    coachId: uuid("coach_id")
        .references(() => usersTable.id)
        .notNull(),

    workoutDate: date("workout_date").notNull(),

    category: workoutCategoryEnum("category").notNull(),

    title: varchar("title", {
        length: 200
    }).notNull(),

    instructions: text("instructions"),

    status: planStatusEnum("status")
        .notNull()
        .default("assigned"),

    createdAt: timestamp("created_at", {
        withTimezone: true
    }).defaultNow().notNull()
});

// EXPORT ALL TABLES

module.exports = {
    usersTable,
    workoutsTable,
    mealsTable,
    foodsTable,
    mealItemsTable,
    coachFeedbackTable,
    trainingPlansTable,

    userRoleEnum,
    workoutCategoryEnum,
    feelingEnum,
    mealTypeEnum,
    calorieModeEnum,
    planStatusEnum
};
