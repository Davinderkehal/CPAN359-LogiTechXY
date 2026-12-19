const ACCOUNT_FIELDS = ["name", "email", "role"];

const ACCOUNT_STATUS_CLASSES = {
    "Active": "status-active",
    "Pending Approval": "status-pending",
    "Deactivated": "record-inactive"
};

let userAccounts = [];

let editingAccountId = null;

function setupUsersModule() {
    setupSearchForm(
        "userSearchForm",
        "clearUserSearchButton",
        () => {
            document.getElementById("userSearchForm").reset();
        },
        renderFilteredUsers
    );

    document.getElementById("newUserButton")
        .addEventListener("click", () => {
            openAccountForm(null);
        });

    document.getElementById("cancelAccountFormButton")
        .addEventListener("click", closeAccountForm);

    document.getElementById("accountForm")
        .addEventListener("submit", saveAccount);

    document.getElementById("accountShowPassword")
        .addEventListener("change", (event) => {
            document.getElementById("accountPassword").type =
                event.target.checked ? "text" : "password";
        });
}

function isOwnAccount(user) {
    return user._id === currentUser.id;
}

function getAccountStatus(user) {
    if (user.isActive) {
        return "Active";
    }

    return user.deactivatedAt ? "Deactivated" : "Pending Approval";
}

function showUsers(users) {
    userAccounts = users;

    renderFilteredUsers();
}

function renderFilteredUsers() {
    const search = document.getElementById("userSearchInput")
        .value.trim().toLowerCase();

    const role = document.getElementById("userRoleFilter").value;
    const status = document.getElementById("userStatusFilter").value;

    const matches = userAccounts.filter((user) =>
        (!search ||
            user.name.toLowerCase().includes(search) ||
            user.email.toLowerCase().includes(search)) &&
        (!role || user.role === role) &&
        (!status || getAccountStatus(user) === status)
    );

    if (matches.length === 0 && userAccounts.length > 0) {
        showTableMessage("usersTableBody", 5, "No users match your search.");
        return;
    }

    renderUsers(matches);
}

function createAccountStatusBadge(user) {
    const status = getAccountStatus(user);

    return createBadge(status, ACCOUNT_STATUS_CLASSES[status]);
}

function createAccountButtons(user) {
    const buttons = [
        createButton("Edit", "secondary-button", () => {
            openAccountForm(user);
        })
    ];

    if (!isOwnAccount(user) && getAccountStatus(user) !== "Pending Approval") {
        buttons.push(createActiveToggleButton(
            user,
            `the account for ${user.name}`,
            `/api/users/${encodeURIComponent(user._id)}/active`,
            loadUsers
        ));
    }

    return buttons;
}

function openAccountForm(user) {
    editingAccountId = user ? user._id : null;

    document.getElementById("accountForm").reset();

    setText(
        "accountFormTitle",
        user ? `Edit ${user.name}` : "New User Account"
    );

    writeFormFields("account", ACCOUNT_FIELDS, user || {});

    const passwordInput = document.getElementById("accountPassword");

    passwordInput.type = "password";
    passwordInput.required = !user;

    document.getElementById("accountPasswordField").hidden = Boolean(user);
    document.getElementById("accountShowPasswordField").hidden = Boolean(user);

    document.getElementById("accountRole").disabled =
        Boolean(user) && isOwnAccount(user);

    openFormPanel("accountFormPanel", "accountName");
}

function closeAccountForm() {
    editingAccountId = null;

    closeFormPanel("accountFormPanel", "accountForm");
}

function saveAccount(event) {
    event.preventDefault();

    const accountId = editingAccountId;
    const body = readFormFields("account", ACCOUNT_FIELDS);

    if (!accountId) {
        body.password = document.getElementById("accountPassword").value;
    }

    saveRecord({
        url: accountId
            ? `/api/users/${encodeURIComponent(accountId)}`
            : "/api/users",
        method: accountId ? "PUT" : "POST",
        body,
        buttonId: "saveAccountButton",
        onSaved: async () => {
            if (accountId === currentUser.id) {
                currentUser.name = body.name;
                setText("headerUserName", body.name);
                setText("welcomeName", body.name);
            }

            closeAccountForm();
            await loadUsers();
        }
    });
}
