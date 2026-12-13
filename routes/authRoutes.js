
const express = require("express");

const {
    register,
    login,
    forgotPassword,
    resetPassword
} = require("../controllers/authController");

const {
    protect
} = require("../middleware/authMiddleware");

const router = express.Router();

// Authentication routes
router.post("/register", register);
router.post("/login", login);

// Password recovery routes
router.post("/forgot-password", forgotPassword);
router.post("/reset-password", resetPassword);

// Verify current authenticated user
router.get("/me", protect, (req, res) => {

    res.set("Cache-Control", "no-store");

    res.status(200).json({
        user: {
            id: req.user._id.toString(),
            name: req.user.name,
            email: req.user.email,
            role: req.user.role,
            isActive: req.user.isActive
        }
    });

});

module.exports = router;
