const Order = require("../models/Order");
const Equipment = require("../models/Equipment");
const User = require("../models/User");

const {
    IN_PROGRESS_STATUSES,
    ACTIVE_STATUSES
} = require("../utils/validation");

const ORDER_STATUSES = Order.schema.path("status").enumValues;

const EQUIPMENT_TYPES = Equipment.schema.path("equipmentType").enumValues;

const EQUIPMENT_STATUSES = Equipment.schema.path("status").enumValues;

function parseReportDate(value) {
    if (value === undefined || value === "") {
        return { date: null, valid: true };
    }

    if (typeof value !== "string") {
        return { date: null, valid: false };
    }

    const date = new Date(value);

    return {
        date: Number.isNaN(date.getTime()) ? null : date,
        valid: !Number.isNaN(date.getTime())
    };
}

function percentage(part, whole) {
    return whole > 0 ? Math.round((part / whole) * 100) : 0;
}

const getReportSummary = async (req, res) => {
    try {
        const from = parseReportDate(req.query.from);
        const to = parseReportDate(req.query.to);

        if (!from.valid || !to.valid) {
            return res.status(400).json({
                message: "Enter valid report dates."
            });
        }

        if (from.date && to.date && from.date > to.date) {
            return res.status(400).json({
                message: "The start date must be on or before the end date."
            });
        }

        const filter = { isActive: true };

        if (from.date || to.date) {
            filter.pickupDate = {};

            if (from.date) {
                filter.pickupDate.$gte = from.date;
            }

            if (to.date) {
                filter.pickupDate.$lte = to.date;
            }
        }

        const [orders, drivers, equipment] = await Promise.all([
            Order.find(filter)
                .select("orderNumber customer driver status weight pickupDate deliveryDate")
                .populate("customer", "companyName")
                .populate("driver", "name")
                .sort({ deliveryDate: 1 })
                .lean(),
            User.find({ role: "driver", isActive: true })
                .select("name")
                .sort({ name: 1 })
                .lean(),
            Equipment.find({ isActive: true })
                .select("equipmentType status")
                .lean()
        ]);

        const byStatus = {};

        ORDER_STATUSES.forEach((status) => {
            byStatus[status] = 0;
        });

        orders.forEach((order) => {
            byStatus[order.status] += 1;
        });

        const total = orders.length;
        const delivered = byStatus.Delivered;
        const cancelled = byStatus.Cancelled;

        const inProgress = IN_PROGRESS_STATUSES.reduce(
            (sum, status) => sum + byStatus[status],
            0
        );

        const weightDelivered = orders
            .filter((order) => order.status === "Delivered")
            .reduce((sum, order) => sum + (order.weight || 0), 0);

        const now = new Date();

        const lateOrders = orders
            .filter((order) =>
                IN_PROGRESS_STATUSES.includes(order.status) &&
                order.deliveryDate &&
                new Date(order.deliveryDate) < now
            )
            .map((order) => ({
                _id: order._id,
                orderNumber: order.orderNumber,
                customerName: order.customer
                    ? order.customer.companyName
                    : "Unknown customer",
                driverName: order.driver ? order.driver.name : null,
                status: order.status,
                deliveryDate: order.deliveryDate
            }));

        const driverRows = new Map(
            drivers.map((driver) => [
                String(driver._id),
                {
                    name: driver.name,
                    active: 0,
                    delivered: 0,
                    total: 0
                }
            ])
        );

        const customerRows = new Map();

        orders.forEach((order) => {
            if (order.driver) {
                const key = String(order.driver._id);

                if (!driverRows.has(key)) {
                    driverRows.set(key, {
                        name: order.driver.name,
                        active: 0,
                        delivered: 0,
                        total: 0
                    });
                }

                const row = driverRows.get(key);

                row.total += 1;

                if (ACTIVE_STATUSES.includes(order.status)) {
                    row.active += 1;
                }

                if (order.status === "Delivered") {
                    row.delivered += 1;
                }
            }

            const customerKey = order.customer
                ? String(order.customer._id)
                : "unknown";

            if (!customerRows.has(customerKey)) {
                customerRows.set(customerKey, {
                    name: order.customer
                        ? order.customer.companyName
                        : "Unknown customer",
                    open: 0,
                    delivered: 0,
                    cancelled: 0,
                    total: 0
                });
            }

            const customerRow = customerRows.get(customerKey);

            customerRow.total += 1;

            if (IN_PROGRESS_STATUSES.includes(order.status)) {
                customerRow.open += 1;
            }

            if (order.status === "Delivered") {
                customerRow.delivered += 1;
            }

            if (order.status === "Cancelled") {
                customerRow.cancelled += 1;
            }
        });

        const equipmentByType = EQUIPMENT_TYPES.map((type) => {
            const row = { type, total: 0 };

            EQUIPMENT_STATUSES.forEach((status) => {
                row[status] = 0;
            });

            equipment
                .filter((item) => item.equipmentType === type)
                .forEach((item) => {
                    row.total += 1;
                    row[item.status] += 1;
                });

            return row;
        });

        const equipmentInUse = equipment.filter(
            (item) => item.status === "Assigned"
        ).length;

        res.json({
            generatedAt: now,
            range: {
                from: from.date,
                to: to.date
            },
            totals: {
                orders: total,
                inProgress,
                delivered,
                cancelled,
                late: lateOrders.length,
                completionRate: percentage(delivered, total - cancelled),
                weightDelivered
            },
            byStatus,
            drivers: [...driverRows.values()]
                .sort((a, b) =>
                    b.delivered - a.delivered ||
                    b.total - a.total ||
                    a.name.localeCompare(b.name)
                ),
            customers: [...customerRows.values()]
                .sort((a, b) =>
                    b.total - a.total ||
                    a.name.localeCompare(b.name)
                ),
            equipment: {
                total: equipment.length,
                inUse: equipmentInUse,
                utilization: percentage(equipmentInUse, equipment.length),
                byType: equipmentByType.filter((row) => row.total > 0)
            },
            lateOrders
        });

    } catch (error) {
        res.status(500).json({
            message: "Unable to build the report."
        });
    }
};

module.exports = {
    getReportSummary
};
