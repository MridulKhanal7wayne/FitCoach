CREATE TYPE "public"."user_role" AS ENUM('coach', 'student');--> statement-breakpoint
CREATE TYPE "public"."workout_category" AS ENUM('run', 'cycling', 'gym', 'cardio');--> statement-breakpoint
CREATE TYPE "public"."workout_feeling" AS ENUM('excellent', 'good', 'average', 'tired', 'exhausted');--> statement-breakpoint
CREATE TYPE "public"."meal_type" AS ENUM('breakfast', 'lunch', 'dinner', 'snack', 'other');--> statement-breakpoint
CREATE TYPE "public"."calorie_mode" AS ENUM('manual', 'database', 'mixed');--> statement-breakpoint
CREATE TYPE "public"."plan_status" AS ENUM('assigned', 'completed', 'missed');--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(150) NOT NULL,
	"email" varchar(255) NOT NULL,
	"password_hash" text NOT NULL,
	"role" "user_role" DEFAULT 'student' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "workouts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"student_id" uuid NOT NULL,
	"category" "workout_category" NOT NULL,
	"workout_date" timestamp with time zone NOT NULL,
	"duration_minutes" integer NOT NULL,
	"distance_km" numeric(8, 2),
	"feeling" "workout_feeling",
	"details" text,
	"comments" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "workout_duration_positive" CHECK ("workouts"."duration_minutes" > 0),
	CONSTRAINT "workout_distance_nonnegative" CHECK ("workouts"."distance_km" IS NULL OR "workouts"."distance_km" >= 0)
);
--> statement-breakpoint
CREATE TABLE "meals" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"student_id" uuid NOT NULL,
	"meal_type" "meal_type" NOT NULL,
	"meal_time" timestamp with time zone NOT NULL,
	"calorie_mode" "calorie_mode" NOT NULL,
	"manual_calories" integer,
	"comments" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "meal_calories_nonnegative" CHECK ("meals"."manual_calories" IS NULL OR "meals"."manual_calories" >= 0),
	CONSTRAINT "meal_calorie_mode_check" CHECK ((
            ("meals"."calorie_mode" = 'manual' AND "meals"."manual_calories" IS NOT NULL)
            OR
            ("meals"."calorie_mode" = 'database' AND "meals"."manual_calories" IS NULL)
            OR
            ("meals"."calorie_mode" = 'mixed' AND "meals"."manual_calories" IS NOT NULL)
        ))
);
--> statement-breakpoint
CREATE TABLE "foods" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(150) NOT NULL,
	"calories_per_100g" numeric(8, 2) NOT NULL,
	"protein_per_100g" numeric(8, 2) DEFAULT '0' NOT NULL,
	"carbs_per_100g" numeric(8, 2) DEFAULT '0' NOT NULL,
	"fat_per_100g" numeric(8, 2) DEFAULT '0' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "meal_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"meal_id" uuid NOT NULL,
	"food_id" uuid,
	"food_name" varchar(150) NOT NULL,
	"quantity_grams" numeric(8, 2) NOT NULL,
	"calories" numeric(10, 2) NOT NULL,
	"protein" numeric(10, 2) DEFAULT '0' NOT NULL,
	"carbs" numeric(10, 2) DEFAULT '0' NOT NULL,
	"fat" numeric(10, 2) DEFAULT '0' NOT NULL,
	CONSTRAINT "meal_item_quantity_positive" CHECK ("meal_items"."quantity_grams" > 0),
	CONSTRAINT "meal_item_calories_nonnegative" CHECK ("meal_items"."calories" >= 0)
);
--> statement-breakpoint
CREATE TABLE "coach_feedback" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"coach_id" uuid NOT NULL,
	"student_id" uuid NOT NULL,
	"workout_id" uuid,
	"meal_id" uuid,
	"summary_date" date,
	"week_start" date,
	"comment" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "feedback_exactly_one_target" CHECK ((
            ("coach_feedback"."workout_id" IS NOT NULL)::int +
            ("coach_feedback"."meal_id" IS NOT NULL)::int +
            ("coach_feedback"."summary_date" IS NOT NULL)::int +
            ("coach_feedback"."week_start" IS NOT NULL)::int
        ) = 1)
);
--> statement-breakpoint
CREATE TABLE "training_plans" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"student_id" uuid NOT NULL,
	"coach_id" uuid NOT NULL,
	"workout_date" date NOT NULL,
	"category" "workout_category" NOT NULL,
	"title" varchar(200) NOT NULL,
	"instructions" text,
	"status" "plan_status" DEFAULT 'assigned' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "workouts" ADD CONSTRAINT "workouts_student_id_users_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "meals" ADD CONSTRAINT "meals_student_id_users_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "meal_items" ADD CONSTRAINT "meal_items_meal_id_meals_id_fk" FOREIGN KEY ("meal_id") REFERENCES "public"."meals"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "meal_items" ADD CONSTRAINT "meal_items_food_id_foods_id_fk" FOREIGN KEY ("food_id") REFERENCES "public"."foods"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "coach_feedback" ADD CONSTRAINT "coach_feedback_coach_id_users_id_fk" FOREIGN KEY ("coach_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "coach_feedback" ADD CONSTRAINT "coach_feedback_student_id_users_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "coach_feedback" ADD CONSTRAINT "coach_feedback_workout_id_workouts_id_fk" FOREIGN KEY ("workout_id") REFERENCES "public"."workouts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "coach_feedback" ADD CONSTRAINT "coach_feedback_meal_id_meals_id_fk" FOREIGN KEY ("meal_id") REFERENCES "public"."meals"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "training_plans" ADD CONSTRAINT "training_plans_student_id_users_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "training_plans" ADD CONSTRAINT "training_plans_coach_id_users_id_fk" FOREIGN KEY ("coach_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "workouts_student_date_idx" ON "workouts" USING btree ("student_id","workout_date");--> statement-breakpoint
CREATE INDEX "meals_student_time_idx" ON "meals" USING btree ("student_id","meal_time");--> statement-breakpoint
CREATE INDEX "feedback_student_idx" ON "coach_feedback" USING btree ("student_id","created_at");