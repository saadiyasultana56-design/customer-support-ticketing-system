/* ==========================================
   SUPPORTDESK - TICKET MANAGEMENT
   BACKEND API INTEGRATION
========================================== */

const API_BASE_URL = "http://127.0.0.1:8000";

const accessToken = sessionStorage.getItem("access_token");

const currentUser = JSON.parse(
    sessionStorage.getItem("currentUser") || "null"
);


// Common API Helper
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
                "Content-Type": "application/json",
                "Authorization": `Bearer ${accessToken}`,
                ...options.headers
            }
        }
    );

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(
            data.detail || "Something went wrong."
        );
    }

    return data;
}


// Date Formatter
function formatDate(date) {

    if (!date) return "Date unavailable";

    return new Date(date).toLocaleString("en-IN");
}


// Status CSS Class
function getTicketStatusClass(status) {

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


/* ==========================================
   MODULE 1: CREATE NEW TICKET
========================================== */

const createTicketForm = document.getElementById(
    "createTicketForm"
);

if (createTicketForm) {

    const description = document.getElementById("description");
    const charCount = document.getElementById("charCount");
    const attachment = document.getElementById("attachment");
    const fileName = document.getElementById("fileName");
    const message = document.getElementById("ticketMessage");


    // Character Counter
    description.addEventListener("input", function () {

        charCount.textContent =
            description.value.length + " / 2000";

    });


    // Attachment Validation
    attachment.addEventListener("change", function () {

        const file = attachment.files[0];

        fileName.textContent = "";
        message.textContent = "";

        if (!file) return;

        const allowedTypes = [
            "application/pdf",
            "image/png",
            "image/jpeg",
            "application/msword",
            "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        ];

        const maxSize = 5 * 1024 * 1024;

        if (!allowedTypes.includes(file.type)) {

            message.textContent = "Invalid file format.";
            attachment.value = "";
            return;
        }

        if (file.size > maxSize) {

            message.textContent =
                "File size must not exceed 5 MB.";

            attachment.value = "";
            return;
        }

        fileName.textContent =
            "Selected file: " + file.name;

    });


    // Create Ticket
    createTicketForm.addEventListener("submit", async function (event) {

        event.preventDefault();

        message.style.color = "#dc2626";
        message.textContent = "";

        const subject = document
            .getElementById("subject")
            .value.trim();

        const category = document
            .getElementById("category")
            .value;

        const priority = document
            .getElementById("priority")
            .value;

        const issueDescription = description.value.trim();

        const file = attachment.files[0];


        if (!subject || !category || !priority || !issueDescription) {

            message.textContent =
                "Please complete all required fields.";

            return;
        }

        if (subject.length < 5) {

            message.textContent =
                "Subject must contain at least 5 characters.";

            return;
        }

        if (issueDescription.length < 20) {

            message.textContent =
                "Description must contain at least 20 characters.";

            return;
        }

        if (file) {

            const allowedTypes = [
                "application/pdf",
                "image/png",
                "image/jpeg",
                "application/msword",
                "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            ];

            if (
                !allowedTypes.includes(file.type) ||
                file.size > 5 * 1024 * 1024
            ) {

                message.textContent =
                    "Please select a valid attachment.";

                return;
            }

            message.textContent =
                "Attachments are not connected to the backend yet.";

            return;
        }


        try {

            const ticket = await apiRequest("/api/tickets/", {
                method: "POST",
                body: JSON.stringify({
                    subject,
                    category,
                    priority,
                    description: issueDescription
                })
            });

            message.style.color = "#16a34a";

            message.textContent =
                "Ticket created successfully! " +
                ticket.ticket_number;

            createTicketForm.reset();

            charCount.textContent = "0 / 2000";
            fileName.textContent = "";

            setTimeout(() => {

                window.location.href =
                    "ticket-details.html?id=" + ticket.id;

            }, 1000);

        } catch (error) {

            message.style.color = "#dc2626";
            message.textContent = error.message;

        }

    });

}


/* ==========================================
   MODULE 2: LOAD TICKET DETAILS
========================================== */

const conversationList = document.getElementById(
    "conversationList"
);

if (conversationList) {

    const urlParams = new URLSearchParams(
        window.location.search
    );

    const ticketId = urlParams.get("id");

    const ticketIdElement = document.getElementById("detailTicketId");
    const subjectElement = document.getElementById("detailSubject");
    const dateElement = document.getElementById("detailDate");
    const statusElement = document.getElementById("detailStatus");
    const descriptionElement = document.getElementById("detailDescription");
    const categoryElement = document.getElementById("detailCategory");
    const priorityElement = document.getElementById("detailPriority");
    const agentElement = document.getElementById("detailAgent");

    let selectedTicket = null;


    // Load Ticket From Backend
    async function loadTicketDetails() {

        if (!ticketId) {
            showTicketNotFound();
            return;
        }

        try {

            selectedTicket = await apiRequest(
                `/api/tickets/${encodeURIComponent(ticketId)}`
            );

            ticketIdElement.textContent =
                "#" + selectedTicket.ticket_number;

            subjectElement.textContent =
                selectedTicket.subject;

            dateElement.textContent =
                "Created on " + formatDate(selectedTicket.created_at);

            descriptionElement.textContent =
                selectedTicket.description;

            categoryElement.textContent =
                selectedTicket.category;

            priorityElement.textContent =
                selectedTicket.priority;

            agentElement.textContent =
                selectedTicket.agent?.name || "Not Assigned";


            statusElement.textContent =
                selectedTicket.status;

            statusElement.className =
                "ticket-status " +
                getTicketStatusClass(selectedTicket.status);


            document.getElementById("sideTicketId").textContent =
                selectedTicket.ticket_number;

            document.getElementById("sideStatus").textContent =
                selectedTicket.status;

            document.getElementById("sidePriority").textContent =
                selectedTicket.priority;

            document.getElementById("sideDate").textContent =
                formatDate(selectedTicket.created_at);

            document.getElementById("sideAgent").textContent =
                selectedTicket.agent?.name || "Not Assigned";


            await loadConversation();

        } catch (error) {

            console.error(error);
            showTicketNotFound();

        }

    }


    function showTicketNotFound() {

        const grid = document.querySelector(".ticket-detail-grid");

        if (grid) {

            grid.innerHTML = `
                <div class="detail-card">
                    <h3>Ticket Not Found</h3>
                    <p>
                        The requested ticket could not be found.
                    </p>
                    <a href="customer-dashboard.html"
                       class="btn btn-primary">
                        Back to Dashboard
                    </a>
                </div>
            `;

        }

    }


    /* ======================================
       MODULE 3: LOAD CONVERSATION
    ====================================== */

    async function loadConversation() {

        try {

            const replies = await apiRequest(
                `/api/comments/${selectedTicket.id}`
            );

            displayConversation(replies);

        } catch (error) {

            console.error("Unable to load comments:", error);

            conversationList.textContent =
                "Unable to load conversation.";

        }

    }


    function displayConversation(replies) {

        conversationList.replaceChildren();

        if (!replies || replies.length === 0) {

            const emptyMessage = document.createElement("p");

            emptyMessage.textContent =
                "No replies yet. Start the conversation below.";

            emptyMessage.style.color = "#94a3b8";

            conversationList.appendChild(emptyMessage);

            return;
        }


        replies.forEach(reply => {

            const message = document.createElement("div");

            const authorName = reply.author?.name || "User";

            const authorRole = reply.author?.role || "customer";

            message.className =
                "chat-message " +
                (authorRole === "customer"
                    ? "customer-message"
                    : "agent-message");


            const avatar = document.createElement("div");

            avatar.className = "chat-avatar";

            avatar.textContent = authorName
                .split(" ")
                .map(word => word[0])
                .join("")
                .substring(0, 2)
                .toUpperCase();


            const content = document.createElement("div");

            content.className = "chat-content";


            const header = document.createElement("div");

            header.className = "chat-header";


            const name = document.createElement("strong");

            name.textContent = authorName;


            const role = document.createElement("span");

            role.textContent =
                authorRole === "customer"
                    ? "Customer"
                    : authorRole === "support agent"
                        ? "Support Agent"
                        : "Admin";


            header.appendChild(name);
            header.appendChild(role);


            const bubble = document.createElement("div");

            bubble.className = "chat-bubble";

            bubble.textContent = reply.message;


            const time = document.createElement("small");

            time.textContent = formatDate(reply.created_at);


            content.appendChild(header);
            content.appendChild(bubble);
            content.appendChild(time);

            message.appendChild(avatar);
            message.appendChild(content);

            conversationList.appendChild(message);

        });

    }


    /* ======================================
       MODULE 4: CUSTOMER REPLY
    ====================================== */

    const replyForm = document.getElementById("replyForm");

    const replyMessage = document.getElementById("replyMessage");

    const replyCount = document.getElementById("replyCount");

    const replyFeedback = document.getElementById("replyFeedback");


    replyMessage.addEventListener("input", function () {

        replyCount.textContent =
            replyMessage.value.length + " / 2000";

    });


    replyForm.addEventListener("submit", async function (event) {

        event.preventDefault();

        const message = replyMessage.value.trim();

        replyFeedback.style.color = "#dc2626";
        replyFeedback.textContent = "";


        if (!selectedTicket) {

            replyFeedback.textContent =
                "Ticket not found.";

            return;
        }

        if (!message || message.length < 2) {

            replyFeedback.textContent =
                "Please enter a message with at least 2 characters.";

            return;
        }

        if (
            selectedTicket.status === "Resolved" ||
            selectedTicket.status === "Closed"
        ) {

            replyFeedback.textContent =
                "This ticket is closed for replies.";

            return;
        }


        try {

            await apiRequest(
                `/api/comments/${selectedTicket.id}`,
                {
                    method: "POST",
                    body: JSON.stringify({
                        message
                    })
                }
            );

            await loadConversation();

            replyForm.reset();

            replyCount.textContent = "0 / 2000";

            replyFeedback.style.color = "#16a34a";

            replyFeedback.textContent =
                "Your reply has been added successfully.";

        } catch (error) {

            replyFeedback.textContent = error.message;

        }

    });


    // Initialize Ticket Details Page
    loadTicketDetails();

}