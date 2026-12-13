const loginForm = document.getElementById("loginForm");
const passwordInput = document.getElementById("password");
const showPassword = document.getElementById("showPassword");
const messageBox = document.getElementById("message");
const loginButton = document.getElementById("loginButton");

// Display success or error messages
function showMessage(message, type) {
  messageBox.textContent = message;
  messageBox.className = `message ${type}`;
}

// Show or hide password
if (showPassword && passwordInput) {
  showPassword.addEventListener("change", () => {
    passwordInput.type = showPassword.checked ? "text" : "password";
  });
}

// Login form submission
if (loginForm) {
  loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = document.getElementById("email").value.trim();

    const password = passwordInput.value;

    messageBox.textContent = "";
    loginButton.disabled = true;
    loginButton.textContent = "Signing in...";

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email,
          password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        let errorMessage = data.message || "Login failed.";

        if (typeof data.attemptsRemaining === "number") {
          errorMessage += ` Attempts remaining: ${data.attemptsRemaining}.`;
        }

        showMessage(errorMessage, "error");
        return;
      }

      // Store authentication for the current browser session
      sessionStorage.setItem("token", data.token);

      sessionStorage.setItem("user", JSON.stringify(data.user));

      showMessage(`Login successful. Welcome, ${data.user.name}!`, "success");

      passwordInput.value = "";

      // Redirect to the common dashboard
      window.location.replace("/dashboard.html");
    } catch (error) {
      showMessage(
        "Unable to connect to the server. Please try again.",
        "error",
      );
    } finally {
      loginButton.disabled = false;
      loginButton.textContent = "Sign In";
    }
  });
}
