
const registerForm = document.getElementById("registerForm");
const passwordInput = document.getElementById("password");
const confirmPasswordInput = document.getElementById("confirmPassword");
const showPassword = document.getElementById("showPassword");
const messageBox = document.getElementById("message");
const registerButton = document.getElementById("registerButton");

// Display success or error messages
function showMessage(message, type) {
    messageBox.textContent = message;
    messageBox.className = `message ${type}`;
}

// Show or hide both passwords
showPassword.addEventListener("change", () => {
    const inputType = showPassword.checked
        ? "text"
        : "password";

    passwordInput.type = inputType;
    confirmPasswordInput.type = inputType;
});

// Registration form submission
registerForm.addEventListener("submit", async (event) => {

    event.preventDefault();

    const name = document.getElementById("name").value.trim();
    const email = document.getElementById("email").value.trim();
    const password = passwordInput.value;
    const confirmPassword = confirmPasswordInput.value;

    messageBox.textContent = "";

    // Validate name
    if (!name) {
        showMessage("Please enter your full name.", "error");
        return;
    }

    // Validate password length
    if (password.length < 8) {
        showMessage(
            "Password must contain at least 8 characters.",
            "error"
        );
        return;
    }

    // Validate password confirmation
    if (password !== confirmPassword) {
        showMessage("Passwords do not match.", "error");
        return;
    }

    registerButton.disabled = true;
    registerButton.textContent = "Creating account...";

    try {

        const response = await fetch("/api/auth/register", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                name,
                email,
                password
            })
        });

        const data = await response.json();

        if (!response.ok) {
            showMessage(
                data.message || "Registration failed.",
                "error"
            );
            return;
        }

        showMessage(
            "Registration successful. Please wait for administrator approval before signing in.",
            "success"
        );

        registerForm.reset();

        passwordInput.type = "password";
        confirmPasswordInput.type = "password";

    } catch (error) {

        showMessage(
            "Unable to connect to the server. Please try again.",
            "error"
        );

    } finally {

        registerButton.disabled = false;
        registerButton.textContent = "Create Account";

    }

});
