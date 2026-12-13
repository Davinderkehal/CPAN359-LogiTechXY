const EQUIPMENT_FIELDS = [
    "equipmentNumber",
    "equipmentType",
    "make",
    "model",
    "year",
    "licensePlate",
    "notes"
];

const EQUIPMENT_STATUS_CLASSES = {
    "Available": "equipment-available",
    "Assigned": "equipment-assigned",
    "Maintenance": "equipment-maintenance"
};

let editingEquipmentId = null;

function setupEquipmentModule() {
    document.getElementById("equipmentYear").max =
        new Date().getFullYear() + 1;

    setupSearchForm(
        "equipmentSearchForm",
        "clearEquipmentSearchButton",
        () => {
            document.getElementById("equipmentSearchInput").value = "";
            document.getElementById("equipmentTypeFilter").value = "";
            document.getElementById("equipmentStatusFilter").value = "";
            document.getElementById("equipmentRecordFilter").value = "active";
        },
        loadEquipment
    );

    document.getElementById("newEquipmentButton")
        .addEventListener("click", () => {
            openEquipmentForm(null);
        });

    document.getElementById("cancelEquipmentFormButton")
        .addEventListener("click", closeEquipmentForm);

    document.getElementById("equipmentForm")
        .addEventListener("submit", saveEquipment);
}

async function loadEquipment() {
    const search =
        document.getElementById("equipmentSearchInput").value.trim();

    const type =
        document.getElementById("equipmentTypeFilter").value;

    const status =
        document.getElementById("equipmentStatusFilter").value;

    const query = buildQuery({
        search,
        type,
        status,
        active: document.getElementById("equipmentRecordFilter").value
    });

    showTableMessage("equipmentTableBody", 6, "Loading equipment...");

    try {
        const equipment = await apiRequest(`/api/equipment${query}`);

        renderEquipment(equipment, Boolean(search || type || status));
    } catch (error) {
        showTableMessage(
            "equipmentTableBody",
            6,
            "Equipment could not be loaded."
        );

        showPageMessage(error.message, "error");
    }
}

function equipmentStatusButton(item) {
    if (!item.isActive || item.currentOrder) {
        return null;
    }

    const nextStatus =
        item.status === "Available" ? "Maintenance" : "Available";

    return createButton(
        nextStatus === "Maintenance" ? "Send to Maintenance" : "Mark Available",
        nextStatus === "Maintenance" ? "secondary-button" : "approve-button",
        (button) => {
            sendRecordChange({
                question: `Set ${item.equipmentNumber} to ${nextStatus}?`,
                url: `/api/equipment/${encodeURIComponent(item._id)}/status`,
                body: { status: nextStatus },
                button,
                reload: loadEquipment
            });
        }
    );
}

function renderEquipment(equipment, isFiltered) {
    if (equipment.length === 0) {
        showTableMessage(
            "equipmentTableBody",
            6,
            isFiltered
                ? "No equipment matches your search."
                : "No equipment found."
        );

        return;
    }

    const tableBody = document.getElementById("equipmentTableBody");

    tableBody.replaceChildren();

    equipment.forEach((item) => {
        const row = document.createElement("tr");

        const badges = [
            createBadge(
                item.status,
                EQUIPMENT_STATUS_CLASSES[item.status] || ""
            )
        ];

        if (!item.isActive) {
            badges.push(createActiveBadge(false));
        }

        const order = item.currentOrder;

        const orderCell = order
            ? createTextCell(
                order.orderNumber,
                [order.status, order.driverName].filter(Boolean).join(" | ")
            )
            : createTextCell("Not on an order", "");

        const buttons = [
            createButton("Edit", "secondary-button", () => {
                openEquipmentForm(item);
            }),
            equipmentStatusButton(item)
        ];

        if (!order) {
            buttons.push(createActiveToggleButton(
                item,
                item.equipmentNumber,
                `/api/equipment/${encodeURIComponent(item._id)}/active`,
                loadEquipment
            ));
        }

        row.append(
            createTextCell(item.equipmentNumber, item.equipmentType),
            createTextCell(
                [item.make, item.model].filter(Boolean).join(" ") ||
                "No details",
                item.year ? String(item.year) : ""
            ),
            createTextCell(item.licensePlate || "None", ""),
            createBadgeCell(badges, item.notes),
            orderCell,
            createActionCell(buttons.filter(Boolean))
        );

        tableBody.appendChild(row);
    });
}

function openEquipmentForm(item) {
    editingEquipmentId = item ? item._id : null;

    setText(
        "equipmentFormTitle",
        item ? `Edit ${item.equipmentNumber}` : "New Equipment"
    );

    writeFormFields("equipment", EQUIPMENT_FIELDS, item || {});

    document.getElementById("equipmentStatus").value = "Available";
    document.getElementById("equipmentStatusField").hidden = Boolean(item);

    openFormPanel("equipmentFormPanel", "equipmentEquipmentNumber");
}

function closeEquipmentForm() {
    editingEquipmentId = null;

    closeFormPanel("equipmentFormPanel", "equipmentForm");
}

function saveEquipment(event) {
    event.preventDefault();

    const isEditing = Boolean(editingEquipmentId);
    const body = readFormFields("equipment", EQUIPMENT_FIELDS);

    if (!isEditing) {
        body.status = document.getElementById("equipmentStatus").value;
    }

    saveRecord({
        url: isEditing
            ? `/api/equipment/${encodeURIComponent(editingEquipmentId)}`
            : "/api/equipment",
        method: isEditing ? "PUT" : "POST",
        body,
        buttonId: "saveEquipmentButton",
        onSaved: async () => {
            closeEquipmentForm();
            await loadEquipment();
        }
    });
}
