
const express = require("express");

const {
    getOrders,
    getOrderById,
    getOrderHistory,
    getOrderStats,
    getOrderOptions,
    createOrder,
    updateOrder,
    assignOrder,
    updateOrderStatus
} = require("../controllers/orderController");

const {
    protect,
    authorize
} = require("../middleware/authMiddleware");

const router = express.Router();

router.use(protect);

router.get(
    "/stats",
    authorize("admin", "dispatcher", "driver"),
    getOrderStats
);

router.get(
    "/options",
    authorize("admin", "dispatcher"),
    getOrderOptions
);

router.get(
    "/",
    authorize("admin", "dispatcher", "driver"),
    getOrders
);

router.get(
    "/:id",
    authorize("admin", "dispatcher", "driver"),
    getOrderById
);

router.get(
    "/:id/history",
    authorize("admin", "dispatcher"),
    getOrderHistory
);

router.post(
    "/",
    authorize("admin", "dispatcher"),
    createOrder
);

router.put(
    "/:id",
    authorize("admin", "dispatcher"),
    updateOrder
);

router.patch(
    "/:id/assign",
    authorize("admin", "dispatcher"),
    assignOrder
);

router.patch(
    "/:id/status",
    authorize("admin", "dispatcher", "driver"),
    updateOrderStatus
);

module.exports = router;
