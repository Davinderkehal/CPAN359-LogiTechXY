
const express = require("express");

const {
    getUsers,
    approveUser
} = require("../controllers/userController");

const {
    protect,
    authorize
} = require("../middleware/authMiddleware");

const router = express.Router();

// Administrator-only routes
router.get(
    "/",
    protect,
    authorize("admin"),
    getUsers
);

router.patch(
    "/:id/approve",
    protect,
    authorize("admin"),
    approveUser
);

module.exports = router;
