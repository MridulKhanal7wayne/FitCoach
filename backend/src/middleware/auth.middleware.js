
const jwt = require("jsonwebtoken");
const { db } = require("../config/database");
const { usersTable } = require("../db/schema");
const { eq } = require("drizzle-orm");

async function authenticateUser(req, res, next) {
    try {
        const token = req.cookies?.token;

        if (!token) {
            return res.status(401).json({
                success: false,
                message: "Authentication required"
            });
        }

        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET,
            {
                algorithms: ["HS256"],
                issuer: "fitcoach",
                audience: "fitcoach-users"
            }
        );

        const [user] = await db
            .select({
                id: usersTable.id,
                name: usersTable.name,
                email: usersTable.email,
                role: usersTable.role
            })
            .from(usersTable)
            .where(eq(usersTable.id, decoded.id))
            .limit(1);

        if (!user) {
            return res.status(401).json({
                success: false,
                message: "User no longer exists"
            });
        }

        req.user = user;

        next();

    } catch (error) {
        return res.status(401).json({
            success: false,
            message: "Invalid or expired session"
        });
    }
}

module.exports = {
    authenticateUser
};
