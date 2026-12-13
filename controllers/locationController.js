const Location = require("../models/Location");
const Customer = require("../models/Customer");
const Order = require("../models/Order");

const {
    IN_PROGRESS_STATUSES,
    isValidId,
    searchPattern,
    activeFilter,
    readText,
    readPhone,
    readProvince,
    readPostalCode,
    validationResponse
} = require("../utils/validation");

const LOCATION_TYPES = Location.schema.path("locationType").enumValues;

function readLocation(body) {
    const errors = [];

    const customer =
        body.customer === undefined ||
        body.customer === null ||
        body.customer === ""
            ? null
            : body.customer;

    if (customer !== null && !isValidId(customer)) {
        errors.push("Select a valid customer.");
    }

    const locationType = body.locationType || "Both";

    if (!LOCATION_TYPES.includes(locationType)) {
        errors.push("Select a valid location type.");
    }

    const data = {
        locationName: readText(
            body,
            "locationName",
            { label: "Location name", max: 100, required: true },
            errors
        ),
        customer,
        locationType,
        street: readText(
            body,
            "street",
            { label: "Street", max: 150, required: true },
            errors
        ),
        city: readText(
            body,
            "city",
            { label: "City", max: 100, required: true },
            errors
        ),
        province: readProvince(body, "province", true, errors),
        postalCode: readPostalCode(body, "postalCode", true, errors),
        country: "Canada",
        contactName: readText(
            body,
            "contactName",
            { label: "Contact name", max: 100 },
            errors
        ),
        phone: readPhone(body, "phone", errors),
        instructions: readText(
            body,
            "instructions",
            { label: "Instructions", max: 300 },
            errors
        )
    };

    return { data, errors };
}

async function findOpenOrdersUsing(locationId) {
    return Order.find({
        isActive: true,
        status: { $in: IN_PROGRESS_STATUSES },
        $or: [
            { pickupLocation: locationId },
            { deliveryLocation: locationId }
        ]
    }).select("orderNumber pickupLocation deliveryLocation");
}

const getLocations = async (req, res) => {
    try {
        const filter = activeFilter(req.query.status);

        if (!filter) {
            return res.status(400).json({
                message: "Invalid location status filter."
            });
        }

        const { customer, type } = req.query;

        if (customer === "none") {
            filter.customer = null;
        } else if (customer !== undefined && customer !== "") {
            if (!isValidId(customer)) {
                return res.status(400).json({
                    message: "Invalid customer filter."
                });
            }

            filter.customer = customer;
        }

        if (type !== undefined && type !== "") {
            if (!LOCATION_TYPES.includes(type)) {
                return res.status(400).json({
                    message: "Invalid location type filter."
                });
            }

            filter.locationType = type;
        }

        const pattern = searchPattern(req.query.search);

        if (pattern) {
            filter.$or = [
                { locationName: pattern },
                { street: pattern },
                { city: pattern },
                { postalCode: pattern },
                { contactName: pattern }
            ];
        }

        const locations = await Location.find(filter)
            .populate("customer", "companyName isActive")
            .sort({ locationName: 1 })
            .lean();

        const locationIds = locations.map((location) => location._id);

        const openOrders = await Order.find({
            isActive: true,
            status: { $in: IN_PROGRESS_STATUSES },
            $or: [
                { pickupLocation: { $in: locationIds } },
                { deliveryLocation: { $in: locationIds } }
            ]
        }).select("pickupLocation deliveryLocation").lean();

        const openCounts = new Map();

        openOrders.forEach((order) => {
            new Set([
                String(order.pickupLocation),
                String(order.deliveryLocation)
            ]).forEach((id) => {
                openCounts.set(id, (openCounts.get(id) || 0) + 1);
            });
        });

        res.json(locations.map((location) => ({
            ...location,
            openOrderCount: openCounts.get(String(location._id)) || 0
        })));

    } catch (error) {
        res.status(500).json({
            message: "Unable to retrieve locations."
        });
    }
};

const createLocation = async (req, res) => {
    try {
        const { data, errors } = readLocation(req.body || {});

        if (errors.length > 0) {
            return validationResponse(res, errors);
        }

        if (data.customer) {
            const customer = await Customer.findOne({
                _id: data.customer,
                isActive: true
            });

            if (!customer) {
                return res.status(400).json({
                    message: "The selected customer is not active."
                });
            }
        }

        const location = await Location.create(data);

        res.status(201).json({
            message: `Location ${location.locationName} was added successfully.`,
            location
        });

    } catch (error) {
        res.status(500).json({
            message: "Unable to add the location."
        });
    }
};

const updateLocation = async (req, res) => {
    try {
        if (!isValidId(req.params.id)) {
            return res.status(404).json({
                message: "Location not found."
            });
        }

        const location = await Location.findById(req.params.id);

        if (!location) {
            return res.status(404).json({
                message: "Location not found."
            });
        }

        const { data, errors } = readLocation(req.body || {});

        if (errors.length > 0) {
            return validationResponse(res, errors);
        }

        const currentCustomer =
            location.customer ? String(location.customer) : null;

        const customerChanged = currentCustomer !== data.customer;

        if (data.customer && customerChanged) {
            const customer = await Customer.findOne({
                _id: data.customer,
                isActive: true
            });

            if (!customer) {
                return res.status(400).json({
                    message: "The selected customer is not active."
                });
            }
        }

        const openOrders = await findOpenOrdersUsing(location._id);

        if (openOrders.length > 0) {
            if (customerChanged) {
                return res.status(409).json({
                    message: `This location is used by open order ${openOrders[0].orderNumber}, so its customer cannot be changed.`
                });
            }

            const usedAsPickup = openOrders.find((order) =>
                String(order.pickupLocation) === String(location._id)
            );

            const usedAsDelivery = openOrders.find((order) =>
                String(order.deliveryLocation) === String(location._id)
            );

            if (data.locationType === "Delivery" && usedAsPickup) {
                return res.status(409).json({
                    message: `This location is the pickup for open order ${usedAsPickup.orderNumber}, so it cannot be changed to delivery only.`
                });
            }

            if (data.locationType === "Pickup" && usedAsDelivery) {
                return res.status(409).json({
                    message: `This location is the delivery for open order ${usedAsDelivery.orderNumber}, so it cannot be changed to pickup only.`
                });
            }
        }

        location.set(data);

        await location.save();

        res.json({
            message: `Location ${location.locationName} was updated successfully.`,
            location
        });

    } catch (error) {
        res.status(500).json({
            message: "Unable to update the location."
        });
    }
};

const setLocationActive = async (req, res) => {
    try {
        if (!isValidId(req.params.id)) {
            return res.status(404).json({
                message: "Location not found."
            });
        }

        const isActive = req.body ? req.body.isActive : undefined;

        if (typeof isActive !== "boolean") {
            return res.status(400).json({
                message: "Choose whether the location should be active."
            });
        }

        const location = await Location.findById(req.params.id);

        if (!location) {
            return res.status(404).json({
                message: "Location not found."
            });
        }

        if (!isActive) {
            const openOrders = await findOpenOrdersUsing(location._id);

            if (openOrders.length > 0) {
                return res.status(409).json({
                    message: `${location.locationName} is used by ${openOrders.length} open order(s). Deliver or cancel them before deactivating this location.`
                });
            }
        } else if (location.customer) {
            const customer = await Customer.findOne({
                _id: location.customer,
                isActive: true
            });

            if (!customer) {
                return res.status(409).json({
                    message: "Reactivate this location's customer first."
                });
            }
        }

        location.isActive = isActive;

        await location.save();

        res.json({
            message: `Location ${location.locationName} was ${isActive ? "reactivated" : "deactivated"}.`,
            location
        });

    } catch (error) {
        res.status(500).json({
            message: "Unable to change the location status."
        });
    }
};

module.exports = {
    getLocations,
    createLocation,
    updateLocation,
    setLocationActive
};
