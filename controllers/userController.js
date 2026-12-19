
const bcrypt = require("bcryptjs");
const User = require("../models/User");
const Order = require("../models/Order");

const {
    ACTIVE_STATUSES,
    isValidId,
    readText,
    readEmail,
    validationResponse
} = require("../utils/validation");

const USER_ROLES = User.schema.path("role").enumValues;

function readAccount(body) {
    const errors = [];

    const data = {
        name: readText(
            body,
            "name",
            { label: "Name", max: 100, required: true },
            errors
        ),
        email: readEmail(body, "email", errors),
        role: body.role
    };

    if (!data.email && errors.every((error) => !error.startsWith("Email"))) {
        errors.push("Email is required.");
    }

    if (!USER_ROLES.includes(data.role)) {
        errors.push("Select a valid role.");
    }

    return { data, errors };
}

function accountSummary(user) {
    return {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        isActive: user.isActive,
        deactivatedAt: user.deactivatedAt
    };
}

async function countActiveDeliveries(userId) {
    return Order.countDocuments({
        driver: userId,
        isActive: true,
        status: { $in: ACTIVE_STATUSES }
    });
}

function activeDeliveriesMessage(user, count, action) {
    const orders = count === 1 ? "1 active order" : `${count} active orders`;

    return `${user.name} has ${orders}. Reassign or complete them before ${action}.`;
}

// Get all registered users
const getUsers = async (req, res) => {
    try {
        const users = await User.find()
            .select("name email role isActive deactivatedAt createdAt")
            .sort({ createdAt: -1 });

        res.json(users);

    } catch (error) {
        res.status(500).json({
            message: "Unable to retrieve users."
        });
    }
};

// Approve a registered user
const approveUser = async (req, res) => {
    try {
        const user = await User.findById(req.params.id);

        if (!user) {
            return res.status(404).json({
                message: "User not found."
            });
        }

        user.isActive = true;
        user.deactivatedAt = null;

        await user.save();

        res.json({
            message: "User account approved successfully.",
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                isActive: user.isActive
            }
        });

    } catch (error) {
        res.status(500).json({
            message: "Unable to approve user."
        });
    }
};

const createUser = async (req, res) => {
    try {
        const body = req.body || {};
        const { data, errors } = readAccount(body);
        const password = body.password;

        if (
            typeof password !== "string" ||
            password.length < 8 ||
            Buffer.byteLength(password, "utf8") > 72
        ) {
            errors.push("Password must be at least 8 characters.");
        }

        if (errors.length > 0) {
            return validationResponse(res, errors);
        }

        if (await User.exists({ email: data.email })) {
            return res.status(409).json({
                message: "Email is already registered."
            });
        }

        const user = await User.create({
            ...data,
            password: await bcrypt.hash(password, 12),
            isActive: true
        });

        res.status(201).json({
            message: `The ${user.role} account for ${user.name} was created.`,
            user: accountSummary(user)
        });

    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                message: "Email is already registered."
            });
        }

        res.status(500).json({
            message: "Unable to create the user account."
        });
    }
};

const updateUser = async (req, res) => {
    try {
        const user = isValidId(req.params.id)
            ? await User.findById(req.params.id)
            : null;

        if (!user) {
            return res.status(404).json({
                message: "User not found."
            });
        }

        const { data, errors } = readAccount(req.body || {});

        if (errors.length > 0) {
            return validationResponse(res, errors);
        }

        if (data.role !== user.role) {
            if (user._id.equals(req.user._id)) {
                return res.status(409).json({
                    message: "You cannot change your own role."
                });
            }

            const activeDeliveries = await countActiveDeliveries(user._id);

            if (activeDeliveries > 0) {
                return res.status(409).json({
                    message: activeDeliveriesMessage(
                        user,
                        activeDeliveries,
                        "changing this role"
                    )
                });
            }
        }

        const emailTaken = await User.exists({
            _id: { $ne: user._id },
            email: data.email
        });

        if (emailTaken) {
            return res.status(409).json({
                message: "Email is already registered."
            });
        }

        user.set(data);

        await user.save();

        res.json({
            message: `The account for ${user.name} was updated.`,
            user: accountSummary(user)
        });

    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                message: "Email is already registered."
            });
        }

        res.status(500).json({
            message: "Unable to update the user account."
        });
    }
};

const setUserActive = async (req, res) => {
    try {
        const isActive = req.body ? req.body.isActive : undefined;

        if (typeof isActive !== "boolean") {
            return res.status(400).json({
                message: "Choose whether the account should be active."
            });
        }

        const user = isValidId(req.params.id)
            ? await User.findById(req.params.id)
            : null;

        if (!user) {
            return res.status(404).json({
                message: "User not found."
            });
        }

        if (!isActive) {
            if (user._id.equals(req.user._id)) {
                return res.status(409).json({
                    message: "You cannot deactivate your own account."
                });
            }

            const activeDeliveries = await countActiveDeliveries(user._id);

            if (activeDeliveries > 0) {
                return res.status(409).json({
                    message: activeDeliveriesMessage(
                        user,
                        activeDeliveries,
                        "deactivating this account"
                    )
                });
            }
        }

        user.isActive = isActive;
        user.deactivatedAt = isActive ? null : new Date();

        await user.save();

        res.json({
            message: `The account for ${user.name} was ${isActive ? "reactivated" : "deactivated"}.`,
            user: accountSummary(user)
        });

    } catch (error) {
        res.status(500).json({
            message: "Unable to change the account status."
        });
    }
};

module.exports = {
    getUsers,
    approveUser,
    createUser,
    updateUser,
    setUserActive
};
