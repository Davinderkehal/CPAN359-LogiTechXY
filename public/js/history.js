let openHistoryOrderId = null;

function setupHistoryModule() {
    const dialog = document.getElementById("historyDialog");

    document.getElementById("closeHistoryButton")
        .addEventListener("click", () => {
            dialog.close();
        });

    dialog.addEventListener("close", () => {
        openHistoryOrderId = null;
    });
}

async function openOrderHistory(order) {
    openHistoryOrderId = order._id;

    setText("historyTitle", `Status History for ${order.orderNumber}`);
    setText("historyNote", "");
    showTableMessage("historyTableBody", 4, "Loading status history...");

    document.getElementById("historyDialog").showModal();

    try {
        const data = await apiRequest(
            `/api/orders/${encodeURIComponent(order._id)}/history`
        );

        if (openHistoryOrderId === order._id) {
            renderOrderHistory(data);
        }
    } catch (error) {
        if (openHistoryOrderId === order._id) {
            showTableMessage("historyTableBody", 4, error.message);
        }
    }
}

function renderOrderHistory(data) {
    if (!data.complete) {
        setText(
            "historyNote",
            "This order was created before status tracking was added, so earlier changes are not shown."
        );
    }

    if (data.history.length === 0) {
        showTableMessage(
            "historyTableBody",
            4,
            "No status changes have been recorded yet."
        );

        return;
    }

    const rows = data.history.map((entry) => {
        const row = document.createElement("tr");

        row.append(
            createBadgeCell([createStatusBadge(entry.status)]),
            createTextCell(entry.note || "Status updated", ""),
            entry.changedBy
                ? createTextCell(
                    entry.changedBy.name,
                    formatRole(entry.changedBy.role)
                )
                : createTextCell("Unknown user", ""),
            createTextCell(formatDateTime(entry.changedAt), "")
        );

        return row;
    });

    document.getElementById("historyTableBody").replaceChildren(...rows);
}
