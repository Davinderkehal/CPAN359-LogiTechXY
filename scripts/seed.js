require("dotenv").config();

const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const User = require("../models/User");
const Customer = require("../models/Customer");
const Location = require("../models/Location");
const Equipment = require("../models/Equipment");
const Order = require("../models/Order");

// Create a record only if it does not already exist
async function findOrCreate(Model, filter, data) {
    const existing = await Model.findOne(filter);

    if (existing) {
        return existing;
    }

    return await Model.create(data);
}

async function seedDatabase() {
    try {
        // Restrict sample data to the local demo database
        if (
            process.env.MONGO_URI !==
            "mongodb://127.0.0.1:27017/logitechxy"
        ) {
            throw new Error("Use the local LogiTechXY demo database.");
        }

        await mongoose.connect(process.env.MONGO_URI);

        console.log("MongoDB connected successfully.");

        const demoPassword = process.env.DEMO_PASSWORD;

        if (!demoPassword || demoPassword.length < 8) {
            throw new Error(
                "Set DEMO_PASSWORD to at least 8 characters."
            );
        }

        const password = await bcrypt.hash(demoPassword, 12);

        // 1. Administrator
        const admin = await findOrCreate(
            User,
            { email: "admin@logitechxy.example" },
            {
                name: "Demo Administrator",
                email: "admin@logitechxy.example",
                password,
                role: "admin",
                isActive: true
            }
        );

        // 2. Dispatchers
        const dispatchers = [];

        for (let i = 1; i <= 2; i++) {
            const email = `dispatcher${i}@logitechxy.example`;

            const dispatcher = await findOrCreate(
                User,
                { email },
                {
                    name: `Demo Dispatcher ${i}`,
                    email,
                    password,
                    role: "dispatcher",
                    isActive: true
                }
            );

            dispatchers.push(dispatcher);
        }

        // 3. Drivers
        const drivers = [];

        for (let i = 1; i <= 5; i++) {
            const email = `driver${i}@logitechxy.example`;

            const driver = await findOrCreate(
                User,
                { email },
                {
                    name: `Demo Driver ${i}`,
                    email,
                    password,
                    role: "driver",
                    isActive: true
                }
            );

            drivers.push(driver);
        }

        console.log("Users ready: 8");

        // 4. Customers
        const companies = [
            ["Maple Demo Foods", "Brampton"],
            ["Northern Demo Supplies", "Mississauga"],
            ["Ontario Demo Retail", "Toronto"],
            ["Summit Demo Manufacturing", "Vaughan"],
            ["Greenway Demo Distribution", "Oakville"]
        ];

        const customers = [];

        for (let i = 0; i < companies.length; i++) {
            const [companyName, city] = companies[i];
            const email = `customer${i + 1}@logitechxy.example`;

            const customer = await findOrCreate(
                Customer,
                { email },
                {
                    companyName,
                    contactName: `Demo Contact ${i + 1}`,
                    email,
                    phone: `416-555-01${10 + i}`,
                    address: {
                        street: `${100 + i} Demo Street`,
                        city,
                        province: "ON",
                        postalCode: "A0A 0A0",
                        country: "Canada"
                    },
                    isActive: true
                }
            );

            customers.push(customer);
        }

        console.log("Customers ready: 5");

        // 5. Pickup and delivery locations
        const pickupLocations = [];
        const deliveryLocations = [];

        const deliveryCities = [
            "Toronto",
            "Hamilton",
            "Markham",
            "Burlington",
            "Brampton"
        ];

        for (let i = 0; i < customers.length; i++) {
            const customer = customers[i];

            const pickupName = `Demo Pickup ${i + 1}`;

            const pickup = await findOrCreate(
                Location,
                {
                    locationName: pickupName,
                    customer: customer._id
                },
                {
                    locationName: pickupName,
                    customer: customer._id,
                    locationType: "Pickup",
                    street: `${200 + i} Demo Warehouse Road`,
                    city: companies[i][1],
                    province: "ON",
                    postalCode: "A0A 0A0",
                    country: "Canada",
                    contactName: customer.contactName,
                    phone: customer.phone,
                    instructions: "Report to shipping office.",
                    isActive: true
                }
            );

            pickupLocations.push(pickup);

            const deliveryName = `Demo Delivery ${i + 1}`;

            const delivery = await findOrCreate(
                Location,
                {
                    locationName: deliveryName,
                    customer: customer._id
                },
                {
                    locationName: deliveryName,
                    customer: customer._id,
                    locationType: "Delivery",
                    street: `${300 + i} Demo Distribution Road`,
                    city: deliveryCities[i],
                    province: "ON",
                    postalCode: "A0A 0A0",
                    country: "Canada",
                    contactName: customer.contactName,
                    phone: customer.phone,
                    instructions: "Report to receiving office.",
                    isActive: true
                }
            );

            deliveryLocations.push(delivery);
        }

        console.log("Locations ready: 10");

        // 6. Trucks and trailers
        const trucks = [];
        const trailers = [];

        for (let i = 1; i <= 5; i++) {
            const truckNumber = `DEMO-TRK-00${i}`;

            const truck = await findOrCreate(
                Equipment,
                { equipmentNumber: truckNumber },
                {
                    equipmentNumber: truckNumber,
                    equipmentType: "Truck",
                    make: "Freightliner",
                    model: "Cascadia",
                    year: 2022 + (i % 3),
                    licensePlate: `DEMO-T${i}`,
                    status: i <= 3 ? "Assigned" : "Available",
                    isActive: true
                }
            );

            trucks.push(truck);

            const trailerNumber = `DEMO-TRL-00${i}`;

            const trailer = await findOrCreate(
                Equipment,
                { equipmentNumber: trailerNumber },
                {
                    equipmentNumber: trailerNumber,
                    equipmentType: "Trailer",
                    make: "Great Dane",
                    model: "53 FT Dry Van",
                    year: 2022,
                    licensePlate: `DEMO-R${i}`,
                    status: i <= 3 ? "Assigned" : "Available",
                    isActive: true
                }
            );

            trailers.push(trailer);
        }

        console.log("Equipment ready: 10");

        // 7. Orders
        const statuses = [
            "Assigned",
            "Picked Up",
            "In Transit",
            "Delivered",
            "Delivered",
            "Pending",
            "Pending",
            "Pending",
            "Pending",
            "Cancelled"
        ];

        const shipments = [
            "Packaged food products",
            "Industrial supplies",
            "Retail merchandise",
            "Manufacturing components",
            "General freight"
        ];

        for (let i = 0; i < 10; i++) {
            const index = i % 5;
            const status = statuses[i];

            const allocated = ![
                "Pending",
                "Cancelled"
            ].includes(status);

            const orderNumber =
                `DEMO-ORD-${String(i + 1).padStart(3, "0")}`;

            await findOrCreate(
                Order,
                { orderNumber },
                {
                    orderNumber,
                    customer: customers[index]._id,
                    pickupLocation: pickupLocations[index]._id,
                    deliveryLocation: deliveryLocations[index]._id,

                    driver: allocated
                        ? drivers[index]._id
                        : null,

                    dispatcher: allocated
                        ? dispatchers[i % 2]._id
                        : null,

                    equipment: allocated
                        ? [
                            trucks[index]._id,
                            trailers[index]._id
                        ]
                        : [],

                    pickupDate: new Date(
                        2026, 11, 10 + i, 8, 0
                    ),

                    deliveryDate: new Date(
                        2026, 11, 10 + i, 16, 0
                    ),

                    shipmentDescription: shipments[index],
                    weight: 1000 + i * 500,
                    status,
                    notes: "Sprint 2 demonstration order.",
                    isActive: true
                }
            );
        }

        console.log("Orders ready: 10");

        console.log("\n==============================");
        console.log("LogiTechXY Sample Data Ready");
        console.log("==============================");
        console.log("Administrator: 1");
        console.log("Dispatchers: 2");
        console.log("Drivers: 5");
        console.log("Customers: 5");
        console.log("Locations: 10");
        console.log("Equipment: 10");
        console.log("Orders: 10");
        console.log("Total demo records: 43");
        console.log("==============================");

    } catch (error) {
        console.error("Seed Error:", error.message);
        process.exitCode = 1;
    } finally {
        await mongoose.disconnect();
        console.log("MongoDB connection closed.");
    }
}

seedDatabase();