const LOCATION_FIELDS = [
    "locationName",
    "customer",
    "locationType",
    "street",
    "city",
    "province",
    "postalCode",
    "contactName",
    "phone",
    "instructions"
];

const LOCATION_TYPE_LABELS = {
    "Both": "Pickup and delivery",
    "Pickup": "Pickup only",
    "Delivery": "Delivery only"
};

let editingLocationId = null;

let locationCustomers = [];

function setupLocationsModule() {
    fillProvinceSelect("locationProvince");

    setupSearchForm(
        "locationSearchForm",
        "clearLocationSearchButton",
        () => {
            document.getElementById("locationSearchInput").value = "";
            document.getElementById("locationCustomerFilter").value = "";
            document.getElementById("locationTypeFilter").value = "";
            document.getElementById("locationStatusFilter").value = "active";
        },
        loadLocations
    );

    document.getElementById("newLocationButton")
        .addEventListener("click", () => {
            openLocationForm(null);
        });

    document.getElementById("cancelLocationFormButton")
        .addEventListener("click", closeLocationForm);

    document.getElementById("locationForm")
        .addEventListener("submit", saveLocation);
}

function customerLabel(customer) {
    return customer.isActive
        ? customer.companyName
        : `${customer.companyName} (inactive)`;
}

async function loadLocationsPage() {
    try {
        locationCustomers = await apiRequest("/api/customers?status=all");

        const filter = document.getElementById("locationCustomerFilter");
        const selected = filter.value;

        fillSelect(
            filter,
            "All customers",
            [
                { _id: "none", companyName: "Shared locations", isActive: true },
                ...locationCustomers
            ],
            customerLabel,
            selected
        );
    } catch (error) {
        showPageMessage(error.message, "error");
    }

    await loadLocations();
}

async function loadLocations() {
    const search =
        document.getElementById("locationSearchInput").value.trim();

    const customer =
        document.getElementById("locationCustomerFilter").value;

    const type =
        document.getElementById("locationTypeFilter").value;

    const query = buildQuery({
        search,
        customer,
        type,
        status: document.getElementById("locationStatusFilter").value
    });

    showTableMessage("locationsTableBody", 6, "Loading locations...");

    try {
        const locations = await apiRequest(`/api/locations${query}`);

        renderLocations(locations, Boolean(search || customer || type));
    } catch (error) {
        showTableMessage(
            "locationsTableBody",
            6,
            "Locations could not be loaded."
        );

        showPageMessage(error.message, "error");
    }
}

function renderLocations(locations, isFiltered) {
    if (locations.length === 0) {
        showTableMessage(
            "locationsTableBody",
            6,
            isFiltered
                ? "No locations match your search."
                : "No locations found."
        );

        return;
    }

    const tableBody = document.getElementById("locationsTableBody");

    tableBody.replaceChildren();

    locations.forEach((location) => {
        const row = document.createElement("tr");

        const customerCell = location.customer
            ? createTextCell(
                location.customer.companyName,
                location.customer.isActive ? "" : "Customer is inactive"
            )
            : createTextCell("Shared location", "Any customer can use it");

        row.append(
            createTextCell(
                location.locationName,
                LOCATION_TYPE_LABELS[location.locationType]
            ),
            customerCell,
            createTextCell(
                location.street,
                formatCityLine(
                    location.city,
                    location.province,
                    location.postalCode
                )
            ),
            createTextCell(
                location.contactName || "No site contact",
                location.phone
            ),
            createBadgeCell(
                [createActiveBadge(location.isActive)],
                location.openOrderCount > 0
                    ? `Used by ${formatCount(location.openOrderCount, "open order")}`
                    : ""
            ),
            createActionCell([
                createButton("Edit", "secondary-button", () => {
                    openLocationForm(location);
                }),
                createActiveToggleButton(
                    location,
                    location.locationName,
                    `/api/locations/${encodeURIComponent(location._id)}/active`,
                    loadLocations
                )
            ])
        );

        tableBody.appendChild(row);
    });
}

function fillLocationCustomerSelect(selectedId) {
    const customers = locationCustomers.filter((customer) =>
        customer.isActive || customer._id === selectedId
    );

    fillSelect(
        document.getElementById("locationCustomer"),
        "Shared location (no customer)",
        customers,
        customerLabel,
        selectedId
    );
}

function openLocationForm(location) {
    editingLocationId = location ? location._id : null;

    setText(
        "locationFormTitle",
        location ? `Edit ${location.locationName}` : "New Location"
    );

    const customerId = location ? getId(location.customer) : "";

    fillLocationCustomerSelect(customerId);

    writeFormFields(
        "location",
        LOCATION_FIELDS,
        location
            ? { ...location, customer: customerId }
            : { locationType: "Both" }
    );

    openFormPanel("locationFormPanel", "locationLocationName");
}

function closeLocationForm() {
    editingLocationId = null;

    closeFormPanel("locationFormPanel", "locationForm");
}

function saveLocation(event) {
    event.preventDefault();

    const isEditing = Boolean(editingLocationId);

    saveRecord({
        url: isEditing
            ? `/api/locations/${encodeURIComponent(editingLocationId)}`
            : "/api/locations",
        method: isEditing ? "PUT" : "POST",
        body: readFormFields("location", LOCATION_FIELDS),
        buttonId: "saveLocationButton",
        onSaved: async () => {
            closeLocationForm();
            await loadLocations();
        }
    });
}
