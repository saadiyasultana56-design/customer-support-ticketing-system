/* ==========================================
   SUPPORTDESK - AGENT DASHBOARD
   BACKEND API INTEGRATION
========================================== */

document.addEventListener("DOMContentLoaded", () => {

    const API_BASE_URL = "http://127.0.0.1:8000";

    const accessToken = sessionStorage.getItem("access_token");

    const ticketTable = document.getElementById("agentTicketList");
    const searchInput = document.getElementById("agentSearch");
    const statusFilter = document.getElementById("agentStatusFilter");
    const priorityFilter = document.getElementById("agentPriorityFilter");

    let tickets = [];
    let currentUser = null;


    // ==========================================
    // API HELPER
    // ==========================================

    async function apiRequest(endpoint, options = {}) {

        if (!accessToken) {
            window.location.href = "login.html";
            throw new Error("Please log in again.");
        }

        const response = await fetch(
            `${API_BASE_URL}${endpoint}`,
            {
                ...options,
                headers: {
                    "Authorization": `Bearer ${accessToken}`,
                    ...(options.body ? {
                        "Content-Type": "application/json"
                    } : {}),
                    ...options.headers
                }
            }
        );

        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
            throw new Error(data.detail || "Request failed.");
        }

        return data;
    }


    // ==========================================
    // LOAD CURRENT USER
    // ==========================================

    async function loadCurrentUser() {

        currentUser = await apiRequest("/api/me");

        if (currentUser.role !== "support agent") {
            alert("You do not have agent access.");
            window.location.href = "login.html";
            return false;
        }

        const nameElement = document.getElementById("agentName");

        if (nameElement) {
            nameElement.textContent = currentUser.name;
        }

        return true;
    }


    // ==========================================
    // LOAD TICKETS
    // ==========================================

    async function loadTickets() {

        if (ticketTable) {
            ticketTable.innerHTML = `
                <tr>
                    <td colspan="7">Loading tickets...</td>
                </tr>
            `;
        }

        try {

            tickets = await apiRequest("/api/tickets/");

            updateStatistics();
            filterTickets();

        } catch (error) {

            console.error(error);

            if (ticketTable) {
                ticketTable.innerHTML = `
                    <tr>
                        <td colspan="7">${error.message}</td>
                    </tr>
                `;
            }

        }
    }


    // ==========================================
    // HELPER FUNCTIONS
    // ==========================================

    function setText(id, value) {

        const element = document.getElementById(id);

        if (element) {
            element.textContent = value;
        }
    }


    function formatDate(date) {

        if (!date) return "-";

        return new Date(date).toLocaleDateString("en-IN");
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
    // DASHBOARD STATISTICS
    // ==========================================

    function updateStatistics() {

        if (!currentUser) return;

        const myTickets = tickets.filter(
            ticket => ticket.agent_id === currentUser.id
        );

        const assigned = myTickets.length;

        const open = myTickets.filter(
            ticket => ticket.status === "Open" ||
                      ticket.status === "Assigned"
        ).length;

        const inProgress = myTickets.filter(
            ticket => ticket.status === "In Progress"
        ).length;

        const waiting = myTickets.filter(
            ticket => ticket.status === "Waiting for Customer"
        ).length;

        const resolved = myTickets.filter(
            ticket => ticket.status === "Resolved"
        ).length;

        setText("assignedTickets", assigned);
        setText("openTickets", open);
        setText("progressTickets", inProgress);
        setText("waitingTickets", waiting);
        setText("resolvedTickets", resolved);
    }


    // ==========================================
    // DISPLAY TICKETS
    // ==========================================

    function displayTickets(ticketData) {

        if (!ticketTable) return;

        ticketTable.replaceChildren();

        if (ticketData.length === 0) {

            const row = document.createElement("tr");
            const cell = document.createElement("td");

            cell.colSpan = 7;
            cell.textContent = "No tickets found.";
            cell.className = "empty-message";

            row.appendChild(cell);
            ticketTable.appendChild(row);

            return;
        }


        ticketData.forEach(ticket => {

            const row = document.createElement("tr");

            const idCell = document.createElement("td");
            idCell.textContent = ticket.ticket_number;

            const customerCell = document.createElement("td");
            customerCell.textContent =
                ticket.customer?.name || "Customer";

            const subjectCell = document.createElement("td");
            subjectCell.textContent = ticket.subject;

            const priorityCell = document.createElement("td");

            const priorityBadge = document.createElement("span");

            priorityBadge.className =
                `priority-badge ${getPriorityClass(ticket.priority)}`;

            priorityBadge.textContent = ticket.priority;

            priorityCell.appendChild(priorityBadge);


            const statusCell = document.createElement("td");

            const statusBadge = document.createElement("span");

            statusBadge.className =
                `status-badge ${getStatusClass(ticket.status)}`;

            statusBadge.textContent = ticket.status;

            statusCell.appendChild(statusBadge);


            const dateCell = document.createElement("td");

            dateCell.textContent = formatDate(ticket.created_at);


            // Action buttons

            const actionCell = document.createElement("td");

            const viewLink = document.createElement("a");

            viewLink.href =
                `ticket-details.html?id=${encodeURIComponent(ticket.id)}&view=agent`;

            viewLink.textContent = "View";
            viewLink.className = "btn btn-small";

            actionCell.appendChild(viewLink);


            // Claim unassigned ticket

            if (ticket.agent_id === null) {

                const claimButton = document.createElement("button");

                claimButton.type = "button";
                claimButton.textContent = "Claim";
                claimButton.className = "btn btn-small";

                claimButton.addEventListener("click", () => {
                    claimTicket(ticket.id);
                });

                actionCell.appendChild(claimButton);
            }


            // Update status for assigned tickets

            if (ticket.agent_id === currentUser.id) {

                const statusSelect = document.createElement("select");

                statusSelect.className = "agent-status-select";

                [
                    "Assigned",
                    "In Progress",
                    "Waiting for Customer",
                    "Resolved",
                    "Closed"
                ].forEach(status => {

                    const option = document.createElement("option");

                    option.value = status;
                    option.textContent = status;
                    option.selected = ticket.status === status;

                    statusSelect.appendChild(option);
                });

                statusSelect.addEventListener("change", () => {

                    updateTicketStatus(
                        ticket.id,
                        statusSelect.value
                    );

                });

                actionCell.appendChild(statusSelect);
            }


            row.append(
                idCell,
                customerCell,
                subjectCell,
                priorityCell,
                statusCell,
                dateCell,
                actionCell
            );

            ticketTable.appendChild(row);

        });
    }


    // ==========================================
    // CLAIM TICKET
    // ==========================================

    async function claimTicket(ticketId) {

        try {

            await apiRequest(
                `/api/tickets/${ticketId}/claim`,
                {
                    method: "POST"
                }
            );

            alert("Ticket claimed successfully.");

            await loadTickets();

        } catch (error) {

            alert(error.message);

            await loadTickets();
        }
    }


    // ==========================================
    // UPDATE TICKET STATUS
    // ==========================================

    async function updateTicketStatus(ticketId, newStatus) {

        try {

            await apiRequest(
                `/api/tickets/${ticketId}`,
                {
                    method: "PATCH",
                    body: JSON.stringify({
                        status: newStatus
                    })
                }
            );

            alert("Ticket status updated successfully.");

            await loadTickets();

        } catch (error) {

            alert(error.message);

            await loadTickets();
        }
    }


    // ==========================================
    // SEARCH AND FILTER
    // ==========================================

    function filterTickets() {

        const searchTerm = searchInput
            ? searchInput.value.toLowerCase().trim()
            : "";

        const selectedStatus = statusFilter
            ? statusFilter.value
            : "All";

        const selectedPriority = priorityFilter
            ? priorityFilter.value
            : "All";


        const filteredTickets = tickets.filter(ticket => {

            const customerName =
                ticket.customer?.name || "";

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

    if (searchInput) {
        searchInput.addEventListener("input", filterTickets);
    }

    if (statusFilter) {
        statusFilter.addEventListener("change", filterTickets);
    }

    if (priorityFilter) {
        priorityFilter.addEventListener("change", filterTickets);
    }


    // ==========================================
    // LOGOUT
    // ==========================================

    const logoutButton = document.getElementById("logoutBtn");

    if (logoutButton) {

        logoutButton.addEventListener("click", event => {

            event.preventDefault();

            if (confirm("Are you sure you want to logout?")) {

                sessionStorage.removeItem("access_token");
                sessionStorage.removeItem("currentUser");

                window.location.href = "login.html";
            }
        });
    }


    // ==========================================
    // INITIALIZE DASHBOARD
    // ==========================================

    async function initializeDashboard() {

        try {

            const authorized = await loadCurrentUser();

            if (!authorized) return;

            await loadTickets();

        } catch (error) {

            console.error(error);
            alert(error.message);

        }
    }

    initializeDashboard();

});