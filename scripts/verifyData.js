require("dotenv").config();

const mongoose = require("mongoose");

const User = require("../models/User");
const Customer = require("../models/Customer");
const Location = require("../models/Location");
const Equipment = require("../models/Equipment");
const Order = require("../models/Order");

async function verifyData() {
    try {
        await mongoose.connect(process.env.MONGO_URI);

        console.log("\nMongoDB connected successfully");
        console.log("\n=== Database Record Counts ===");

        console.log("Administrators:", await User.countDocuments({ role: "admin" }));
        console.log("Dispatchers:", await User.countDocuments({ role: "dispatcher" }));
        console.log("Drivers:", await User.countDocuments({ role: "driver" }));
        console.log("Customers:", await Customer.countDocuments());
        console.log("Locations:", await Location.countDocuments());
        console.log("Equipment:", await Equipment.countDocuments());
        console.log("Orders:", await Order.countDocuments());

        const orders = await Order.find()
            .populate("customer", "companyName")
            .populate("pickupLocation", "locationName")
            .populate("deliveryLocation", "locationName")
            .populate("driver", "name role")
            .populate("dispatcher", "name role")
            .populate("equipment", "equipmentNumber");

        console.log("\n=== Order Relationship Verification ===");

        console.table(
            orders.map(order => ({
                Order: order.orderNumber,
                Customer: order.customer?.companyName || "Missing",
                Pickup: order.pickupLocation?.locationName || "Missing",
                Delivery: order.deliveryLocation?.locationName || "Missing",
                Driver: order.driver?.name || "Unassigned",
                Dispatcher: order.dispatcher?.name || "Unassigned",
                Equipment: order.equipment?.equipmentNumber || "Unassigned",
                Status: order.status
            }))
        );

        const completeOrders = orders.filter(order =>
            order.customer &&
            order.pickupLocation &&
            order.deliveryLocation &&
            order.driver?.role === "driver" &&
            order.dispatcher?.role === "dispatcher" &&
            order.equipment
        );

        console.log("\nOrders verified:", orders.length);
        console.log("Fully linked orders:", completeOrders.length);
        console.log("Orders without full dispatch assignment:",
    orders.length - completeOrders.length);

    } catch (error) {
        console.error("Verification failed:", error.message);
        process.exitCode = 1;
    } finally {
        await mongoose.disconnect();
        console.log("\nMongoDB connection closed.");
    }
}

verifyData();