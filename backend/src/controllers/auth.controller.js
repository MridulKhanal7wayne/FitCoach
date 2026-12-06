
const jwt = require("jsonwebtoken");

const { db } = require("../config/database");
const { usersTable } = require("../db/schema");
const { eq } = require("drizzle-orm");

const {
    hashPassword,
    verifyPassword
} = require("../services/auth.service");


// Cookie configuration
const cookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
    path: "/",
    maxAge: 24 * 60 * 60 * 1000
};

// ======================================
// LOGIN
// ======================================

async function login(req, res) {
    try {
        const { email, password } = req.body;

        if (
            typeof email !== "string" ||
            typeof password !== "string" ||
            !email.trim() ||
            !password
        ) {
            return res.status(400).json({
                success: false,
                message: "Email and password are required"
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const [user] = await db
            .select()
            .from(usersTable)
            .where(eq(usersTable.email, normalizedEmail))
            .limit(1);

        if (!user || !(await verifyPassword(password, user.passwordHash))) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password"
            });
        }

        const token = jwt.sign(
            { id: user.id },
            process.env.JWT_SECRET,
            {
                expiresIn: "24h",
                algorithm: "HS256",
                issuer: "fitcoach",
                audience: "fitcoach-users"
            }
        );

        res.cookie("token", token, cookieOptions);

        return res.status(200).json({
            success: true,
            message: "Login successful",
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                role: user.role
            }
        });

    } catch (error) {
        console.error("Login error:", error);

        return res.status(500).json({
            success: false,
            message: "Login failed"
        });
    }
}

// ======================================
// LOGOUT
// ======================================

function logout(req, res) {
    res.clearCookie("token", cookieOptions);

    return res.status(200).json({
        success: true,
        message: "Logged out successfully"
    });
}

// ======================================
// GET CURRENT USER
// ======================================

function getCurrentUser(req, res) {
    return res.status(200).json({
        success: true,
        user: req.user
    });
}

// ======================================
// CREATE STUDENT (COACH ONLY)
// ======================================

async function createStudent(req, res) {
    try {
        const { name, email, password } = req.body;

        if (
            typeof name !== "string" ||
            typeof email !== "string" ||
            typeof password !== "string" ||
            !name.trim() ||
            !email.trim() ||
            password.length < 10
        ) {
            return res.status(400).json({
                success: false,
                message: "Valid name, email and password (minimum 10 characters) are required"
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const existingUser = await db
            .select({ id: usersTable.id })
            .from(usersTable)
            .where(eq(usersTable.email, normalizedEmail))
            .limit(1);

        if (existingUser.length > 0) {
            return res.status(409).json({
                success: false,
                message: "Email already registered"
            });
        }

        const passwordHash = await hashPassword(password);

        const [newStudent] = await db
            .insert(usersTable)
            .values({
                name: name.trim(),
                email: normalizedEmail,
                passwordHash,
                role: "student"
            })
            .returning({
                id: usersTable.id,
                name: usersTable.name,
                email: usersTable.email,
                role: usersTable.role
            });

        return res.status(201).json({
            success: true,
            message: "Student account created",
            student: newStudent
        });

    } catch (error) {
        console.error("Create student error:", error);

        return res.status(500).json({
            success: false,
            message: "Could not create student account"
        });
    }
}

// ======================================
// EXPORT CONTROLLERS
// ======================================

module.exports = {
    login,
    logout,
    getCurrentUser,
    createStudent
};
