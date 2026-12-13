const express = require("express");

const {
    getEquipment,
    createEquipment,
    updateEquipment,
    setEquipmentStatus,
    setEquipmentActive
} = require("../controllers/equipmentController");

const {
    protect,
    authorize
} = require("../middleware/authMiddleware");

const router = express.Router();

router.use(protect, authorize("admin", "dispatcher"));

router.get("/", getEquipment);

router.post("/", createEquipment);

router.put("/:id", updateEquipment);

router.patch("/:id/status", setEquipmentStatus);

router.patch("/:id/active", setEquipmentActive);

module.exports = router;
