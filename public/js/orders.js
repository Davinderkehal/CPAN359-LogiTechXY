
const ORDER_STATUS_CLASSES = {
    "Pending": "order-status-pending",
    "Assigned": "order-status-assigned",
    "Picked Up": "order-status-picked-up",
    "In Transit": "order-status-in-transit",
    "Delivered": "order-status-delivered",
    "Cancelled": "order-status-cancelled"
};

const NEXT_DRIVER_STATUS = {
    "Assigned": "Picked Up",
    "Picked Up": "In Transit",
    "In Transit": "Delivered"
};

const CLOSED_ORDER_STATUSES = ["Delivered", "Cancelled"];

const VEHICLE_TYPES = ["Truck", "Van"];

let orderOptions = null;

let editingOrderId = null;

async function apiRequest(url, options = {}) {
    const headers = {
        "Authorization": `Bearer ${token}`
    };

    if (options.body) {
        headers["Content-Type"] = "application/json";
    }

    const response = await fetch(url, {
        ...options,
        headers,
        cache: "no-store"
    });

    if (response.status === 401) {
        logout();

        throw new Error("Your session has expired. Please sign in again.");
    }

    let data = null;

    try {
        data = await response.json();
    } catch (error) {
        data = null;
    }

    if (!response.ok) {
        throw new Error(
            (data && data.message) || "The request could not be completed."
        );
    }

    return data;
}

function setupOrdersModule() {
    const isDriver = currentUser.role === "driver";

    if (isDriver) {
        setText("ordersDescription",
            "View your assigned deliveries and update their progress.");

        setText("ordersTableTitle", "My Assigned Deliveries");

        setText("activeOrdersTitle", "My Active Deliveries");
        setText("activeOrdersNote", "Assigned to you and not yet delivered");

        setText("completedOrdersTitle", "My Completed Deliveries");
        setText("completedOrdersNote", "Deliveries you have completed");

        document.getElementById("ordersTable")
            .classList.add("driver-view");
    }

    document.getElementById("orderSearchForm")
        .addEventListener("submit", (event) => {
            event.preventDefault();
            loadOrders();
        });

    document.getElementById("clearOrderSearchButton")
        .addEventListener("click", () => {
            document.getElementById("orderSearchInput").value = "";
            document.getElementById("orderStatusFilter").value = "";
            loadOrders();
        });

    document.getElementById("newOrderButton")
        .addEventListener("click", () => {
            openOrderForm(null);
        });

    document.getElementById("cancelOrderFormButton")
        .addEventListener("click", closeOrderForm);

    document.getElementById("orderForm")
        .addEventListener("submit", saveOrder);

    document.getElementById("orderCustomer")
        .addEventListener("change", () => {
            refreshLocationOptions(null);
        });

    document.getElementById("refreshDispatchButton")
        .addEventListener("click", loadDispatch);
}

function setText(elementId, text) {
    const element = document.getElementById(elementId);

    if (element) {
        element.textContent = text;
    }
}

function showPageMessage(message, type) {
    showMessage(message, type);

    document.getElementById("dashboardMessage")
        .scrollIntoView({ behavior: "smooth", block: "nearest" });
}

function formatDateTime(value) {
    if (!value) {
        return "Not scheduled";
    }

    return new Date(value).toLocaleString("en-CA", {
        dateStyle: "medium",
        timeStyle: "short"
    });
}

function formatDate(value) {
    if (!value) {
        return "Not scheduled";
    }

    return new Date(value).toLocaleDateString("en-CA", {
        weekday: "short",
        month: "short",
        day: "numeric"
    });
}

function formatTime(value) {
    if (!value) {
        return "";
    }

    return new Date(value).toLocaleTimeString("en-CA", {
        timeStyle: "short"
    });
}

function toDateTimeInputValue(value) {
    if (!value) {
        return "";
    }

    const date = new Date(value);
    const offset = date.getTimezoneOffset() * 60000;

    return new Date(date.getTime() - offset)
        .toISOString()
        .slice(0, 16);
}

function createStatusBadge(status) {
    const badge = document.createElement("span");

    badge.className =
        `status-badge ${ORDER_STATUS_CLASSES[status] || ""}`;

    badge.textContent = status;

    return badge;
}

function createTextCell(mainText, detailText, className) {
    const cell = document.createElement("td");

    if (className) {
        cell.className = className;
    }

    const main = document.createElement("div");
    main.className = "cell-main";
    main.textContent = mainText;

    cell.appendChild(main);

    if (detailText) {
        const detail = document.createElement("div");
        detail.className = "cell-detail";
        detail.textContent = detailText;

        cell.appendChild(detail);
    }

    return cell;
}

function formatAddress(location) {
    if (!location) {
        return "";
    }

    return [location.street, location.city, location.province]
        .filter(Boolean)
        .join(", ");
}

function createRouteCell(order) {
    const cell = document.createElement("td");

    [
        ["From", order.pickupLocation],
        ["To", order.deliveryLocation]
    ].forEach(([label, location]) => {
        const line = document.createElement("div");
        line.className = "route-line";

        const labelElement = document.createElement("span");
        labelElement.className = "route-label";
        labelElement.textContent = `${label}: `;

        line.append(
            labelElement,
            location ? location.locationName : "Unknown location"
        );

        cell.appendChild(line);

        if (location) {
            const address = document.createElement("div");
            address.className = "cell-detail";
            address.textContent = formatAddress(location);

            cell.appendChild(address);
        }
    });

    return cell;
}

function showTableMessage(tableBodyId, columns, message) {
    const tableBody = document.getElementById(tableBodyId);
    const row = document.createElement("tr");
    const cell = document.createElement("td");

    cell.colSpan = columns;
    cell.textContent = message;

    row.appendChild(cell);
    tableBody.replaceChildren(row);
}

async function loadOrderStats() {
    try {
        const stats = await apiRequest("/api/orders/stats");

        setText("openOrdersCount", stats.open);
        setText("activeOrdersCount", stats.active);
        setText("completedOrdersCount", stats.completed);

        if (stats.equipment) {
            setText("availableEquipmentCount", stats.equipment.available);

            setText("availableEquipmentNote",
                `Ready to be assigned (of ${stats.equipment.total} units)`);
        }
    } catch (error) {
        [
            "openOrdersCount",
            "activeOrdersCount",
            "completedOrdersCount",
            "availableEquipmentCount"
        ].forEach((elementId) => setText(elementId, "--"));
    }
}

async function loadOrders() {
    const search =
        document.getElementById("orderSearchInput").value.trim();

    const status =
        document.getElementById("orderStatusFilter").value;

    const params = new URLSearchParams();

    if (search) {
        params.set("search", search);
    }

    if (status) {
        params.set("status", status);
    }

    const query = params.toString();

    showTableMessage("ordersTableBody", 7, "Loading orders...");

    try {
        const orders = await apiRequest(
            `/api/orders${query ? `?${query}` : ""}`
        );

        renderOrders(orders, Boolean(search || status));
    } catch (error) {
        showTableMessage("ordersTableBody", 7, "Orders could not be loaded.");
        showPageMessage(error.message, "error");
    }
}

function renderOrders(orders, isFiltered) {
    const tableBody = document.getElementById("ordersTableBody");
    const isDriver = currentUser.role === "driver";

    if (orders.length === 0) {
        let message = "No orders found.";

        if (isFiltered) {
            message = "No orders match your search.";
        } else if (isDriver) {
            message = "You have no assigned deliveries.";
        }

        showTableMessage("ordersTableBody", 7, message);
        return;
    }

    tableBody.replaceChildren();

    orders.forEach((order) => {
        const row = document.createElement("tr");

        const orderCell = createTextCell(
            order.orderNumber,
            order.shipmentDescription
        );

        const customer = order.customer || {};

        const customerCell = createTextCell(
            customer.companyName || "Unknown customer",
            [customer.contactName, customer.phone]
                .filter(Boolean)
                .join(" | ")
        );

        const routeCell = createRouteCell(order);

        const scheduleCell = createTextCell(
            `Pickup: ${formatDateTime(order.pickupDate)}`,
            `Deliver by: ${formatDateTime(order.deliveryDate)}`
        );

        const equipmentNumbers = (order.equipment || [])
            .map((item) => item.equipmentNumber)
            .join(", ");

        const driverCell = createTextCell(
            order.driver ? order.driver.name : "Not assigned",
            equipmentNumbers,
            "col-driver"
        );

        const statusCell = document.createElement("td");
        statusCell.appendChild(createStatusBadge(order.status));

        const actionCell = document.createElement("td");

        actionCell.className = "action-cell";

        if (isDriver) {
            const nextStatus = NEXT_DRIVER_STATUS[order.status];

            if (nextStatus) {
                const button = document.createElement("button");

                button.className = "action-button";
                button.textContent = `Mark as ${nextStatus}`;

                button.addEventListener("click", () => {
                    updateDeliveryStatus(order, nextStatus, button);
                });

                actionCell.appendChild(button);
            } else {
                actionCell.textContent =
                    order.status === "Delivered" ? "Completed" : "No action";
            }
        } else {
            if (!CLOSED_ORDER_STATUSES.includes(order.status)) {
                actionCell.appendChild(
                    createButton("Edit", "secondary-button", () => {
                        openOrderForm(order);
                    })
                );
            }

            actionCell.appendChild(
                createButton("History", "secondary-button", () => {
                    openOrderHistory(order);
                })
            );
        }

        row.append(
            orderCell,
            customerCell,
            routeCell,
            scheduleCell,
            driverCell,
            statusCell,
            actionCell
        );

        tableBody.appendChild(row);
    });
}

async function updateDeliveryStatus(order, nextStatus, button) {
    const confirmed = window.confirm(
        `Mark order ${order.orderNumber} as ${nextStatus}?`
    );

    if (!confirmed) {
        return;
    }

    button.disabled = true;
    button.textContent = "Updating...";

    try {
        const data = await apiRequest(
            `/api/orders/${encodeURIComponent(order._id)}/status`,
            {
                method: "PATCH",
                body: JSON.stringify({ status: nextStatus })
            }
        );

        showPageMessage(data.message, "success");

        await Promise.all([loadOrders(), loadOrderStats()]);
    } catch (error) {
        showPageMessage(error.message, "error");

        button.disabled = false;
        button.textContent = `Mark as ${nextStatus}`;
    }
}

async function loadOrderOptions() {
    orderOptions = await apiRequest("/api/orders/options");

    return orderOptions;
}

function fillSelect(select, placeholder, items, getLabel, selectedId) {
    select.replaceChildren();

    const placeholderOption = document.createElement("option");
    placeholderOption.value = "";
    placeholderOption.textContent = placeholder;

    select.appendChild(placeholderOption);

    items.forEach((item) => {
        const option = document.createElement("option");

        option.value = item._id;
        option.textContent = getLabel(item);

        select.appendChild(option);
    });

    select.value = selectedId || "";
}

function getId(value) {
    if (!value) {
        return "";
    }

    return typeof value === "string" ? value : value._id;
}

function refreshLocationOptions(order) {
    const customerId = document.getElementById("orderCustomer").value;

    const pickupSelect = document.getElementById("orderPickupLocation");
    const deliverySelect = document.getElementById("orderDeliveryLocation");

    const selectedPickup = order
        ? getId(order.pickupLocation)
        : pickupSelect.value;

    const selectedDelivery = order
        ? getId(order.deliveryLocation)
        : deliverySelect.value;

    const matchesCustomer = (location) =>
        !customerId ||
        !location.customer ||
        location.customer === customerId;

    const locationLabel = (location) =>
        `${location.locationName} (${location.city})`;

    const pickSelection = (locations, selectedId) => {
        if (locations.some((item) => item._id === selectedId)) {
            return selectedId;
        }

        return customerId && locations.length === 1
            ? locations[0]._id
            : "";
    };

    const pickupLocations = orderOptions.locations.filter((location) =>
        location._id === selectedPickup ||
        (location.locationType !== "Delivery" && matchesCustomer(location))
    );

    const deliveryLocations = orderOptions.locations.filter((location) =>
        location._id === selectedDelivery ||
        (location.locationType !== "Pickup" && matchesCustomer(location))
    );

    fillSelect(
        pickupSelect,
        "Select pickup location",
        pickupLocations,
        locationLabel,
        pickSelection(pickupLocations, selectedPickup)
    );

    fillSelect(
        deliverySelect,
        "Select delivery location",
        deliveryLocations,
        locationLabel,
        pickSelection(deliveryLocations, selectedDelivery)
    );
}

async function openOrderForm(order) {
    try {
        await loadOrderOptions();
    } catch (error) {
        showPageMessage(error.message, "error");
        return;
    }

    editingOrderId = order ? order._id : null;

    setText(
        "orderFormTitle",
        order ? `Edit Order ${order.orderNumber}` : "New Order"
    );

    fillSelect(
        document.getElementById("orderCustomer"),
        "Select customer",
        orderOptions.customers,
        (customer) => customer.companyName,
        order ? getId(order.customer) : ""
    );

    refreshLocationOptions(order);

    document.getElementById("orderPickupDate").value =
        order ? toDateTimeInputValue(order.pickupDate) : "";

    document.getElementById("orderDeliveryDate").value =
        order ? toDateTimeInputValue(order.deliveryDate) : "";

    document.getElementById("orderWeight").value =
        order && order.weight !== undefined && order.weight !== null
            ? order.weight
            : "";

    document.getElementById("orderShipmentDescription").value =
        order ? order.shipmentDescription || "" : "";

    document.getElementById("orderNotes").value =
        order ? order.notes || "" : "";

    const panel = document.getElementById("orderFormPanel");

    panel.hidden = false;
    panel.scrollIntoView({ behavior: "smooth", block: "start" });

    document.getElementById("orderCustomer").focus();
}

function closeOrderForm() {
    editingOrderId = null;

    document.getElementById("orderForm").reset();
    document.getElementById("orderFormPanel").hidden = true;
}

function getOrderFormValues() {
    const pickupValue =
        document.getElementById("orderPickupDate").value;

    const deliveryValue =
        document.getElementById("orderDeliveryDate").value;

    const weightValue =
        document.getElementById("orderWeight").value;

    return {
        customer: document.getElementById("orderCustomer").value,
        pickupLocation: document.getElementById("orderPickupLocation").value,
        deliveryLocation: document.getElementById("orderDeliveryLocation").value,
        pickupDate: pickupValue ? new Date(pickupValue).toISOString() : "",
        deliveryDate: deliveryValue ? new Date(deliveryValue).toISOString() : "",
        weight: weightValue === "" ? "" : Number(weightValue),
        shipmentDescription:
            document.getElementById("orderShipmentDescription").value.trim(),
        notes: document.getElementById("orderNotes").value.trim()
    };
}

function validateOrderForm(values) {
    if (!values.customer) {
        return "Select a customer.";
    }

    if (!values.pickupLocation || !values.deliveryLocation) {
        return "Select a pickup and a delivery location.";
    }

    if (values.pickupLocation === values.deliveryLocation) {
        return "Pickup and delivery locations must be different.";
    }

    if (!values.pickupDate || !values.deliveryDate) {
        return "Enter the pickup and delivery dates.";
    }

    if (new Date(values.deliveryDate) < new Date(values.pickupDate)) {
        return "Delivery date cannot be earlier than the pickup date.";
    }

    if (values.weight !== "" && values.weight < 0) {
        return "Weight must be zero or a positive number.";
    }

    if (!values.shipmentDescription) {
        return "Enter a shipment description.";
    }

    return "";
}

async function saveOrder(event) {
    event.preventDefault();

    const values = getOrderFormValues();
    const validationError = validateOrderForm(values);

    if (validationError) {
        showPageMessage(validationError, "error");
        return;
    }

    const saveButton = document.getElementById("saveOrderButton");

    saveButton.disabled = true;
    saveButton.textContent = "Saving...";

    try {
        const data = await apiRequest(
            editingOrderId
                ? `/api/orders/${encodeURIComponent(editingOrderId)}`
                : "/api/orders",
            {
                method: editingOrderId ? "PUT" : "POST",
                body: JSON.stringify(values)
            }
        );

        closeOrderForm();

        showPageMessage(data.message, "success");

        await Promise.all([loadOrders(), loadOrderStats()]);
    } catch (error) {
        showPageMessage(error.message, "error");
    } finally {
        saveButton.disabled = false;
        saveButton.textContent = "Save Order";
    }
}

async function loadDispatch() {
    const refreshButton = document.getElementById("refreshDispatchButton");

    refreshButton.disabled = true;

    showTableMessage("pendingDispatchBody", 7, "Loading orders...");
    showTableMessage("assignedDispatchBody", 7, "Loading orders...");

    try {
        const [pendingOrders, assignedOrders] = await Promise.all([
            apiRequest("/api/orders?status=Pending"),
            apiRequest("/api/orders?status=Assigned"),
            loadOrderOptions()
        ]);

        renderDispatchRows(
            "pendingDispatchBody",
            pendingOrders,
            "No orders are waiting for a driver."
        );

        renderDispatchRows(
            "assignedDispatchBody",
            assignedOrders,
            "No orders are currently assigned and waiting for pickup."
        );
    } catch (error) {
        showTableMessage("pendingDispatchBody", 7, "Orders could not be loaded.");
        showTableMessage("assignedDispatchBody", 7, "Orders could not be loaded.");

        showPageMessage(error.message, "error");
    } finally {
        refreshButton.disabled = false;
    }
}

function equipmentForOrder(order, types) {
    return orderOptions.equipment.filter((item) =>
        types.includes(item.equipmentType) &&
        item.status !== "Maintenance" &&
        (!item.inUseBy || item.inUseBy.orderId === order._id)
    );
}

function renderDispatchRows(tableBodyId, orders, emptyMessage) {
    const tableBody = document.getElementById(tableBodyId);

    if (orders.length === 0) {
        showTableMessage(tableBodyId, 7, emptyMessage);
        return;
    }

    tableBody.replaceChildren();

    orders.forEach((order) => {
        const row = document.createElement("tr");
        const isAssigned = order.status === "Assigned";

        const currentEquipment = (order.equipment || []);

        const currentVehicle = currentEquipment.find((item) =>
            VEHICLE_TYPES.includes(item.equipmentType)
        );

        const currentTrailer = currentEquipment.find((item) =>
            item.equipmentType === "Trailer"
        );

        const orderCell = createTextCell(
            order.orderNumber,
            order.customer ? order.customer.companyName : "Unknown customer"
        );

        const routeCell = createTextCell(
            `${order.pickupLocation ? order.pickupLocation.city : "?"} to ` +
            `${order.deliveryLocation ? order.deliveryLocation.city : "?"}`,
            order.shipmentDescription
        );

        const pickupCell = createTextCell(
            formatDate(order.pickupDate),
            formatTime(order.pickupDate)
        );

        const driverSelect = document.createElement("select");
        driverSelect.setAttribute("aria-label", `Driver for ${order.orderNumber}`);

        fillSelect(
            driverSelect,
            "Select driver",
            orderOptions.drivers,
            (driver) => `${driver.name} (${driver.activeOrders} active)`,
            getId(order.driver)
        );

        const vehicleSelect = document.createElement("select");
        vehicleSelect.setAttribute("aria-label", `Vehicle for ${order.orderNumber}`);

        fillSelect(
            vehicleSelect,
            "No vehicle",
            equipmentForOrder(order, VEHICLE_TYPES),
            (item) => `${item.equipmentNumber} (${item.equipmentType})`,
            currentVehicle ? currentVehicle._id : ""
        );

        const trailerSelect = document.createElement("select");
        trailerSelect.setAttribute("aria-label", `Trailer for ${order.orderNumber}`);

        fillSelect(
            trailerSelect,
            "No trailer",
            equipmentForOrder(order, ["Trailer"]),
            (item) => item.equipmentNumber,
            currentTrailer ? currentTrailer._id : ""
        );

        const driverCell = document.createElement("td");
        driverCell.appendChild(driverSelect);

        const vehicleCell = document.createElement("td");
        vehicleCell.appendChild(vehicleSelect);

        const trailerCell = document.createElement("td");
        trailerCell.appendChild(trailerSelect);

        const actionCell = document.createElement("td");
        actionCell.className = "action-cell";

        const assignButton = document.createElement("button");
        assignButton.className = "approve-button";
        assignButton.textContent = isAssigned ? "Reassign" : "Assign";

        assignButton.addEventListener("click", () => {
            assignDispatchOrder(order, {
                driver: driverSelect.value,
                equipment: [vehicleSelect.value, trailerSelect.value]
                    .filter(Boolean)
            }, assignButton);
        });

        const cancelButton = document.createElement("button");
        cancelButton.className = "danger-button";
        cancelButton.textContent = "Cancel Order";

        cancelButton.addEventListener("click", () => {
            cancelDispatchOrder(order, cancelButton);
        });

        actionCell.append(assignButton, cancelButton);

        row.append(
            orderCell,
            routeCell,
            pickupCell,
            driverCell,
            vehicleCell,
            trailerCell,
            actionCell
        );

        tableBody.appendChild(row);
    });
}

async function assignDispatchOrder(order, assignment, button) {
    if (!assignment.driver) {
        showPageMessage(`Select a driver for order ${order.orderNumber}.`, "error");
        return;
    }

    const originalText = button.textContent;

    button.disabled = true;
    button.textContent = "Saving...";

    try {
        const data = await apiRequest(
            `/api/orders/${encodeURIComponent(order._id)}/assign`,
            {
                method: "PATCH",
                body: JSON.stringify(assignment)
            }
        );

        showPageMessage(data.message, "success");

        await Promise.all([loadDispatch(), loadOrderStats()]);
    } catch (error) {
        showPageMessage(error.message, "error");

        button.disabled = false;
        button.textContent = originalText;
    }
}

async function cancelDispatchOrder(order, button) {
    const confirmed = window.confirm(
        `Cancel order ${order.orderNumber}? This cannot be undone.`
    );

    if (!confirmed) {
        return;
    }

    button.disabled = true;
    button.textContent = "Cancelling...";

    try {
        const data = await apiRequest(
            `/api/orders/${encodeURIComponent(order._id)}/status`,
            {
                method: "PATCH",
                body: JSON.stringify({ status: "Cancelled" })
            }
        );

        showPageMessage(data.message, "success");

        await Promise.all([loadDispatch(), loadOrderStats()]);
    } catch (error) {
        showPageMessage(error.message, "error");

        button.disabled = false;
        button.textContent = "Cancel Order";
    }
}
