const mongoose = require("mongoose");

const orderSchema = new mongoose.Schema(
    {
        orderNumber: {
            type: String,
            required: true,
            unique: true,
            trim: true
        },

        customer: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Customer",
            required: true
        },

        pickupLocation: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Location",
            required: true
        },

        deliveryLocation: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Location",
            required: true
        },

        driver: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        },

        dispatcher: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        },

        equipment: [{
            type: mongoose.Schema.Types.ObjectId,
            ref: "Equipment"
        }],

        pickupDate: Date,

        deliveryDate: Date,

        shipmentDescription: String,

        weight: {
            type: Number,
            min: 0
        },

        status: {
            type: String,
            enum: [
                "Pending",
                "Assigned",
                "Picked Up",
                "In Transit",
                "Delivered",
                "Cancelled"
            ],
            default: "Pending"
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

module.exports = mongoose.model("Order", orderSchema);