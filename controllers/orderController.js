
const Order = require("../models/Order");
const Customer = require("../models/Customer");
const Location = require("../models/Location");
const Equipment = require("../models/Equipment");
const User = require("../models/User");

const ORDER_STATUSES = Order.schema.path("status").enumValues;

const OPEN_STATUSES = ["Pending"];

const ACTIVE_STATUSES = ["Assigned", "Picked Up", "In Transit"];

const CLOSED_STATUSES = ["Delivered", "Cancelled"];

const DRIVER_NEXT_STATUS = {
    "Assigned": "Picked Up",
    "Picked Up": "In Transit",
    "In Transit": "Delivered"
};

const ORDER_POPULATE = [
    {
        path: "customer",
        select: "companyName contactName phone"
    },
    {
        path: "pickupLocation",
        select: "locationName street city province postalCode instructions"
    },
    {
        path: "deliveryLocation",
        select: "locationName street city province postalCode instructions"
    },
    {
        path: "driver",
        select: "name email"
    },
    {
        path: "dispatcher",
        select: "name email"
    },
    {
        path: "equipment",
        select: "equipmentNumber equipmentType status"
    }
];

function isValidId(value) {
    return typeof value === "string" &&
        /^[a-f\d]{24}$/i.test(value);
}

function escapeRegex(text) {
    return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function visibleOrdersFilter(user) {
    const filter = { isActive: true };

    if (user.role === "driver") {
        filter.driver = user._id;
    }

    return filter;
}

function parseDate(value) {
    if (value === undefined || value === null || value === "") {
        return null;
    }

    const date = new Date(value);

    return Number.isNaN(date.getTime()) ? null : date;
}

async function findPopulatedOrder(orderId) {
    return Order.findById(orderId).populate(ORDER_POPULATE);
}

async function validateOrderDetails(body) {
    const errors = [];

    const customer = body.customer;
    const pickupLocation = body.pickupLocation;
    const deliveryLocation = body.deliveryLocation;

    const shipmentDescription =
        typeof body.shipmentDescription === "string"
            ? body.shipmentDescription.trim()
            : "";

    const notes =
        typeof body.notes === "string"
            ? body.notes.trim()
            : "";

    const pickupDate = parseDate(body.pickupDate);
    const deliveryDate = parseDate(body.deliveryDate);

    if (!isValidId(customer)) {
        errors.push("Select a customer.");
    }

    if (!isValidId(pickupLocation)) {
        errors.push("Select a pickup location.");
    }

    if (!isValidId(deliveryLocation)) {
        errors.push("Select a delivery location.");
    }

    if (
        isValidId(pickupLocation) &&
        pickupLocation === deliveryLocation
    ) {
        errors.push(
            "Pickup and delivery locations must be different."
        );
    }

    if (!shipmentDescription) {
        errors.push("Enter a shipment description.");
    } else if (shipmentDescription.length > 200) {
        errors.push(
            "Shipment description must be 200 characters or fewer."
        );
    }

    if (notes.length > 500) {
        errors.push("Notes must be 500 characters or fewer.");
    }

    if (!pickupDate) {
        errors.push("Enter a valid pickup date and time.");
    }

    if (!deliveryDate) {
        errors.push("Enter a valid delivery date and time.");
    }

    if (
        pickupDate &&
        deliveryDate &&
        deliveryDate < pickupDate
    ) {
        errors.push(
            "Delivery date cannot be earlier than the pickup date."
        );
    }

    let weight;

    if (
        body.weight !== undefined &&
        body.weight !== null &&
        body.weight !== ""
    ) {
        weight = Number(body.weight);

        if (!Number.isFinite(weight) || weight < 0) {
            errors.push("Weight must be zero or a positive number.");
        }
    }

    if (errors.length > 0) {
        return { errors };
    }

    const [customerRecord, pickupRecord, deliveryRecord] =
        await Promise.all([
            Customer.findOne({ _id: customer, isActive: true }),
            Location.findOne({ _id: pickupLocation, isActive: true }),
            Location.findOne({ _id: deliveryLocation, isActive: true })
        ]);

    if (!customerRecord) {
        errors.push("The selected customer was not found.");
    }

    if (!pickupRecord) {
        errors.push("The selected pickup location was not found.");
    } else if (pickupRecord.locationType === "Delivery") {
        errors.push(
            "The selected pickup location only accepts deliveries."
        );
    }

    if (!deliveryRecord) {
        errors.push("The selected delivery location was not found.");
    } else if (deliveryRecord.locationType === "Pickup") {
        errors.push(
            "The selected delivery location is for pickups only."
        );
    }

    return {
        errors,
        values: {
            customer,
            pickupLocation,
            deliveryLocation,
            pickupDate,
            deliveryDate,
            shipmentDescription,
            weight,
            notes
        }
    };
}

async function generateOrderNumber() {
    const orders = await Order.find({
        orderNumber: /^ORD-\d+$/
    }).select("orderNumber");

    const highest = orders.reduce((max, order) => {
        const value = Number(order.orderNumber.slice(4));
        return value > max ? value : max;
    }, 0);

    return `ORD-${String(highest + 1).padStart(4, "0")}`;
}

async function releaseEquipment(equipmentIds, orderId) {
    const ids = equipmentIds.map(String);

    if (ids.length === 0) {
        return;
    }

    const ordersStillUsing = await Order.find({
        _id: { $ne: orderId },
        isActive: true,
        status: { $in: ACTIVE_STATUSES },
        equipment: { $in: ids }
    }).select("equipment");

    const inUse = new Set(
        ordersStillUsing.flatMap((order) =>
            order.equipment.map(String)
        )
    );

    const freeIds = ids.filter((id) => !inUse.has(id));

    if (freeIds.length > 0) {
        await Equipment.updateMany(
            { _id: { $in: freeIds }, status: "Assigned" },
            { status: "Available" }
        );
    }
}

const getOrders = async (req, res) => {
    try {
        const filter = visibleOrdersFilter(req.user);

        const status = req.query.status;
        const search = req.query.search;

        if (status !== undefined && status !== "") {
            if (
                typeof status !== "string" ||
                !ORDER_STATUSES.includes(status)
            ) {
                return res.status(400).json({
                    message: "Invalid order status filter."
                });
            }

            filter.status = status;
        }

        if (typeof search === "string" && search.trim()) {
            const pattern = new RegExp(
                escapeRegex(search.trim().slice(0, 100)),
                "i"
            );

            const customers = await Customer.find({
                $or: [
                    { companyName: pattern },
                    { contactName: pattern }
                ]
            }).select("_id");

            filter.$or = [
                { orderNumber: pattern },
                { shipmentDescription: pattern },
                {
                    customer: {
                        $in: customers.map((customer) => customer._id)
                    }
                }
            ];
        }

        const orders = await Order.find(filter)
            .populate(ORDER_POPULATE)
            .sort({ pickupDate: 1, orderNumber: 1 });

        res.json(orders);

    } catch (error) {
        res.status(500).json({
            message: "Unable to retrieve orders."
        });
    }
};

const getOrderById = async (req, res) => {
    try {
        if (!isValidId(req.params.id)) {
            return res.status(404).json({
                message: "Order not found."
            });
        }

        const order = await Order.findOne({
            _id: req.params.id,
            ...visibleOrdersFilter(req.user)
        }).populate(ORDER_POPULATE);

        if (!order) {
            return res.status(404).json({
                message: "Order not found."
            });
        }

        res.json(order);

    } catch (error) {
        res.status(500).json({
            message: "Unable to retrieve the order."
        });
    }
};

const getOrderStats = async (req, res) => {
    try {
        const grouped = await Order.aggregate([
            { $match: visibleOrdersFilter(req.user) },
            { $group: { _id: "$status", count: { $sum: 1 } } }
        ]);

        const byStatus = {};

        ORDER_STATUSES.forEach((status) => {
            byStatus[status] = 0;
        });

        grouped.forEach((group) => {
            byStatus[group._id] = group.count;
        });

        const countOf = (statuses) =>
            statuses.reduce(
                (total, status) => total + (byStatus[status] || 0),
                0
            );

        const stats = {
            open: countOf(OPEN_STATUSES),
            active: countOf(ACTIVE_STATUSES),
            completed: countOf(["Delivered"]),
            cancelled: countOf(["Cancelled"]),
            total: countOf(ORDER_STATUSES),
            byStatus
        };

        if (req.user.role !== "driver") {
            const [available, total] = await Promise.all([
                Equipment.countDocuments({
                    isActive: true,
                    status: "Available"
                }),
                Equipment.countDocuments({ isActive: true })
            ]);

            stats.equipment = { available, total };
        }

        res.json(stats);

    } catch (error) {
        res.status(500).json({
            message: "Unable to retrieve order statistics."
        });
    }
};

const getOrderOptions = async (req, res) => {
    try {
        const [
            customers,
            locations,
            drivers,
            equipment,
            activeOrders
        ] = await Promise.all([
            Customer.find({ isActive: true })
                .select("companyName contactName")
                .sort({ companyName: 1 }),

            Location.find({ isActive: true })
                .select("locationName customer locationType street city province")
                .sort({ locationName: 1 }),

            User.find({ role: "driver", isActive: true })
                .select("name email")
                .sort({ name: 1 }),

            Equipment.find({ isActive: true })
                .select("equipmentNumber equipmentType status")
                .sort({ equipmentNumber: 1 }),

            Order.find({
                isActive: true,
                status: { $in: ACTIVE_STATUSES }
            }).select("orderNumber driver equipment")
        ]);

        const driverWorkload = {};
        const equipmentInUse = {};

        activeOrders.forEach((order) => {
            if (order.driver) {
                const driverId = String(order.driver);
                driverWorkload[driverId] =
                    (driverWorkload[driverId] || 0) + 1;
            }

            order.equipment.forEach((item) => {
                equipmentInUse[String(item)] = {
                    orderId: String(order._id),
                    orderNumber: order.orderNumber
                };
            });
        });

        res.json({
            customers,
            locations,

            drivers: drivers.map((driver) => ({
                _id: driver._id,
                name: driver.name,
                email: driver.email,
                activeOrders: driverWorkload[String(driver._id)] || 0
            })),

            equipment: equipment.map((item) => ({
                _id: item._id,
                equipmentNumber: item.equipmentNumber,
                equipmentType: item.equipmentType,
                status: item.status,
                inUseBy: equipmentInUse[String(item._id)] || null
            }))
        });

    } catch (error) {
        res.status(500).json({
            message: "Unable to retrieve order form options."
        });
    }
};

const createOrder = async (req, res) => {
    try {
        const { errors, values } =
            await validateOrderDetails(req.body || {});

        if (errors.length > 0) {
            return res.status(400).json({
                message: errors.join(" "),
                errors
            });
        }

        let order = null;

        for (let attempt = 0; attempt < 3 && !order; attempt++) {
            try {
                order = await Order.create({
                    ...values,
                    orderNumber: await generateOrderNumber(),
                    status: "Pending"
                });
            } catch (error) {
                if (error.code !== 11000) {
                    throw error;
                }
            }
        }

        if (!order) {
            return res.status(409).json({
                message: "Unable to create a unique order number. Please try again."
            });
        }

        res.status(201).json({
            message: `Order ${order.orderNumber} was created successfully.`,
            order: await findPopulatedOrder(order._id)
        });

    } catch (error) {
        res.status(500).json({
            message: "Unable to create the order."
        });
    }
};

const updateOrder = async (req, res) => {
    try {
        if (!isValidId(req.params.id)) {
            return res.status(404).json({
                message: "Order not found."
            });
        }

        const order = await Order.findOne({
            _id: req.params.id,
            isActive: true
        });

        if (!order) {
            return res.status(404).json({
                message: "Order not found."
            });
        }

        if (CLOSED_STATUSES.includes(order.status)) {
            return res.status(409).json({
                message: `Order ${order.orderNumber} is ${order.status} and can no longer be edited.`
            });
        }

        const { errors, values } =
            await validateOrderDetails(req.body || {});

        if (errors.length > 0) {
            return res.status(400).json({
                message: errors.join(" "),
                errors
            });
        }

        order.customer = values.customer;
        order.pickupLocation = values.pickupLocation;
        order.deliveryLocation = values.deliveryLocation;
        order.pickupDate = values.pickupDate;
        order.deliveryDate = values.deliveryDate;
        order.shipmentDescription = values.shipmentDescription;
        order.weight = values.weight;
        order.notes = values.notes;

        await order.save();

        res.json({
            message: `Order ${order.orderNumber} was updated successfully.`,
            order: await findPopulatedOrder(order._id)
        });

    } catch (error) {
        res.status(500).json({
            message: "Unable to update the order."
        });
    }
};

const assignOrder = async (req, res) => {
    try {
        if (!isValidId(req.params.id)) {
            return res.status(404).json({
                message: "Order not found."
            });
        }

        const order = await Order.findOne({
            _id: req.params.id,
            isActive: true
        });

        if (!order) {
            return res.status(404).json({
                message: "Order not found."
            });
        }

        if (!["Pending", "Assigned"].includes(order.status)) {
            return res.status(409).json({
                message: `Order ${order.orderNumber} is ${order.status}. Only pending or assigned orders can be assigned.`
            });
        }

        const body = req.body || {};

        if (!isValidId(body.driver)) {
            return res.status(400).json({
                message: "Select a driver."
            });
        }

        const driver = await User.findOne({
            _id: body.driver,
            role: "driver",
            isActive: true
        });

        if (!driver) {
            return res.status(400).json({
                message: "The selected driver is not an active driver."
            });
        }

        const requested =
            Array.isArray(body.equipment) ? body.equipment : [];

        const equipmentIds = [...new Set(requested)];

        if (
            equipmentIds.length > 3 ||
            !equipmentIds.every(isValidId)
        ) {
            return res.status(400).json({
                message: "Select up to three valid pieces of equipment."
            });
        }

        const equipment = await Equipment.find({
            _id: { $in: equipmentIds },
            isActive: true
        });

        if (equipment.length !== equipmentIds.length) {
            return res.status(400).json({
                message: "The selected equipment was not found."
            });
        }

        const inMaintenance = equipment.find(
            (item) => item.status === "Maintenance"
        );

        if (inMaintenance) {
            return res.status(400).json({
                message: `${inMaintenance.equipmentNumber} is in maintenance and cannot be assigned.`
            });
        }

        const conflict = await Order.findOne({
            _id: { $ne: order._id },
            isActive: true,
            status: { $in: ACTIVE_STATUSES },
            equipment: { $in: equipmentIds }
        }).select("orderNumber");

        if (conflict) {
            return res.status(409).json({
                message: `The selected equipment is already in use on order ${conflict.orderNumber}.`
            });
        }

        const previousEquipment = order.equipment.map(String);
        const isReassignment = order.status === "Assigned";

        order.driver = driver._id;
        order.dispatcher = req.user._id;
        order.equipment = equipmentIds;
        order.status = "Assigned";

        await order.save();

        if (equipmentIds.length > 0) {
            await Equipment.updateMany(
                { _id: { $in: equipmentIds } },
                { status: "Assigned" }
            );
        }

        await releaseEquipment(
            previousEquipment.filter(
                (id) => !equipmentIds.includes(id)
            ),
            order._id
        );

        res.json({
            message: isReassignment
                ? `Order ${order.orderNumber} was reassigned to ${driver.name}.`
                : `Order ${order.orderNumber} was assigned to ${driver.name}.`,
            order: await findPopulatedOrder(order._id)
        });

    } catch (error) {
        res.status(500).json({
            message: "Unable to assign the order."
        });
    }
};

const updateOrderStatus = async (req, res) => {
    try {
        if (!isValidId(req.params.id)) {
            return res.status(404).json({
                message: "Order not found."
            });
        }

        const order = await Order.findOne({
            _id: req.params.id,
            ...visibleOrdersFilter(req.user)
        });

        if (!order) {
            return res.status(404).json({
                message: "Order not found."
            });
        }

        const status = (req.body || {}).status;

        if (req.user.role === "driver") {
            const nextStatus = DRIVER_NEXT_STATUS[order.status];

            if (!nextStatus) {
                return res.status(409).json({
                    message: `Order ${order.orderNumber} is ${order.status} and cannot be updated.`
                });
            }

            if (status !== nextStatus) {
                return res.status(400).json({
                    message: `The next status for order ${order.orderNumber} is ${nextStatus}.`
                });
            }

        } else {
            if (status !== "Cancelled") {
                return res.status(400).json({
                    message: "Delivery progress is updated by the assigned driver. Dispatchers can only cancel orders."
                });
            }

            if (!["Pending", "Assigned"].includes(order.status)) {
                return res.status(409).json({
                    message: `Order ${order.orderNumber} is ${order.status} and cannot be cancelled.`
                });
            }
        }

        order.status = status;

        await order.save();

        if (CLOSED_STATUSES.includes(status)) {
            await releaseEquipment(order.equipment, order._id);
        }

        res.json({
            message: `Order ${order.orderNumber} is now ${status}.`,
            order: await findPopulatedOrder(order._id)
        });

    } catch (error) {
        res.status(500).json({
            message: "Unable to update the order status."
        });
    }
};

module.exports = {
    getOrders,
    getOrderById,
    getOrderStats,
    getOrderOptions,
    createOrder,
    updateOrder,
    assignOrder,
    updateOrderStatus
};
