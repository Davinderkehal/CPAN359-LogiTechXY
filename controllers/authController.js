const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");

const MAX_LOGIN_ATTEMPTS = 3;
const LOCK_TIME = 15 * 60 * 1000;
const RESET_TOKEN_EXPIRY = 10 * 60 * 1000;

// 1. Register a new user
const register = async (req, res) => {
    try {
        const { name, email, password } = req.body;

        if (
            typeof name !== "string" ||
            typeof email !== "string" ||
            typeof password !== "string" ||
            !name.trim() ||
            !email.trim() ||
            password.length < 8 ||
            Buffer.byteLength(password, "utf8") > 72
        ) {
            return res.status(400).json({
                message: "Enter a name, email and valid password of at least 8 characters."
            });
        }

        const normalizedEmail = email.toLowerCase().trim();

        const existingUser = await User.findOne({
            email: normalizedEmail
        });

        if (existingUser) {
            return res.status(409).json({
                message: "Email is already registered."
            });
        }

        const hashedPassword = await bcrypt.hash(password, 12);

        const user = await User.create({
            name: name.trim(),
            email: normalizedEmail,
            password: hashedPassword,
            role: "driver",
            isActive: false
        });

        res.status(201).json({
            message: "Registration successful. Awaiting administrator approval.",
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role
            }
        });

    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                message: "Email is already registered."
            });
        }

        res.status(500).json({
            message: "Registration failed."
        });
    }
};

// 2. User login
const login = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (
            typeof email !== "string" ||
            typeof password !== "string" ||
            !email.trim() ||
            !password ||
            Buffer.byteLength(password, "utf8") > 72
        ) {
            return res.status(400).json({
                message: "Email and password are required."
            });
        }

        const user = await User.findOne({
            email: email.toLowerCase().trim()
        }).select("+password");

        if (!user) {
            return res.status(401).json({
                message: "Invalid email or password."
            });
        }

        if (user.lockUntil && user.lockUntil > new Date()) {
            return res.status(423).json({
                message: "Account locked. Try again in 15 minutes or reset your password."
            });
        }

        // Clear expired account lock
        if (user.lockUntil && user.lockUntil <= new Date()) {
            user.failedLoginAttempts = 0;
            user.lockUntil = null;
        }

        const passwordMatch = await bcrypt.compare(
            password,
            user.password
        );

        if (!passwordMatch) {
            user.failedLoginAttempts += 1;

            if (user.failedLoginAttempts >= MAX_LOGIN_ATTEMPTS) {
                user.lockUntil = new Date(Date.now() + LOCK_TIME);

                await user.save();

                return res.status(423).json({
                    message: "Three failed attempts. Account locked for 15 minutes.",
                    forgotPassword: true
                });
            }

            await user.save();

            return res.status(401).json({
                message: "Invalid email or password.",
                attemptsRemaining:
                    MAX_LOGIN_ATTEMPTS - user.failedLoginAttempts
            });
        }

        if (!user.isActive) {
            return res.status(403).json({
                message: "Account awaiting administrator approval or inactive."
            });
        }

        // Reset failed attempts after successful login
        user.failedLoginAttempts = 0;
        user.lockUntil = null;

        await user.save();

        const token = jwt.sign(
            {
                id: user._id.toString(),
                role: user.role
            },
            process.env.JWT_SECRET,
            {
                expiresIn: process.env.JWT_EXPIRES_IN || "1d"
            }
        );

        res.status(200).json({
            message: "Login successful.",
            token,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role
            }
        });

    } catch (error) {
        res.status(500).json({
            message: "Login failed."
        });
    }
};


// 3. Forgot password

// 3. Forgot password
const forgotPassword = async (req, res) => {
    try {
        const { email } = req.body;

        if (typeof email !== "string" || !email.trim()) {
            return res.status(400).json({
                message: "A valid email address is required."
            });
        }

        const normalizedEmail = email.toLowerCase().trim();

        const responseData = {
            message: "If the account exists and is active, password reset instructions will be provided."
        };

        const user = await User.findOne({
            email: normalizedEmail,
            isActive: true
        });

        if (user) {

            // Generate a secure random reset token
            const resetToken = crypto
                .randomBytes(32)
                .toString("hex");

            // Store only the hashed token in MongoDB
            user.resetPasswordToken = crypto
                .createHash("sha256")
                .update(resetToken)
                .digest("hex");

            user.resetPasswordExpires = new Date(
                Date.now() + RESET_TOKEN_EXPIRY
            );

            await user.save();

            // Restrict simulated delivery to local demo mode
            const localAddresses = [
                "127.0.0.1",
                "::1",
                "::ffff:127.0.0.1"
            ];

            const demoMode =
                process.env.NODE_ENV === "development" &&
                process.env.DEMO_RESET_ENABLED === "true" &&
                localAddresses.includes(req.socket.remoteAddress) &&
                user.email === "driver5@logitechxy.example" &&
                user.role === "driver";

            if (demoMode) {

                responseData.demoMode = true;
                responseData.demoToken = resetToken;
                responseData.expiresInMinutes = 10;

                responseData.message =
                    "Verification token delivered to the simulated email inbox.";

            }
        }

        res.set("Cache-Control", "no-store");

        return res.status(200).json(responseData);

    } catch (error) {

        return res.status(500).json({
            message: "Password reset request failed."
        });

    }
};

// 4. Reset password
const resetPassword = async (req, res) => {
    try {
        const {
            email,
            token,
            newPassword,
            confirmPassword
        } = req.body;

        if (
            typeof email !== "string" ||
            typeof token !== "string" ||
            typeof newPassword !== "string" ||
            typeof confirmPassword !== "string" ||
            !email.trim() ||
            !/^[a-f0-9]{64}$/.test(token)
        ) {
            return res.status(400).json({
                message: "All valid reset fields are required."
            });
        }

        if (
            newPassword.length < 8 ||
            Buffer.byteLength(newPassword, "utf8") > 72
        ) {
            return res.status(400).json({
                message: "Password must contain at least 8 characters and no more than 72 bytes."
            });
        }

        if (newPassword !== confirmPassword) {
            return res.status(400).json({
                message: "Passwords do not match."
            });
        }

        const hashedToken = crypto
            .createHash("sha256")
            .update(token)
            .digest("hex");

        const resetFilter = {
            email: email.toLowerCase().trim(),
            isActive: true,
            resetPasswordToken: hashedToken,
            resetPasswordExpires: {
                $gt: new Date()
            }
        };

        const user = await User.findOne(resetFilter);

        if (!user) {
            return res.status(400).json({
                message: "Invalid or expired reset token."
            });
        }

        const hashedPassword = await bcrypt.hash(
            newPassword,
            12
        );

        // Atomically consume the token and reset the account
        const updatedUser = await User.findOneAndUpdate(
            {
                ...resetFilter,
                resetPasswordExpires: {
                    $gt: new Date()
                }
            },
            {
                $set: {
                    password: hashedPassword,
                    failedLoginAttempts: 0,
                    lockUntil: null,
                    resetPasswordToken: null,
                    resetPasswordExpires: null
                }
            }
        );

        if (!updatedUser) {
            return res.status(400).json({
                message: "Invalid or expired reset token."
            });
        }

        res.status(200).json({
            message: "Password reset successful. Your account has been unlocked."
        });

    } catch (error) {
        res.status(500).json({
            message: "Password reset failed."
        });
    }
};

module.exports = {
    register,
    login,
    forgotPassword,
    resetPassword
};
