
const User = require("../models/User");

// Get all registered users
const getUsers = async (req, res) => {
    try {
        const users = await User.find()
            .select("name email role isActive createdAt")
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

module.exports = {
    getUsers,
    approveUser
};
