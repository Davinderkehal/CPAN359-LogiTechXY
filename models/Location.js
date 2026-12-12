const mongoose = require("mongoose");

const locationSchema = new mongoose.Schema(
    {
        locationName: {
            type: String,
            required: true,
            trim: true
        },

        customer: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Customer",
            default: null
        },

        locationType: {
            type: String,
            enum: ["Pickup", "Delivery", "Both"],
            default: "Both"
        },

        street: {
            type: String,
            required: true,
            trim: true
        },

        city: {
            type: String,
            required: true
        },

        province: {
            type: String,
            required: true
        },

        postalCode: {
            type: String,
            required: true
        },

        country: {
            type: String,
            default: "Canada"
        },

        contactName: String,
        phone: String,
        instructions: String,

        isActive: {
            type: Boolean,
            default: true
        }
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model("Location", locationSchema);