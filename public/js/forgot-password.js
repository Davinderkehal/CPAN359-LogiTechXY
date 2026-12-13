
const forgotPasswordForm =
    document.getElementById("forgotPasswordForm");

const messageBox =
    document.getElementById("message");

const resetButton =
    document.getElementById("resetButton");

const demoInbox =
    document.getElementById("demoInbox");

const demoToken =
    document.getElementById("demoToken");

const copyTokenButton =
    document.getElementById("copyTokenButton");

const copyStatus =
    document.getElementById("copyStatus");

// Display success or error messages
function showMessage(message, type) {
    messageBox.textContent = message;
    messageBox.className = `message ${type}`;
}

// Copy verification token
copyTokenButton.addEventListener("click", async () => {

    try {

        await navigator.clipboard.writeText(demoToken.value);

        copyStatus.textContent =
            "Verification token copied successfully.";

    } catch (error) {

        demoToken.select();

        copyStatus.textContent =
            "Press Ctrl+C to copy the verification token.";

    }

});

// Handle password reset request
forgotPasswordForm.addEventListener("submit", async (event) => {

    event.preventDefault();

    const email = document
        .getElementById("email")
        .value.trim();

    messageBox.textContent = "";

    // Clear previous demonstration token
    demoInbox.hidden = true;
    demoToken.value = "";
    copyStatus.textContent = "";

    sessionStorage.removeItem("resetEmail");

    resetButton.disabled = true;
    resetButton.textContent = "Processing request...";

    try {

        const response = await fetch(
            "/api/auth/forgot-password",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                cache: "no-store",
                body: JSON.stringify({ email })
            }
        );

        const data = await response.json();

        if (!response.ok) {

            showMessage(
                data.message || "Unable to process request.",
                "error"
            );

            return;
        }

        sessionStorage.setItem("resetEmail", email);

        showMessage(data.message, "success");

        // Display token only when backend permits demo mode
        if (
            data.demoMode === true &&
            typeof data.demoToken === "string" &&
            /^[a-f0-9]{64}$/.test(data.demoToken)
        ) {

            demoToken.value = data.demoToken;
            demoInbox.hidden = false;

        }

    } catch (error) {

        showMessage(
            "Unable to connect to the server. Please try again.",
            "error"
        );

    } finally {

        resetButton.disabled = false;
        resetButton.textContent = "Request Password Reset";

    }

});

// Clear the displayed token when leaving the page
window.addEventListener("pagehide", () => {

    demoToken.value = "";
    demoInbox.hidden = true;
    copyStatus.textContent = "";

});
