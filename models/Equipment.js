const mongoose = require("mongoose");

const equipmentSchema = new mongoose.Schema(
    {
        equipmentNumber: {
            type: String,
            required: true,
            unique: true,
            trim: true
        },

        equipmentType: {
            type: String,
            enum: ["Truck", "Trailer", "Van"],
            required: true
        },

        make: String,
        model: String,
        year: Number,
        licensePlate: String,

        status: {
            type: String,
            enum: ["Available", "Assigned", "Maintenance"],
            default: "Available"
        },

        notes: String,

        isActive: {
            type: Boolean,
            default: true
        }
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model("Equipment", equipmentSchema);