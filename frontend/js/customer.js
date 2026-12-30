/* ==========================================
   SUPPORTDESK - CUSTOMER DASHBOARD
   BACKEND API INTEGRATION
========================================== */

const API_BASE_URL = "http://127.0.0.1:8000";

const accessToken = sessionStorage.getItem("access_token");

let tickets = [];


// ==========================================
// API HELPER
// ==========================================

async function apiRequest(endpoint) {

    if (!accessToken) {
        window.location.href = "login.html";
        throw new Error("Please log in again.");
    }

    const response = await fetch(
        `${API_BASE_URL}${endpoint}`,
        {
            headers: {
                "Authorization": `Bearer ${accessToken}`
            }
        }
    );

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(data.detail || "Unable to load data.");
    }

    return data;
}


// ==========================================
// DATE FORMATTER
// ==========================================

function formatDate(date) {

    if (!date) return "-";

    return new Date(date).toLocaleDateString("en-IN");

}


// ==========================================
// LOAD CUSTOMER TICKETS
// ==========================================

async function loadCustomerTickets() {

    const ticketList = document.getElementById("ticketList");

    ticketList.innerHTML = `
        <tr>
            <td colspan="7">Loading tickets...</td>
        </tr>
    `;

    try {

        tickets = await apiRequest("/api/tickets/my");

        updateStatistics();

        displayTickets(tickets);

    } catch (error) {

        console.error(error);

        ticketList.innerHTML = `
            <tr>
                <td colspan="7">${error.message}</td>
            </tr>
        `;

    }

}


// ==========================================
// UPDATE DASHBOARD STATISTICS
// ==========================================

function updateStatistics() {

    const total = tickets.length;

    const open = tickets.filter(
        ticket => ticket.status === "Open"
    ).length;

    const progress = tickets.filter(
        ticket => ticket.status === "In Progress"
    ).length;

    const resolved = tickets.filter(
        ticket => ticket.status === "Resolved"
    ).length;

    document.getElementById("totalTickets").textContent = total;

    document.getElementById("openTickets").textContent = open;

    document.getElementById("progressTickets").textContent = progress;

    document.getElementById("resolvedTickets").textContent = resolved;

}


// ==========================================
// STATUS CSS CLASS
// ==========================================

function getStatusClass(status) {

    const statusClasses = {
        "Open": "status-open-table",
        "Assigned": "status-assigned",
        "In Progress": "status-in-progress",
        "Waiting for Customer": "status-waiting",
        "Resolved": "status-resolved-table",
        "Closed": "status-closed"
    };

    return statusClasses[status] || "status-open-table";

}


// ==========================================
// PRIORITY CSS CLASS
// ==========================================

function getPriorityClass(priority) {

    const priorityClasses = {
        "Low": "priority-low",
        "Medium": "priority-medium",
        "High": "priority-high",
        "Critical": "priority-critical"
    };

    return priorityClasses[priority] || "priority-medium";

}


// ==========================================
// DISPLAY TICKETS
// ==========================================

function displayTickets(ticketData) {

    const ticketList = document.getElementById("ticketList");

    const emptyState = document.getElementById("emptyTickets");

    ticketList.replaceChildren();

    if (ticketData.length === 0) {

        emptyState.hidden = false;
        return;

    }

    emptyState.hidden = true;

    ticketData.forEach(ticket => {

        const row = document.createElement("tr");

        const values = [
            {
                text: ticket.ticket_number,
                className: "ticket-id"
            },
            {
                text: ticket.subject
            },
            {
                text: ticket.category
            },
            {
                text: ticket.priority,
                className: "priority-badge " +
                    getPriorityClass(ticket.priority)
            },
            {
                text: ticket.status,
                className: "ticket-status " +
                    getStatusClass(ticket.status)
            },
            {
                text: formatDate(ticket.created_at)
            }
        ];

        values.forEach(value => {

            const cell = document.createElement("td");

            if (value.className) {

                const span = document.createElement("span");

                span.className = value.className;
                span.textContent = value.text;

                cell.appendChild(span);

            } else {

                cell.textContent = value.text;

            }

            row.appendChild(cell);

        });


        // View Ticket Action

        const actionCell = document.createElement("td");

        const actionLink = document.createElement("a");

        actionLink.href =
            "ticket-details.html?id=" + encodeURIComponent(ticket.id);

        actionLink.className = "ticket-action";

        actionLink.textContent = "View";

        actionCell.appendChild(actionLink);

        row.appendChild(actionCell);

        ticketList.appendChild(row);

    });

}


// ==========================================
// SEARCH AND FILTER TICKETS
// ==========================================

function filterTickets() {

    const searchValue = document
        .getElementById("ticketSearch")
        .value
        .toLowerCase()
        .trim();

    const selectedStatus = document
        .getElementById("statusFilter")
        .value;

    const filteredTickets = tickets.filter(ticket => {

        const matchesSearch =
            ticket.ticket_number.toLowerCase().includes(searchValue) ||
            ticket.subject.toLowerCase().includes(searchValue);

        const matchesStatus =
            selectedStatus === "all" ||
            ticket.status === selectedStatus;

        return matchesSearch && matchesStatus;

    });

    displayTickets(filteredTickets);

}


// ==========================================
// EVENT LISTENERS
// ==========================================

document
    .getElementById("ticketSearch")
    .addEventListener("input", filterTickets);

document
    .getElementById("statusFilter")
    .addEventListener("change", filterTickets);


// ==========================================
// LOGOUT
// ==========================================

document
    .getElementById("logoutBtn")
    .addEventListener("click", function(event) {

        event.preventDefault();

        const confirmLogout = confirm(
            "Are you sure you want to logout?"
        );

        if (confirmLogout) {

            sessionStorage.removeItem("access_token");
            sessionStorage.removeItem("currentUser");

            window.location.href = "login.html";

        }

    });


// ==========================================
// INITIALIZE DASHBOARD
// ==========================================

loadCustomerTickets();