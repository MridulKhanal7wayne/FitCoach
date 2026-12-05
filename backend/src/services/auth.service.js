
const {
    randomBytes,
    scrypt,
    timingSafeEqual
} = require("node:crypto");

const { promisify } = require("node:util");

const scryptAsync = promisify(scrypt);

// Generate password hash
async function hashPassword(password) {
    const salt = randomBytes(16).toString("hex");

    const derivedKey = await scryptAsync(
        password,
        salt,
        64
    );

    return `${salt}:${derivedKey.toString("hex")}`;
}

// Verify password
async function verifyPassword(password, storedHash) {
    const [salt, originalHash] = storedHash.split(":");

    if (!salt || !originalHash || !/^[a-f0-9]{128}$/i.test(originalHash)) {
        return false;
    }

    const derivedKey = await scryptAsync(
        password,
        salt,
        64
    );

    const originalBuffer = Buffer.from(originalHash, "hex");

    return timingSafeEqual(
        derivedKey,
        originalBuffer
    );
}

module.exports = {
    hashPassword,
    verifyPassword
};
