const express = require("express");

const {
    getReportSummary
} = require("../controllers/reportController");

const {
    protect,
    authorize
} = require("../middleware/authMiddleware");

const router = express.Router();

router.use(protect, authorize("admin", "dispatcher"));

router.get("/summary", getReportSummary);

module.exports = router;
