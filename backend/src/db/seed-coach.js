
require("dotenv").config();

const { db, pool } = require("../config/database");
const { usersTable } = require("./schema");
const { eq } = require("drizzle-orm");

const { hashPassword } = require("../services/auth.service");

async function createCoach() {
    try {
        const name = process.env.COACH_NAME;
        const email = process.env.COACH_EMAIL?.toLowerCase();
        const password = process.env.COACH_PASSWORD;

        if (!name || !email || !password || password.length < 10) {
            throw new Error(
                "Provide COACH_NAME, COACH_EMAIL and a password of at least 10 characters"
            );
        }

        const existing = await db
            .select()
            .from(usersTable)
            .where(eq(usersTable.email, email))
            .limit(1);

        if (existing.length > 0) {
            console.log("Coach account already exists");
            return;
        }

        const passwordHash = await hashPassword(password);

        await db.insert(usersTable).values({
            name,
            email,
            passwordHash,
            role: "coach"
        });

        console.log("Coach account created successfully");

    } catch (error) {
        console.error("Seed error:", error);
        process.exitCode = 1;
    } finally {
        await pool.end();
    }
}

createCoach();
