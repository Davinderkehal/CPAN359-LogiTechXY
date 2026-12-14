const Equipment = require("../models/Equipment");
const Order = require("../models/Order");

const {
    ACTIVE_STATUSES,
    isValidId,
    searchPattern,
    activeFilter,
    readText,
    validationResponse
} = require("../utils/validation");

const EQUIPMENT_TYPES = Equipment.schema.path("equipmentType").enumValues;

const EQUIPMENT_STATUSES = Equipment.schema.path("status").enumValues;

const MANUAL_STATUSES = ["Available", "Maintenance"];

const EQUIPMENT_NUMBER_PATTERN = /^[A-Z0-9-]+$/;

const LICENSE_PLATE_PATTERN = /^[A-Z0-9 -]+$/;

function readEquipment(body) {
    const errors = [];

    const equipmentNumber = readText(
        body,
        "equipmentNumber",
        { label: "Equipment number", max: 20, required: true },
        errors
    ).toUpperCase();

    if (equipmentNumber && !EQUIPMENT_NUMBER_PATTERN.test(equipmentNumber)) {
        errors.push(
            "Equipment number can only use letters, numbers and dashes."
        );
    }

    const equipmentType = body.equipmentType;

    if (!EQUIPMENT_TYPES.includes(equipmentType)) {
        errors.push("Select a valid equipment type.");
    }

    const licensePlate = readText(
        body,
        "licensePlate",
        { label: "License plate", max: 15 },
        errors
    ).toUpperCase();

    if (licensePlate && !LICENSE_PLATE_PATTERN.test(licensePlate)) {
        errors.push(
            "License plate can only use letters, numbers, spaces and dashes."
        );
    }

    let year;

    if (
        body.year !== undefined &&
        body.year !== null &&
        body.year !== ""
    ) {
        year = Number(body.year);

        const latestYear = new Date().getFullYear() + 1;

        if (!Number.isInteger(year) || year < 1980 || year > latestYear) {
            errors.push(`Year must be between 1980 and ${latestYear}.`);
        }
    }

    const data = {
        equipmentNumber,
        equipmentType,
        make: readText(
            body,
            "make",
            { label: "Make", max: 50 },
            errors
        ),
        model: readText(
            body,
            "model",
            { label: "Model", max: 50 },
            errors
        ),
        year,
        licensePlate,
        notes: readText(
            body,
            "notes",
            { label: "Notes", max: 500 },
            errors
        )
    };

    return { data, errors };
}

async function findActiveOrderUsing(equipmentId) {
    return Order.findOne({
        isActive: true,
        status: { $in: ACTIVE_STATUSES },
        equipment: equipmentId
    }).select("orderNumber status");
}

async function equipmentNumberTaken(equipmentNumber, excludeId) {
    const filter = { equipmentNumber };

    if (excludeId) {
        filter._id = { $ne: excludeId };
    }

    return Boolean(await Equipment.exists(filter));
}

function inUseMessage(item, order, action) {
    return `${item.equipmentNumber} is on order ${order.orderNumber} (${order.status}) and cannot be ${action} until that order is delivered, cancelled or reassigned.`;
}

const getEquipment = async (req, res) => {
    try {
        const filter = activeFilter(req.query.active);

        if (!filter) {
            return res.status(400).json({
                message: "Invalid equipment record filter."
            });
        }

        const { type, status } = req.query;

        if (type !== undefined && type !== "") {
            if (!EQUIPMENT_TYPES.includes(type)) {
                return res.status(400).json({
                    message: "Invalid equipment type filter."
                });
            }

            filter.equipmentType = type;
        }

        if (status !== undefined && status !== "") {
            if (!EQUIPMENT_STATUSES.includes(status)) {
                return res.status(400).json({
                    message: "Invalid equipment status filter."
                });
            }

            filter.status = status;
        }

        const pattern = searchPattern(req.query.search);

        if (pattern) {
            filter.$or = [
                { equipmentNumber: pattern },
                { make: pattern },
                { model: pattern },
                { licensePlate: pattern }
            ];
        }

        const equipment = await Equipment.find(filter)
            .sort({ equipmentNumber: 1 })
            .lean();

        const activeOrders = await Order.find({
            isActive: true,
            status: { $in: ACTIVE_STATUSES },
            equipment: { $in: equipment.map((item) => item._id) }
        })
            .select("orderNumber status driver equipment")
            .populate("driver", "name")
            .lean();

        const orderByEquipment = new Map();

        activeOrders.forEach((order) => {
            order.equipment.forEach((equipmentId) => {
                orderByEquipment.set(String(equipmentId), {
                    _id: order._id,
                    orderNumber: order.orderNumber,
                    status: order.status,
                    driverName: order.driver ? order.driver.name : null
                });
            });
        });

        res.json(equipment.map((item) => ({
            ...item,
            currentOrder: orderByEquipment.get(String(item._id)) || null
        })));

    } catch (error) {
        res.status(500).json({
            message: "Unable to retrieve equipment."
        });
    }
};

const createEquipment = async (req, res) => {
    try {
        const body = req.body || {};
        const { data, errors } = readEquipment(body);

        const status = body.status || "Available";

        if (!MANUAL_STATUSES.includes(status)) {
            errors.push("New equipment must be Available or in Maintenance.");
        }

        if (errors.length > 0) {
            return validationResponse(res, errors);
        }

        if (await equipmentNumberTaken(data.equipmentNumber)) {
            return res.status(409).json({
                message: `Equipment number ${data.equipmentNumber} is already in use.`
            });
        }

        const item = await Equipment.create({ ...data, status });

        res.status(201).json({
            message: `Equipment ${item.equipmentNumber} was added successfully.`,
            equipment: item
        });

    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                message: "That equipment number is already in use."
            });
        }

        res.status(500).json({
            message: "Unable to add the equipment."
        });
    }
};

const updateEquipment = async (req, res) => {
    try {
        if (!isValidId(req.params.id)) {
            return res.status(404).json({
                message: "Equipment not found."
            });
        }

        const item = await Equipment.findById(req.params.id);

        if (!item) {
            return res.status(404).json({
                message: "Equipment not found."
            });
        }

        const { data, errors } = readEquipment(req.body || {});

        if (errors.length > 0) {
            return validationResponse(res, errors);
        }

        if (await equipmentNumberTaken(data.equipmentNumber, item._id)) {
            return res.status(409).json({
                message: `Equipment number ${data.equipmentNumber} is already in use.`
            });
        }

        if (data.equipmentType !== item.equipmentType) {
            const order = await findActiveOrderUsing(item._id);

            if (order) {
                return res.status(409).json({
                    message: inUseMessage(item, order, "changed to a different type")
                });
            }
        }

        item.set(data);

        await item.save();

        res.json({
            message: `Equipment ${item.equipmentNumber} was updated successfully.`,
            equipment: item
        });

    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                message: "That equipment number is already in use."
            });
        }

        res.status(500).json({
            message: "Unable to update the equipment."
        });
    }
};

const setEquipmentStatus = async (req, res) => {
    try {
        if (!isValidId(req.params.id)) {
            return res.status(404).json({
                message: "Equipment not found."
            });
        }

        const status = req.body ? req.body.status : undefined;

        if (!MANUAL_STATUSES.includes(status)) {
            return res.status(400).json({
                message: "Equipment can only be set to Available or Maintenance. Assigned is set from the Dispatch page."
            });
        }

        const item = await Equipment.findById(req.params.id);

        if (!item) {
            return res.status(404).json({
                message: "Equipment not found."
            });
        }

        const order = await findActiveOrderUsing(item._id);

        if (order) {
            return res.status(409).json({
                message: inUseMessage(item, order, `set to ${status}`)
            });
        }

        item.status = status;

        await item.save();

        res.json({
            message: `Equipment ${item.equipmentNumber} is now ${status === "Maintenance" ? "in maintenance" : "available"}.`,
            equipment: item
        });

    } catch (error) {
        res.status(500).json({
            message: "Unable to change the equipment status."
        });
    }
};

const setEquipmentActive = async (req, res) => {
    try {
        if (!isValidId(req.params.id)) {
            return res.status(404).json({
                message: "Equipment not found."
            });
        }

        const isActive = req.body ? req.body.isActive : undefined;

        if (typeof isActive !== "boolean") {
            return res.status(400).json({
                message: "Choose whether the equipment should be active."
            });
        }

        const item = await Equipment.findById(req.params.id);

        if (!item) {
            return res.status(404).json({
                message: "Equipment not found."
            });
        }

        if (!isActive) {
            const order = await findActiveOrderUsing(item._id);

            if (order) {
                return res.status(409).json({
                    message: inUseMessage(item, order, "deactivated")
                });
            }

            if (item.status === "Assigned") {
                item.status = "Available";
            }
        }

        item.isActive = isActive;

        await item.save();

        res.json({
            message: `Equipment ${item.equipmentNumber} was ${isActive ? "reactivated" : "deactivated"}.`,
            equipment: item
        });

    } catch (error) {
        res.status(500).json({
            message: "Unable to change the equipment record."
        });
    }
};

module.exports = {
    getEquipment,
    createEquipment,
    updateEquipment,
    setEquipmentStatus,
    setEquipmentActive
};
