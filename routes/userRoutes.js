
const express = require("express");

const {
    getUsers,
    approveUser,
    createUser,
    updateUser,
    setUserActive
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

router.post(
    "/",
    protect,
    authorize("admin"),
    createUser
);

router.put(
    "/:id",
    protect,
    authorize("admin"),
    updateUser
);

router.patch(
    "/:id/active",
    protect,
    authorize("admin"),
    setUserActive
);

module.exports = router;
