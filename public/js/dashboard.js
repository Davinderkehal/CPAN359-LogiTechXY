
// ========================================
// LogiTechXY - Common Dashboard
// CPAN359 Final Project
// ========================================


const token = sessionStorage.getItem("token");

let currentUser = null;

const validRoles = [
    "admin",
    "dispatcher",
    "driver"
];

// Clear session and return to login
function logout() {

    sessionStorage.removeItem("token");
    sessionStorage.removeItem("user");
    sessionStorage.removeItem("resetEmail");

    window.location.replace("/");
}

// Verify authenticated session with backend
async function verifySession() {

    if (!token) {

        logout();
        return;

    }

    try {

        const response = await fetch("/api/auth/me", {

            method: "GET",

            headers: {
                "Authorization": `Bearer ${token}`
            },

            cache: "no-store"

        });

        if (!response.ok) {

            logout();
            return;

        }

        const data = await response.json();

        if (
            !data.user ||
            !data.user.isActive ||
            !validRoles.includes(data.user.role)
        ) {

            logout();
            return;

        }

        // Use verified user information from MongoDB
        currentUser = data.user;

        // Update browser session with verified information
        sessionStorage.setItem(
            "user",
            JSON.stringify(currentUser)
        );

        // Initialize dashboard only after verification
        initializeDashboard();

    } catch (error) {

        logout();

    }
}

// Verify session when dashboard opens
verifySession();


// ========================================
// Dashboard Initialization
// ========================================

function initializeDashboard() {

    document.getElementById("headerUserName")
        .textContent = currentUser.name;

    document.getElementById("headerUserRole")
        .textContent = currentUser.role;

    document.getElementById("welcomeName")
        .textContent = currentUser.name;

    // Display elements according to user role
    document.querySelectorAll("[data-roles]")
        .forEach((element) => {

            const allowedRoles =
                element.dataset.roles.split(",");

            element.hidden =
                !allowedRoles.includes(currentUser.role);

        });

    // Navigation buttons
    document.querySelectorAll(".nav-link")
        .forEach((button) => {

            button.addEventListener("click", () => {

                openSection(button);

            });

        });

    // Logout
    document.getElementById("logoutButton")
        .addEventListener("click", logout);

    // Refresh registered users
    document.getElementById("refreshUsersButton")
        .addEventListener("click", loadUsers);

    // Administrator dashboard statistics
    if (currentUser.role === "admin") {

        loadUsers();

    }
}

// ========================================
// Dashboard Messages
// ========================================

function showMessage(message, type) {

    const messageBox =
        document.getElementById("dashboardMessage");

    messageBox.textContent = message;

    messageBox.className =
        `dashboard-message ${type}`;

}

// ========================================
// Role-Based Navigation
// ========================================

function openSection(button) {

    const allowedRoles =
        button.dataset.roles.split(",");

    if (!allowedRoles.includes(currentUser.role)) {

        showMessage(
            "Access denied. Insufficient permissions.",
            "error"
        );

        return;

    }

    const section = button.dataset.section;

    showMessage("", "");

    document.querySelectorAll(".dashboard-section")
        .forEach((element) => {

            element.hidden = true;

        });

    document.querySelectorAll(".nav-link")
        .forEach((element) => {

            element.classList.remove("active");

        });

    button.classList.add("active");

    if (section === "overview") {

        document.getElementById("overviewSection")
            .hidden = false;

        if (currentUser.role === "admin") {

            loadUsers();

        }

    } else if (section === "users") {

        document.getElementById("usersSection")
            .hidden = false;

        loadUsers();

    } else {

        openOperationalModule(section);

    }
}

// ========================================
// Operational Module Placeholders
// ========================================

function openOperationalModule(section) {

    const modules = {

        customers: {
            title: "Customers",
            description:
                "Manage customer records and contact information."
        },

        locations: {
            title: "Locations",
            description:
                "Manage pickup and delivery locations."
        },

        equipment: {
            title: "Equipment",
            description:
                "Manage vehicles and transportation equipment."
        },

        orders: {
            title: "Orders",
            description:
                currentUser.role === "driver"
                    ? "View your assigned delivery orders."
                    : "Manage delivery and transportation orders."
        },

        dispatch: {
            title: "Dispatch",
            description:
                "Manage driver and equipment assignments."
        },

        reports: {
            title: "Reports",
            description:
                "View logistics and operational reports."
        }

    };

    const selectedModule = modules[section];

    if (!selectedModule) {
        return;
    }

    document.getElementById("moduleTitle")
        .textContent = selectedModule.title;

    document.getElementById("moduleDescription")
        .textContent = selectedModule.description;

    document.getElementById("moduleSection")
        .hidden = false;

}

// ========================================
// Administrator User Management
// ========================================

async function loadUsers() {

    if (currentUser.role !== "admin") {
        return;
    }

    const refreshButton =
        document.getElementById("refreshUsersButton");

    refreshButton.disabled = true;

    try {

        const response = await fetch("/api/users", {

            method: "GET",

            headers: {
                "Authorization": `Bearer ${token}`
            },

            cache: "no-store"

        });

        if (response.status === 401) {

            logout();
            return;

        }

        const data = await response.json();

        if (!response.ok) {

            throw new Error(
                data.message || "Unable to retrieve users."
            );

        }

        if (!Array.isArray(data)) {

            throw new Error("Invalid user data received.");

        }

        // Live dashboard statistics
        document.getElementById("totalUsers")
            .textContent = data.length;

        document.getElementById("pendingUsers")
            .textContent = data.filter(
                (user) => !user.isActive
            ).length;

        renderUsers(data);

    } catch (error) {

        document.getElementById("totalUsers")
            .textContent = "--";

        document.getElementById("pendingUsers")
            .textContent = "--";

        document.getElementById("usersTableBody")
            .replaceChildren();

        showMessage(error.message, "error");

    } finally {

        refreshButton.disabled = false;

    }
}

// ========================================
// Render Registered Users
// ========================================

function renderUsers(users) {

    const tableBody =
        document.getElementById("usersTableBody");

    tableBody.replaceChildren();

    if (users.length === 0) {

        const row = document.createElement("tr");
        const cell = document.createElement("td");

        cell.colSpan = 5;
        cell.textContent = "No registered users found.";

        row.appendChild(cell);
        tableBody.appendChild(row);

        return;

    }

    users.forEach((user) => {

        const row = document.createElement("tr");

        // User name
        const nameCell = document.createElement("td");
        nameCell.textContent = user.name;

        // Email address
        const emailCell = document.createElement("td");
        emailCell.textContent = user.email;

        // User role
        const roleCell = document.createElement("td");

        roleCell.textContent =
            user.role.charAt(0).toUpperCase() +
            user.role.slice(1);

        // Account status
        const statusCell = document.createElement("td");

        const statusBadge =
            document.createElement("span");

        statusBadge.className = user.isActive
            ? "status-badge status-active"
            : "status-badge status-pending";

        statusBadge.textContent = user.isActive
            ? "Active"
            : "Pending Approval";

        statusCell.appendChild(statusBadge);

        // Administrator action
        const actionCell = document.createElement("td");

        if (!user.isActive) {

            const approveButton =
                document.createElement("button");

            approveButton.className = "approve-button";

            approveButton.textContent = "Approve";

            approveButton.addEventListener("click", () => {

                approveUser(
                    user._id,
                    user.name,
                    approveButton
                );

            });

            actionCell.appendChild(approveButton);

        } else {

            actionCell.textContent = "Approved";

        }

        row.append(
            nameCell,
            emailCell,
            roleCell,
            statusCell,
            actionCell
        );

        tableBody.appendChild(row);

    });
}

// ========================================
// Approve User Account
// ========================================

async function approveUser(userId, userName, button) {

    if (currentUser.role !== "admin") {

        showMessage("Access denied.", "error");
        return;

    }

    const confirmed = window.confirm(
        `Approve the account for ${userName}?`
    );

    if (!confirmed) {
        return;
    }

    button.disabled = true;
    button.textContent = "Approving...";

    try {

        const response = await fetch(
            `/api/users/${encodeURIComponent(userId)}/approve`,
            {

                method: "PATCH",

                headers: {
                    "Authorization": `Bearer ${token}`
                }

            }
        );

        if (response.status === 401) {

            logout();
            return;

        }

        const data = await response.json();

        if (!response.ok) {

            throw new Error(
                data.message || "Unable to approve user."
            );

        }

        showMessage(
            data.message || "User approved successfully.",
            "success"
        );

        // Refresh users and dashboard statistics
        await loadUsers();

    } catch (error) {

        showMessage(error.message, "error");

    } finally {

        button.disabled = false;
        button.textContent = "Approve";

    }
}
