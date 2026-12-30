/* ==========================================
   SUPPORTDESK - ADMIN DASHBOARD
   BACKEND API INTEGRATION
========================================== */

document.addEventListener("DOMContentLoaded", () => {

    const API_BASE_URL = "http://127.0.0.1:8000";
    const accessToken = sessionStorage.getItem("access_token");

    let tickets = [];
    let users = [];
    let agents = [];


    // ==========================================
    // API HELPER
    // ==========================================

    async function apiRequest(endpoint, options = {}) {

        if (!accessToken) {
            window.location.href = "login.html";
            throw new Error("Please log in again.");
        }

        const response = await fetch(`${API_BASE_URL}${endpoint}`, {
            ...options,
            headers: {
                "Authorization": `Bearer ${accessToken}`,
                ...(options.body ? {
                    "Content-Type": "application/json"
                } : {}),
                ...options.headers
            }
        });

        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
            throw new Error(data.detail || "Request failed.");
        }

        return data;
    }


    // ==========================================
    // HELPER FUNCTIONS
    // ==========================================

    function setText(id, value) {
        const element = document.getElementById(id);

        if (element) {
            element.textContent = value ?? 0;
        }
    }


    function formatDate(date) {
        if (!date) return "-";

        return new Date(date).toLocaleDateString("en-IN");
    }


    function createCell(value) {
        const cell = document.createElement("td");
        cell.textContent = value ?? "-";
        return cell;
    }


    function getStatusClass(status) {

        const classes = {
            "Open": "status-open-table",
            "Assigned": "status-assigned",
            "In Progress": "status-in-progress",
            "Waiting for Customer": "status-waiting",
            "Resolved": "status-resolved-table",
            "Closed": "status-closed"
        };

        return classes[status] || "status-open-table";
    }


    function getPriorityClass(priority) {

        const classes = {
            "Low": "priority-low",
            "Medium": "priority-medium",
            "High": "priority-high",
            "Critical": "priority-critical"
        };

        return classes[priority] || "priority-medium";
    }


    // ==========================================
    // LOAD ADMIN DATA
    // ==========================================

    async function loadDashboard() {

        try {

            const profile = await apiRequest("/api/me");

            if (profile.role !== "admin") {
                alert("Admin access required.");
                window.location.href = "login.html";
                return;
            }

            const [dashboard, ticketData, userData, agentData, workloadData] =
                await Promise.all([
                    apiRequest("/api/admin/dashboard"),
                    apiRequest("/api/tickets/"),
                    apiRequest("/api/users/"),
                    apiRequest("/api/admin/agents"),
                    apiRequest("/api/admin/reports/agent-workload")
                ]);

            tickets = ticketData;
            users = userData;
            agents = agentData;

            updateStatistics(dashboard);
            displayTickets(tickets);
            displayUsers(users);
            displayAgents(workloadData);

        } catch (error) {

            console.error("Admin dashboard error:", error);

            alert(error.message);

        }
    }


    // ==========================================
    // UPDATE DASHBOARD STATISTICS
    // ==========================================

    function updateStatistics(data) {

        setText("adminTotalTickets", data.total_tickets);
        setText("adminOpenTickets", data.open_tickets);
        setText("adminProgressTickets", data.in_progress_tickets);
        setText("adminResolvedTickets", data.resolved_tickets);
        setText("adminTotalUsers", data.total_users);

    }


    // ==========================================
    // DISPLAY ALL TICKETS
    // ==========================================

    function displayTickets(ticketData) {

        const table = document.getElementById("adminTicketList");

        if (!table) return;

        table.replaceChildren();

        if (ticketData.length === 0) {

            const row = document.createElement("tr");
            const cell = createCell("No tickets available.");

            cell.colSpan = 8;
            cell.className = "admin-empty-message";

            row.appendChild(cell);
            table.appendChild(row);

            return;
        }


        ticketData.forEach(ticket => {

            const row = document.createElement("tr");

            row.appendChild(createCell(ticket.ticket_number));
            row.appendChild(createCell(ticket.customer?.name || "Customer"));
            row.appendChild(createCell(ticket.subject));


            // Priority

            const priorityCell = document.createElement("td");
            const priorityBadge = document.createElement("span");

            priorityBadge.className =
                `priority-badge ${getPriorityClass(ticket.priority)}`;

            priorityBadge.textContent = ticket.priority;

            priorityCell.appendChild(priorityBadge);
            row.appendChild(priorityCell);


            // Status

            const statusCell = document.createElement("td");
            const statusBadge = document.createElement("span");

            statusBadge.className =
                `status-badge ${getStatusClass(ticket.status)}`;

            statusBadge.textContent = ticket.status;

            statusCell.appendChild(statusBadge);
            row.appendChild(statusCell);


            row.appendChild(
                createCell(ticket.agent?.name || "Not Assigned")
            );

            row.appendChild(createCell(formatDate(ticket.created_at)));


            // View action

            const actionCell = document.createElement("td");
            const viewLink = document.createElement("a");

            viewLink.href =
                `ticket-details.html?id=${encodeURIComponent(ticket.id)}&view=admin`;

            viewLink.textContent = "View";
            viewLink.className = "admin-action-btn";

            actionCell.appendChild(viewLink);
            row.appendChild(actionCell);

            table.appendChild(row);

        });

    }


    // ==========================================
    // DISPLAY USERS
    // ==========================================

    function displayUsers(userData) {

        const table = document.getElementById("adminUserList");

        if (!table) return;

        table.replaceChildren();

        if (userData.length === 0) {

            const row = document.createElement("tr");
            const cell = createCell("No registered users available.");

            cell.colSpan = 5;
            cell.className = "admin-empty-message";

            row.appendChild(cell);
            table.appendChild(row);

            return;
        }


        userData.forEach(user => {

            const row = document.createElement("tr");

            row.appendChild(createCell(user.name));
            row.appendChild(createCell(user.email));
            row.appendChild(createCell(user.phone || "-"));


            // Role

            const roleCell = document.createElement("td");
            const roleBadge = document.createElement("span");

            const role = String(user.role?.name || "customer").toLowerCase();

            roleBadge.className = "role-badge";

            if (role === "support agent") {
                roleBadge.classList.add("role-agent");
                roleBadge.textContent = "Support Agent";
            } else if (role === "admin") {
                roleBadge.classList.add("role-admin");
                roleBadge.textContent = "Admin";
            } else {
                roleBadge.classList.add("role-customer");
                roleBadge.textContent = "Customer";
            }

            roleCell.appendChild(roleBadge);
            row.appendChild(roleCell);


            // Account status

            const statusCell = document.createElement("td");
            const statusBadge = document.createElement("span");

            statusBadge.className = user.is_active
                ? "user-status user-active"
                : "user-status user-inactive";

            statusBadge.textContent = user.is_active
                ? "Active"
                : "Inactive";

            statusCell.appendChild(statusBadge);
            row.appendChild(statusCell);

            table.appendChild(row);

        });

    }


    // ==========================================
    // DISPLAY AGENT WORKLOAD
    // ==========================================

    function displayAgents(workloadData) {

        const table = document.getElementById("adminAgentList");

        if (!table) return;

        table.replaceChildren();

        if (workloadData.length === 0) {

            const row = document.createElement("tr");
            const cell = createCell("No agents available.");

            cell.colSpan = 5;
            cell.className = "admin-empty-message";

            row.appendChild(cell);
            table.appendChild(row);

            return;
        }


        workloadData.forEach(agent => {

            const agentInfo = agents.find(
                item => item.id === agent.agent_id
            );

            const row = document.createElement("tr");

            row.appendChild(createCell(agent.agent_name));

            const assignedCell = createCell(agent.assigned_tickets);
            assignedCell.className = "agent-workload";

            row.appendChild(assignedCell);
            row.appendChild(createCell(agent.pending_tickets));
            row.appendChild(createCell(agent.resolved_tickets));


            const actionCell = document.createElement("td");

            if (agentInfo?.email) {

                const emailLink = document.createElement("a");

                emailLink.href = `mailto:${agentInfo.email}`;
                emailLink.textContent = "Contact";
                emailLink.className = "admin-action-btn";

                actionCell.appendChild(emailLink);

            } else {

                actionCell.textContent = "-";

            }

            row.appendChild(actionCell);
            table.appendChild(row);

        });

    }


    // ==========================================
    // SEARCH AND FILTER TICKETS
    // ==========================================

    function filterTickets() {

        const searchElement = document.getElementById("adminTicketSearch");
        const statusElement = document.getElementById("adminStatusFilter");
        const priorityElement = document.getElementById("adminPriorityFilter");

        const searchTerm = searchElement
            ? searchElement.value.toLowerCase().trim()
            : "";

        const selectedStatus = statusElement
            ? statusElement.value
            : "All";

        const selectedPriority = priorityElement
            ? priorityElement.value
            : "All";


        const filteredTickets = tickets.filter(ticket => {

            const customerName = ticket.customer?.name || "";

            const matchesSearch =
                String(ticket.ticket_number).toLowerCase().includes(searchTerm) ||
                String(ticket.subject).toLowerCase().includes(searchTerm) ||
                customerName.toLowerCase().includes(searchTerm);

            const matchesStatus =
                selectedStatus === "All" ||
                ticket.status === selectedStatus;

            const matchesPriority =
                selectedPriority === "All" ||
                ticket.priority === selectedPriority;

            return matchesSearch &&
                   matchesStatus &&
                   matchesPriority;

        });

        displayTickets(filteredTickets);

    }


    // ==========================================
    // EVENT LISTENERS
    // ==========================================

    document
        .getElementById("adminTicketSearch")
        ?.addEventListener("input", filterTickets);

    document
        .getElementById("adminStatusFilter")
        ?.addEventListener("change", filterTickets);

    document
        .getElementById("adminPriorityFilter")
        ?.addEventListener("change", filterTickets);


    // ==========================================
    // LOGOUT
    // ==========================================

    const logoutLink = document.getElementById("adminLogout");

    if (logoutLink) {

        logoutLink.addEventListener("click", event => {

            event.preventDefault();

            if (confirm("Are you sure you want to logout?")) {

                sessionStorage.removeItem("access_token");
                sessionStorage.removeItem("currentUser");

                window.location.href = "login.html";

            }

        });

    }


    // ==========================================
    // INITIALIZE
    // ==========================================

    loadDashboard();

});