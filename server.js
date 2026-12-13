
const express = require("express");
const dotenv = require("dotenv");
const connectDB = require("./config/db");
const authRoutes = require("./routes/authRoutes");
const userRoutes = require("./routes/userRoutes");
const orderRoutes = require("./routes/orderRoutes");

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());
app.use(express.static("public"));

// Authentication API routes
app.use("/api/auth", authRoutes);

// User management API routes
app.use("/api/users", userRoutes);

app.use("/api/orders", orderRoutes);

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
