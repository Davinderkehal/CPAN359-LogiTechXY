function setupReportsModule() {
    document.getElementById("reportFilterForm")
        .addEventListener("submit", (event) => {
            event.preventDefault();
            loadReport();
        });

    document.getElementById("clearReportButton")
        .addEventListener("click", () => {
            document.getElementById("reportFromDate").value = "";
            document.getElementById("reportToDate").value = "";
            loadReport();
        });

    document.getElementById("printReportButton")
        .addEventListener("click", () => {
            window.print();
        });
}

function readReportDate(inputId, endOfDay) {
    const value = document.getElementById(inputId).value;

    if (!value) {
        return null;
    }

    const [year, month, day] = value.split("-").map(Number);

    return endOfDay
        ? new Date(year, month - 1, day, 23, 59, 59, 999)
        : new Date(year, month - 1, day);
}

function formatReportDate(date) {
    return date.toLocaleDateString("en-CA", { dateStyle: "medium" });
}

function describeReportRange(from, to) {
    if (from && to) {
        return `Orders with pickup dates from ${formatReportDate(from)} to ${formatReportDate(to)}.`;
    }

    if (from) {
        return `Orders with pickup dates on or after ${formatReportDate(from)}.`;
    }

    if (to) {
        return `Orders with pickup dates on or before ${formatReportDate(to)}.`;
    }

    return "All orders.";
}

async function loadReport() {
    const from = readReportDate("reportFromDate", false);
    const to = readReportDate("reportToDate", true);

    if (from && to && from > to) {
        showPageMessage(
            "The start date must be on or before the end date.",
            "error"
        );

        return;
    }

    showMessage("", "");

    const query = buildQuery({
        from: from ? from.toISOString() : "",
        to: to ? to.toISOString() : ""
    });

    setText("reportRangeNote", "Building report...");

    try {
        const report = await apiRequest(`/api/reports/summary${query}`);

        renderReport(report);

        setText(
            "reportRangeNote",
            `${describeReportRange(from, to)} Generated ${formatDateTime(report.generatedAt)}`
        );
    } catch (error) {
        setText("reportRangeNote", "The report could not be built.");
        showPageMessage(error.message, "error");
    }
}

function createNumberCell(value) {
    const cell = document.createElement("td");

    cell.className = "number-cell";
    cell.textContent = Number(value).toLocaleString("en-CA");

    return cell;
}

function createShareCell(count, total) {
    const cell = document.createElement("td");
    const share = total > 0 ? Math.round((count / total) * 100) : 0;

    const wrapper = document.createElement("div");
    wrapper.className = "report-share";

    const bar = document.createElement("div");
    bar.className = "report-bar";

    const fill = document.createElement("span");
    fill.className = "report-bar-fill";
    fill.style.width = `${share}%`;

    const label = document.createElement("span");
    label.textContent = `${share}%`;

    bar.appendChild(fill);
    wrapper.append(bar, label);
    cell.appendChild(wrapper);

    return cell;
}

function renderReportRows(tableBodyId, columns, items, buildCells, emptyMessage) {
    if (items.length === 0) {
        showTableMessage(tableBodyId, columns, emptyMessage);
        return;
    }

    const tableBody = document.getElementById(tableBodyId);

    tableBody.replaceChildren(...items.map((item) => {
        const row = document.createElement("tr");

        row.append(...buildCells(item));

        return row;
    }));
}

function renderReport(report) {
    const totals = report.totals;

    setText("reportTotalOrders", totals.orders);
    setText("reportInProgressNote", `${totals.inProgress} still in progress`);

    setText("reportDelivered", totals.delivered);
    setText(
        "reportWeightNote",
        `${Number(totals.weightDelivered).toLocaleString("en-CA")} kg delivered`
    );

    setText("reportCompletionRate", `${totals.completionRate}%`);
    setText("reportLateOrders", totals.late);

    renderReportRows(
        "reportStatusBody",
        3,
        Object.entries(report.byStatus),
        ([status, count]) => {
            const statusCell = document.createElement("td");
            statusCell.appendChild(createStatusBadge(status));

            return [
                statusCell,
                createNumberCell(count),
                createShareCell(count, totals.orders)
            ];
        },
        "No orders found."
    );

    renderReportRows(
        "reportDriversBody",
        4,
        report.drivers,
        (driver) => [
            createTextCell(driver.name, ""),
            createNumberCell(driver.active),
            createNumberCell(driver.delivered),
            createNumberCell(driver.total)
        ],
        "No active drivers."
    );

    renderReportRows(
        "reportCustomersBody",
        5,
        report.customers,
        (customer) => [
            createTextCell(customer.name, ""),
            createNumberCell(customer.open),
            createNumberCell(customer.delivered),
            createNumberCell(customer.cancelled),
            createNumberCell(customer.total)
        ],
        "No customer orders in this period."
    );

    const equipment = report.equipment;

    setText(
        "reportEquipmentNote",
        `${equipment.inUse} of ${formatCount(equipment.total, "active unit")} on orders right now (${equipment.utilization}% in use).`
    );

    renderReportRows(
        "reportEquipmentBody",
        5,
        equipment.byType,
        (row) => [
            createTextCell(row.type, ""),
            createNumberCell(row.total),
            createNumberCell(row.Available),
            createNumberCell(row.Assigned),
            createNumberCell(row.Maintenance)
        ],
        "No active equipment."
    );

    renderReportRows(
        "reportLateBody",
        5,
        report.lateOrders,
        (order) => {
            const statusCell = document.createElement("td");
            statusCell.appendChild(createStatusBadge(order.status));

            return [
                createTextCell(order.orderNumber, ""),
                createTextCell(order.customerName, ""),
                createTextCell(order.driverName || "Not assigned", ""),
                statusCell,
                createTextCell(formatDateTime(order.deliveryDate), "")
            ];
        },
        "No late orders. Everything is on schedule."
    );
}
