const express = require("express");

const {
    getLocations,
    createLocation,
    updateLocation,
    setLocationActive
} = require("../controllers/locationController");

const {
    protect,
    authorize
} = require("../middleware/authMiddleware");

const router = express.Router();

router.use(protect, authorize("admin", "dispatcher"));

router.get("/", getLocations);

router.post("/", createLocation);

router.put("/:id", updateLocation);

router.patch("/:id/active", setLocationActive);

module.exports = router;
