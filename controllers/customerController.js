const Customer = require("../models/Customer");
const Location = require("../models/Location");
const Order = require("../models/Order");

const {
    IN_PROGRESS_STATUSES,
    isValidId,
    searchPattern,
    exactNamePattern,
    activeFilter,
    readText,
    readEmail,
    readPhone,
    readProvince,
    readPostalCode,
    validationResponse
} = require("../utils/validation");

function readCustomer(body) {
    const errors = [];

    const data = {
        companyName: readText(
            body,
            "companyName",
            { label: "Company name", max: 100, required: true },
            errors
        ),
        contactName: readText(
            body,
            "contactName",
            { label: "Contact name", max: 100, required: true },
            errors
        ),
        email: readEmail(body, "email", errors),
        phone: readPhone(body, "phone", errors),
        address: {
            street: readText(
                body,
                "street",
                { label: "Street", max: 150 },
                errors
            ),
            city: readText(
                body,
                "city",
                { label: "City", max: 100 },
                errors
            ),
            province: readProvince(body, "province", false, errors),
            postalCode: readPostalCode(body, "postalCode", false, errors),
            country: "Canada"
        }
    };

    return { data, errors };
}

async function findDuplicateCustomer(companyName, excludeId) {
    const filter = { companyName: exactNamePattern(companyName) };

    if (excludeId) {
        filter._id = { $ne: excludeId };
    }

    return Customer.findOne(filter).select("companyName isActive");
}

function duplicateMessage(customer) {
    return customer.isActive
        ? `A customer named ${customer.companyName} already exists.`
        : `A customer named ${customer.companyName} already exists but is inactive. Reactivate it instead.`;
}

const getCustomers = async (req, res) => {
    try {
        const filter = activeFilter(req.query.status);

        if (!filter) {
            return res.status(400).json({
                message: "Invalid customer status filter."
            });
        }

        const pattern = searchPattern(req.query.search);

        if (pattern) {
            filter.$or = [
                { companyName: pattern },
                { contactName: pattern },
                { email: pattern },
                { phone: pattern },
                { "address.city": pattern }
            ];
        }

        const customers = await Customer.find(filter)
            .sort({ companyName: 1 })
            .lean();

        const customerIds = customers.map((customer) => customer._id);

        const [locationCounts, orderCounts] = await Promise.all([
            Location.aggregate([
                {
                    $match: {
                        customer: { $in: customerIds },
                        isActive: true
                    }
                },
                {
                    $group: { _id: "$customer", count: { $sum: 1 } }
                }
            ]),
            Order.aggregate([
                {
                    $match: {
                        customer: { $in: customerIds },
                        isActive: true
                    }
                },
                {
                    $group: {
                        _id: "$customer",
                        total: { $sum: 1 },
                        open: {
                            $sum: {
                                $cond: [
                                    { $in: ["$status", IN_PROGRESS_STATUSES] },
                                    1,
                                    0
                                ]
                            }
                        }
                    }
                }
            ])
        ]);

        const locationsByCustomer = new Map(
            locationCounts.map((item) => [String(item._id), item.count])
        );

        const ordersByCustomer = new Map(
            orderCounts.map((item) => [String(item._id), item])
        );

        res.json(customers.map((customer) => {
            const orders = ordersByCustomer.get(String(customer._id));

            return {
                ...customer,
                locationCount:
                    locationsByCustomer.get(String(customer._id)) || 0,
                orderCount: orders ? orders.total : 0,
                openOrderCount: orders ? orders.open : 0
            };
        }));

    } catch (error) {
        res.status(500).json({
            message: "Unable to retrieve customers."
        });
    }
};

const createCustomer = async (req, res) => {
    try {
        const { data, errors } = readCustomer(req.body || {});

        if (errors.length > 0) {
            return validationResponse(res, errors);
        }

        const duplicate = await findDuplicateCustomer(data.companyName);

        if (duplicate) {
            return res.status(409).json({
                message: duplicateMessage(duplicate)
            });
        }

        const customer = await Customer.create(data);

        res.status(201).json({
            message: `Customer ${customer.companyName} was added successfully.`,
            customer
        });

    } catch (error) {
        res.status(500).json({
            message: "Unable to add the customer."
        });
    }
};

const updateCustomer = async (req, res) => {
    try {
        if (!isValidId(req.params.id)) {
            return res.status(404).json({
                message: "Customer not found."
            });
        }

        const customer = await Customer.findById(req.params.id);

        if (!customer) {
            return res.status(404).json({
                message: "Customer not found."
            });
        }

        const { data, errors } = readCustomer(req.body || {});

        if (errors.length > 0) {
            return validationResponse(res, errors);
        }

        const duplicate = await findDuplicateCustomer(
            data.companyName,
            customer._id
        );

        if (duplicate) {
            return res.status(409).json({
                message: duplicateMessage(duplicate)
            });
        }

        customer.set(data);

        await customer.save();

        res.json({
            message: `Customer ${customer.companyName} was updated successfully.`,
            customer
        });

    } catch (error) {
        res.status(500).json({
            message: "Unable to update the customer."
        });
    }
};

const setCustomerActive = async (req, res) => {
    try {
        if (!isValidId(req.params.id)) {
            return res.status(404).json({
                message: "Customer not found."
            });
        }

        const isActive = req.body ? req.body.isActive : undefined;

        if (typeof isActive !== "boolean") {
            return res.status(400).json({
                message: "Choose whether the customer should be active."
            });
        }

        const customer = await Customer.findById(req.params.id);

        if (!customer) {
            return res.status(404).json({
                message: "Customer not found."
            });
        }

        if (!isActive) {
            const openOrders = await Order.countDocuments({
                customer: customer._id,
                isActive: true,
                status: { $in: IN_PROGRESS_STATUSES }
            });

            if (openOrders > 0) {
                return res.status(409).json({
                    message: `${customer.companyName} has ${openOrders} open order(s). Deliver or cancel them before deactivating this customer.`
                });
            }
        } else {
            const duplicate = await Customer.findOne({
                _id: { $ne: customer._id },
                isActive: true,
                companyName: exactNamePattern(customer.companyName)
            });

            if (duplicate) {
                return res.status(409).json({
                    message: `Another active customer is already named ${customer.companyName}.`
                });
            }
        }

        customer.isActive = isActive;

        await customer.save();

        res.json({
            message: `Customer ${customer.companyName} was ${isActive ? "reactivated" : "deactivated"}.`,
            customer
        });

    } catch (error) {
        res.status(500).json({
            message: "Unable to change the customer status."
        });
    }
};

module.exports = {
    getCustomers,
    createCustomer,
    updateCustomer,
    setCustomerActive
};
