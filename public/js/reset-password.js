
const resetPasswordForm =
    document.getElementById("resetPasswordForm");

const emailInput =
    document.getElementById("email");

const tokenInput =
    document.getElementById("token");

const newPasswordInput =
    document.getElementById("newPassword");

const confirmPasswordInput =
    document.getElementById("confirmPassword");

const showPassword =
    document.getElementById("showPassword");

const messageBox =
    document.getElementById("message");

const resetButton =
    document.getElementById("resetButton");

// Automatically populate the previously entered email
emailInput.value =
    sessionStorage.getItem("resetEmail") || "";

// Display success or error messages
function showMessage(message, type) {
    messageBox.textContent = message;
    messageBox.className = `message ${type}`;
}

// Show or hide passwords
showPassword.addEventListener("change", () => {

    const inputType = showPassword.checked
        ? "text"
        : "password";

    newPasswordInput.type = inputType;
    confirmPasswordInput.type = inputType;

});

// Handle password reset
resetPasswordForm.addEventListener("submit", async (event) => {

    event.preventDefault();

    const email = emailInput.value.trim();
    const token = tokenInput.value.trim();
    const newPassword = newPasswordInput.value;
    const confirmPassword = confirmPasswordInput.value;

    messageBox.textContent = "";

    // Validate verification token
    if (!/^[a-f0-9]{64}$/.test(token)) {
        showMessage(
            "Please enter a valid verification token.",
            "error"
        );
        return;
    }

    // Validate password length
    if (newPassword.length < 8) {
        showMessage(
            "Password must contain at least 8 characters.",
            "error"
        );
        return;
    }

    // Validate password confirmation
    if (newPassword !== confirmPassword) {
        showMessage(
            "Passwords do not match.",
            "error"
        );
        return;
    }

    resetButton.disabled = true;
    resetButton.textContent = "Resetting password...";

    try {

        const response = await fetch(
            "/api/auth/reset-password",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    email,
                    token,
                    newPassword,
                    confirmPassword
                })
            }
        );

        const data = await response.json();

        if (!response.ok) {
            showMessage(
                data.message || "Password reset failed.",
                "error"
            );
            return;
        }

        showMessage(
            data.message + " Please return to Sign In.",
            "success"
        );

        // Clear sensitive information
        resetPasswordForm.reset();

        newPasswordInput.type = "password";
        confirmPasswordInput.type = "password";

        sessionStorage.removeItem("resetEmail");
        sessionStorage.removeItem("token");
        sessionStorage.removeItem("user");

    } catch (error) {

        showMessage(
            "Unable to connect to the server. Please try again.",
            "error"
        );

    } finally {

        resetButton.disabled = false;
        resetButton.textContent = "Reset Password";

    }

});
