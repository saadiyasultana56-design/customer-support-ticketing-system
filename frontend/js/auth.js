const API_BASE_URL = "http://127.0.0.1:8000";

// ==========================================
// CUSTOMER REGISTRATION
// ==========================================

const registerForm = document.getElementById("registerForm");

if (registerForm) {

    registerForm.addEventListener("submit", async (event) => {

        event.preventDefault();

        const name = document.getElementById("fullName").value.trim();
        const email = document.getElementById("registerEmail").value.trim();
        const phone = document.getElementById("phone").value.trim();
        const password = document.getElementById("registerPassword").value;
        const confirmPassword = document.getElementById("confirmPassword").value;
        const message = document.getElementById("registerMessage");

        message.textContent = "";
        message.style.color = "#dc2626";

        if (password !== confirmPassword) {
            message.textContent = "Passwords do not match.";
            return;
        }

        try {

            const response = await fetch(`${API_BASE_URL}/api/auth/register`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    name,
                    email,
                    phone,
                    password
                })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.detail || "Registration failed.");
            }

            message.style.color = "#16a34a";
            message.textContent = "Registration successful! Redirecting to login...";

            registerForm.reset();

            setTimeout(() => {
                window.location.href = "login.html";
            }, 1200);

        } catch (error) {

            message.textContent = error.message;

        }

    });

}


// ==========================================
// CUSTOMER LOGIN
// ==========================================

const loginForm = document.getElementById("loginForm");

if (loginForm) {

    loginForm.addEventListener("submit", async (event) => {

        event.preventDefault();

        const email = document.getElementById("email").value.trim();
        const password = document.getElementById("password").value;

        try {

            const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ email, password })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.detail || "Login failed.");
            }

            sessionStorage.setItem("access_token", data.access_token);

            const profileResponse = await fetch(`${API_BASE_URL}/api/me`, {
                headers: {
                    "Authorization": `Bearer ${data.access_token}`
                }
            });

            const user = await profileResponse.json();

            if (!profileResponse.ok) {
                throw new Error(user.detail || "Unable to load user profile.");
            }

            sessionStorage.setItem("currentUser", JSON.stringify(user));

            if (user.role === "admin") {
                window.location.href = "admin-dashboard.html";
            } else if (user.role === "support agent") {
                window.location.href = "agent-dashboard.html";
            } else {
                window.location.href = "customer-dashboard.html";
            }

        } catch (error) {

            sessionStorage.removeItem("access_token");
            sessionStorage.removeItem("currentUser");

            alert(error.message);

        }

    });

}