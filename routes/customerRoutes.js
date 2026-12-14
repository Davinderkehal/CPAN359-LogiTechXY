const express = require("express");

const {
    getCustomers,
    createCustomer,
    updateCustomer,
    setCustomerActive
} = require("../controllers/customerController");

const {
    protect,
    authorize
} = require("../middleware/authMiddleware");

const router = express.Router();

router.use(protect, authorize("admin", "dispatcher"));

router.get("/", getCustomers);

router.post("/", createCustomer);

router.put("/:id", updateCustomer);

router.patch("/:id/active", setCustomerActive);

module.exports = router;
