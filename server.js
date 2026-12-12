
const express = require("express");
const dotenv = require("dotenv");
const connectDB = require("./config/db");

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());
app.use(express.static("public"));

// Welcome API endpoint
app.get("/api", (req, res) => {
    res.json({
        message: "Welcome to LogiTechXY",
        project: "Delivery and Order Logistics Management System",
        version: "1.0.0"
    });
});

// Health check endpoint
app.get("/api/health", (req, res) => {
    res.json({
        status: "OK",
        message: "LogiTechXY server is running"
    });
});

// Connect to MongoDB before starting the server
const startServer = async () => {
    await connectDB();

    app.listen(PORT, () => {
        console.log(`LogiTechXY server running on http://localhost:${PORT}`);
    });
};

startServer();
