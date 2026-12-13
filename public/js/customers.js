const CUSTOMER_FIELDS = [
    "companyName",
    "contactName",
    "email",
    "phone",
    "street",
    "city",
    "province",
    "postalCode"
];

let editingCustomerId = null;

function setupCustomersModule() {
    fillProvinceSelect("customerProvince");

    setupSearchForm(
        "customerSearchForm",
        "clearCustomerSearchButton",
        () => {
            document.getElementById("customerSearchInput").value = "";
            document.getElementById("customerStatusFilter").value = "active";
        },
        loadCustomers
    );

    document.getElementById("newCustomerButton")
        .addEventListener("click", () => {
            openCustomerForm(null);
        });

    document.getElementById("cancelCustomerFormButton")
        .addEventListener("click", closeCustomerForm);

    document.getElementById("customerForm")
        .addEventListener("submit", saveCustomer);
}

async function loadCustomers() {
    const search =
        document.getElementById("customerSearchInput").value.trim();

    const query = buildQuery({
        search,
        status: document.getElementById("customerStatusFilter").value
    });

    showTableMessage("customersTableBody", 6, "Loading customers...");

    try {
        const customers = await apiRequest(`/api/customers${query}`);

        renderCustomers(customers, Boolean(search));
    } catch (error) {
        showTableMessage(
            "customersTableBody",
            6,
            "Customers could not be loaded."
        );

        showPageMessage(error.message, "error");
    }
}

function renderCustomers(customers, isSearch) {
    if (customers.length === 0) {
        showTableMessage(
            "customersTableBody",
            6,
            isSearch
                ? "No customers match your search."
                : "No customers found."
        );

        return;
    }

    const tableBody = document.getElementById("customersTableBody");

    tableBody.replaceChildren();

    customers.forEach((customer) => {
        const address = customer.address || {};
        const row = document.createElement("tr");

        const cityLine = formatCityLine(
            address.city,
            address.province,
            address.postalCode
        );

        const ordersCell = createTextCell(
            formatCount(customer.openOrderCount, "open order"),
            `${formatCount(customer.orderCount, "order")} in total, ` +
            formatCount(customer.locationCount, "location")
        );

        row.append(
            createTextCell(customer.companyName, customer.email),
            createTextCell(customer.contactName, customer.phone),
            createTextCell(
                address.street || cityLine || "No address on file",
                address.street ? cityLine : ""
            ),
            ordersCell,
            createBadgeCell([createActiveBadge(customer.isActive)]),
            createActionCell([
                createButton("Edit", "secondary-button", () => {
                    openCustomerForm(customer);
                }),
                createActiveToggleButton(
                    customer,
                    customer.companyName,
                    `/api/customers/${encodeURIComponent(customer._id)}/active`,
                    loadCustomers
                )
            ])
        );

        tableBody.appendChild(row);
    });
}

function openCustomerForm(customer) {
    editingCustomerId = customer ? customer._id : null;

    setText(
        "customerFormTitle",
        customer ? `Edit ${customer.companyName}` : "New Customer"
    );

    writeFormFields(
        "customer",
        CUSTOMER_FIELDS,
        customer ? { ...customer, ...(customer.address || {}) } : {}
    );

    openFormPanel("customerFormPanel", "customerCompanyName");
}

function closeCustomerForm() {
    editingCustomerId = null;

    closeFormPanel("customerFormPanel", "customerForm");
}

function saveCustomer(event) {
    event.preventDefault();

    const isEditing = Boolean(editingCustomerId);

    saveRecord({
        url: isEditing
            ? `/api/customers/${encodeURIComponent(editingCustomerId)}`
            : "/api/customers",
        method: isEditing ? "PUT" : "POST",
        body: readFormFields("customer", CUSTOMER_FIELDS),
        buttonId: "saveCustomerButton",
        onSaved: async () => {
            closeCustomerForm();
            await loadCustomers();
        }
    });
}
