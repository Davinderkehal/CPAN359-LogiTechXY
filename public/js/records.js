const PROVINCES = [
    "AB", "BC", "MB", "NB", "NL", "NS", "NT",
    "NU", "ON", "PE", "QC", "SK", "YT"
];

function fieldElement(prefix, field) {
    return document.getElementById(
        prefix + field.charAt(0).toUpperCase() + field.slice(1)
    );
}

function readFormFields(prefix, fields) {
    const values = {};

    fields.forEach((field) => {
        values[field] = fieldElement(prefix, field).value.trim();
    });

    return values;
}

function writeFormFields(prefix, fields, values) {
    fields.forEach((field) => {
        const value = values[field];

        fieldElement(prefix, field).value =
            value === undefined || value === null ? "" : value;
    });
}

function fillProvinceSelect(selectId) {
    fillSelect(
        document.getElementById(selectId),
        "Select province",
        PROVINCES.map((code) => ({ _id: code })),
        (item) => item._id,
        ""
    );
}

function openFormPanel(panelId, firstFieldId) {
    const panel = document.getElementById(panelId);

    panel.hidden = false;
    panel.scrollIntoView({ behavior: "smooth", block: "start" });

    document.getElementById(firstFieldId)
        .focus({ preventScroll: true });
}

function closeFormPanel(panelId, formId) {
    document.getElementById(formId).reset();
    document.getElementById(panelId).hidden = true;
}

function setupSearchForm(formId, clearButtonId, resetFilters, load) {
    document.getElementById(formId)
        .addEventListener("submit", (event) => {
            event.preventDefault();
            load();
        });

    document.getElementById(clearButtonId)
        .addEventListener("click", () => {
            resetFilters();
            load();
        });
}

function setupDashboardCards() {
    document.querySelectorAll(".card-link").forEach((button) => {
        button.addEventListener("click", () => {
            const { open, filter, value } = button.dataset;

            document.querySelector(`#${open}Section form[role="search"]`)
                .reset();

            if (filter) {
                document.getElementById(filter).value = value;
            }

            openSection(
                document.querySelector(`.nav-link[data-section="${open}"]`)
            );

            window.scrollTo(0, 0);
        });
    });
}

function formatRole(role) {
    return role === "admin"
        ? "Administrator"
        : role.charAt(0).toUpperCase() + role.slice(1);
}

function createButton(text, className, onClick) {
    const button = document.createElement("button");

    button.type = "button";
    button.className = className;
    button.textContent = text;

    button.addEventListener("click", () => {
        onClick(button);
    });

    return button;
}

function createBadge(text, className) {
    const badge = document.createElement("span");

    badge.className = `status-badge ${className}`;
    badge.textContent = text;

    return badge;
}

function createBadgeCell(badges, detailText) {
    const cell = document.createElement("td");
    const wrapper = document.createElement("div");

    wrapper.className = "badge-group";
    wrapper.append(...badges);

    cell.appendChild(wrapper);

    if (detailText) {
        const detail = document.createElement("div");

        detail.className = "cell-detail";
        detail.textContent = detailText;

        cell.appendChild(detail);
    }

    return cell;
}

function createActiveBadge(isActive) {
    return isActive
        ? createBadge("Active", "status-active")
        : createBadge("Inactive", "record-inactive");
}

function createActionCell(buttons) {
    const cell = document.createElement("td");

    cell.className = "action-cell";
    cell.append(...buttons);

    return cell;
}

function formatCount(count, singular, plural) {
    return `${count} ${count === 1 ? singular : plural || `${singular}s`}`;
}

function formatCityLine(city, province, postalCode) {
    return [
        city,
        [province, postalCode].filter(Boolean).join(" ")
    ]
        .filter(Boolean)
        .join(", ");
}

function buildQuery(values) {
    const params = new URLSearchParams();

    Object.entries(values).forEach(([key, value]) => {
        if (value) {
            params.set(key, value);
        }
    });

    const query = params.toString();

    return query ? `?${query}` : "";
}

async function saveRecord(options) {
    const button = document.getElementById(options.buttonId);
    const buttonText = button.textContent;

    button.disabled = true;
    button.textContent = "Saving...";

    try {
        const data = await apiRequest(options.url, {
            method: options.method,
            body: JSON.stringify(options.body)
        });

        showPageMessage(data.message, "success");

        await options.onSaved();
    } catch (error) {
        showPageMessage(error.message, "error");
    } finally {
        button.disabled = false;
        button.textContent = buttonText;
    }
}

async function sendRecordChange(options) {
    if (!window.confirm(options.question)) {
        return;
    }

    options.button.disabled = true;

    try {
        const data = await apiRequest(options.url, {
            method: "PATCH",
            body: JSON.stringify(options.body)
        });

        showPageMessage(data.message, "success");

        await options.reload();
    } catch (error) {
        showPageMessage(error.message, "error");

        options.button.disabled = false;
    }
}

function createActiveToggleButton(record, name, url, reload) {
    const isActive = record.isActive;

    return createButton(
        isActive ? "Deactivate" : "Reactivate",
        isActive ? "danger-button" : "approve-button",
        (button) => {
            sendRecordChange({
                question: `${isActive ? "Deactivate" : "Reactivate"} ${name}?`,
                url,
                body: { isActive: !isActive },
                button,
                reload
            });
        }
    );
}
