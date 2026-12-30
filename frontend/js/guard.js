// =====================================
// SUPPORTDESK - AUTHENTICATION GUARD
// =====================================

const API_BASE_URL = "http://127.0.0.1:8000";

// Get logged-in user
function getCurrentSession() {
    try {
        return JSON.parse(sessionStorage.getItem("currentUser"));
    } catch {
        return null;
    }
}

// Protect pages based on user role
function protectPage(allowedRoles) {

    const token = sessionStorage.getItem("access_token");
    const session = getCurrentSession();

    // Check login
    if (!token || !session) {
        alert("Please login to access this page.");
        window.location.replace("login.html");
        return false;
    }

    // Check role
    if (!allowedRoles.includes(session.role)) {
        alert("Access denied! You do not have permission to access this page.");
        redirectToDashboard(session.role);
        return false;
    }

    return true;
}

// Redirect according to role
function redirectToDashboard(role) {

    const dashboards = {
        customer: "customer-dashboard.html",
        "support agent": "agent-dashboard.html",
        admin: "admin-dashboard.html"
    };

    window.location.replace(
        dashboards[role] || "login.html"
    );
}

// Logout
function logoutUser() {

    sessionStorage.removeItem("access_token");
    sessionStorage.removeItem("currentUser");

    window.location.replace("login.html");
}

// Display logged-in user information
function displayCurrentUser() {

    const session = getCurrentSession();

    if (!session) return;

    document.querySelectorAll("[data-user-name]").forEach(element => {
        element.textContent = session.name;
    });

    document.querySelectorAll("[data-user-email]").forEach(element => {
        element.textContent = session.email;
    });

    document.querySelectorAll("[data-user-role]").forEach(element => {
        element.textContent = session.role;
    });
}