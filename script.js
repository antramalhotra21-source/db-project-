
// ======================================
// DB ACCESS GOVERNANCE SYSTEM
// JavaScript Application Logic
// ======================================

// DEMO DATA

const defaultUsers = [
    {id: 1, name: "Ankit", department: "Development", role: "Developer", status: "Active"},
    {id: 2, name: "Priya", department: "Finance", role: "Accountant", status: "Active"},
    {id: 3, name: "Rahul", department: "Administration", role: "Admin", status: "Active"},
    {id: 4, name: "Simran", department: "Academics", role: "Teacher", status: "Active"},
    {id: 5, name: "Aman", department: "Development", role: "Developer", status: "Inactive"}
];

const defaultDatabases = [
    {name: "StudentDB", description: "Stores student details and academic records.", owner: "Academic Department"},
    {name: "EmployeeDB", description: "Stores employee and faculty information.", owner: "HR Department"},
    {name: "FinanceDB", description: "Stores financial and fee information.", owner: "Finance Department"},
    {name: "ResearchDB", description: "Stores research project information.", owner: "Research Department"}
];

const defaultPermissions = [
    {id: 1, user: "Ankit", database: "StudentDB", permission: "Read, Write", status: "Active", expiry: null},
    {id: 2, user: "Priya", database: "FinanceDB", permission: "Read, Write", status: "Active", expiry: null},
    {id: 3, user: "Rahul", database: "EmployeeDB", permission: "Admin", status: "Active", expiry: null},
    {id: 4, user: "Simran", database: "StudentDB", permission: "Read", status: "Active", expiry: null},
    {id: 5, user: "Aman", database: "ResearchDB", permission: "Admin", status: "Active", expiry: null}
];

// LOCAL STORAGE

function loadData(key, defaultValue) {
    const saved = localStorage.getItem(key);

    if (saved === null) {
        return defaultValue;
    }

    try {
        return JSON.parse(saved);
    } catch (error) {
        return defaultValue;
    }
}

let users = loadData("dbUsers", defaultUsers);
let databases = loadData("dbDatabases", defaultDatabases);
let permissions = loadData("dbPermissions", defaultPermissions);
let requests = loadData("dbRequests", []);
let audits = loadData("dbAudits", []);
let emergencies = loadData("dbEmergencies", []);

let currentUser = "";
let currentRole = "";

// SAVE DATA

function saveData() {
    localStorage.setItem("dbUsers", JSON.stringify(users));
    localStorage.setItem("dbDatabases", JSON.stringify(databases));
    localStorage.setItem("dbPermissions", JSON.stringify(permissions));
    localStorage.setItem("dbRequests", JSON.stringify(requests));
    localStorage.setItem("dbAudits", JSON.stringify(audits));
    localStorage.setItem("dbEmergencies", JSON.stringify(emergencies));
}

// HELPER FUNCTIONS

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}

function addAudit(activity, details, person = currentUser) {
    audits.unshift({
        id: Date.now(),
        activity: activity,
        person: person,
        details: details,
        date: new Date().toLocaleString()
    });

    saveData();
}

function statusBadge(status) {
    let className = status.toLowerCase();

    return `<span class="status ${className}">
        ${escapeHTML(status)}
    </span>`;
}

// LOGIN

function login() {
    const username = document.getElementById("username").value.trim();
    const password = document.getElementById("password").value;
    const role = document.getElementById("loginRole").value;

    if (!username || !password) {
        document.getElementById("loginError").textContent =
            "Please enter username and password.";
        return;
    }

    currentUser = username;
    currentRole = role;

    document.getElementById("loginPage").classList.add("hidden");
    document.getElementById("app").classList.remove("hidden");

    document.getElementById("profileName").textContent = username;
    document.getElementById("sidebarUser").textContent = username;
    document.getElementById("profileRole").textContent =
        role === "admin" ? "Administrator" : "Employee";

    document.getElementById("profile-circle")?.textContent;
    document.querySelector(".profile-circle").textContent =
        username.charAt(0).toUpperCase();

    // Employee can only access their own requests.
    document.getElementById("requests").querySelector("h2")
        .textContent = role === "admin" ?
        "Access Requests" : "My Access Requests";

    addAudit("Login", `${username} logged in as ${role}`);

    renderAll();
    showPage("dashboard");
}

// LOGOUT

function logout() {
    addAudit("Logout", `${currentUser} logged out`);

    currentUser = "";
    currentRole = "";

    document.getElementById("app").classList.add("hidden");
    document.getElementById("loginPage").classList.remove("hidden");

    document.getElementById("username").value = "";
    document.getElementById("password").value = "";
    document.getElementById("loginError").textContent = "";
}

// NAVIGATION

function showPage(pageId) {
    document.querySelectorAll(".page").forEach(page => {
        page.classList.remove("active-page");
    });

    document.querySelectorAll(".nav-btn").forEach(button => {
        button.classList.remove("active");
    });

    document.getElementById(pageId).classList.add("active-page");

    const activeButton = document.querySelector(
        `.nav-btn[data-page="${pageId}"]`
    );

    if (activeButton) {
        activeButton.classList.add("active");
        document.getElementById("pageTitle").textContent =
            activeButton.textContent.trim();
    }

    renderAll();
}

document.querySelectorAll(".nav-btn").forEach(button => {
    button.addEventListener("click", () => {
        showPage(button.dataset.page);
    });
});

// TEMPORARY ACCESS EXPIRY

function updateExpiredAccess() {
    let changed = false;

    permissions.forEach(permission => {
        if (
            permission.expiry &&
            permission.status === "Active" &&
            new Date(permission.expiry).getTime() <= Date.now()
        ) {
            permission.status = "Expired";

            addAudit(
                "Access Expired",
                `${permission.user} access to ${permission.database} expired.`,
                "System"
            );

            changed = true;
        }
    });

    if (changed) {
        saveData();
    }
}

// DASHBOARD

function renderDashboard() {
    updateExpiredAccess();

    document.getElementById("totalUsers").textContent =
        users.length;

    document.getElementById("totalDatabases").textContent =
        databases.length;

    document.getElementById("totalPermissions").textContent =
        permissions.filter(p => p.status === "Active").length;

    document.getElementById("totalRequests").textContent =
        requests.filter(r => r.status === "Pending").length;

    document.getElementById("totalRisks").textContent =
        getRisks().filter(r => r.level === "High").length;

    const activity = document.getElementById("recentActivity");

    activity.innerHTML = audits.length
        ? audits.slice(0, 5).map(item => `
            <p style="padding:10px 0;border-bottom:1px solid #eee">
                <strong>${escapeHTML(item.activity)}</strong>
                – ${escapeHTML(item.person)}
                <br>
                <small>${escapeHTML(item.date)}</small>
            </p>
        `).join("")
        : '<p class="empty">No activity recorded yet.</p>';
}

// USERS

function renderUsers() {
    const search = document.getElementById("userSearch")
        .value.toLowerCase();

    const filtered = users.filter(user =>
        user.name.toLowerCase().includes(search) ||
        user.department.toLowerCase().includes(search) ||
        user.role.toLowerCase().includes(search)
    );

    document.getElementById("usersTable").innerHTML =
        filtered.map(user => `
            <tr>
                <td>${escapeHTML(user.name)}</td>
                <td>${escapeHTML(user.department)}</td>
                <td>${escapeHTML(user.role)}</td>
                <td>${statusBadge(user.status)}</td>
            </tr>
        `).join("") || `
            <tr><td colspan="4">No users found.</td></tr>
        `;
}

// DATABASE INVENTORY

function renderDatabases() {
    document.getElementById("databaseList").innerHTML =
        databases.map(database => `
            <div class="database-card">
                <h3>▤ ${escapeHTML(database.name)}</h3>
                <p>${escapeHTML(database.description)}</p>
                <p><strong>Owner:</strong> ${escapeHTML(database.owner)}</p>
            </div>
        `).join("");
}

// PERMISSIONS

function renderPermissions() {
    document.getElementById("permissionsTable").innerHTML =
        permissions.map(permission => `
            <tr>
                <td>${escapeHTML(permission.user)}</td>
                <td>${escapeHTML(permission.database)}</td>
                <td>${escapeHTML(permission.permission)}</td>
                <td>${statusBadge(permission.status)}</td>
            </tr>
        `).join("") || `
            <tr><td colspan="4">No permissions available.</td></tr>
        `;
}

// REQUEST SUBMISSION

document.getElementById("requestForm").addEventListener("submit", function(event) {
    event.preventDefault();

    if (!currentUser) return;

    const database = document.getElementById("requestDatabase").value;
    const permission = document.getElementById("requestPermission").value;
    const reason = document.getElementById("requestReason").value.trim();
    const duration = Number(document.getElementById("requestDuration").value);

    const newRequest = {
        id: Date.now(),
        user: currentUser,
        database,
        permission,
        reason,
        duration,
        status: "Pending",
        requestedAt: new Date().toISOString()
    };

    requests.unshift(newRequest);

    addAudit(
        "Access Requested",
        `${currentUser} requested ${permission} on ${database}.`
    );

    saveData();
    this.reset();
    renderAll();

    alert("Access request submitted successfully!");
});

// REQUEST TABLE

function renderRequests() {
    let visibleRequests = requests;

    if (currentRole !== "admin") {
        visibleRequests = requests.filter(r => r.user === currentUser);
    }

    document.getElementById("requestsTable").innerHTML =
        visibleRequests.map(request => `
            <tr>
                <td>${escapeHTML(request.user)}</td>
                <td>${escapeHTML(request.database)}</td>
                <td>${escapeHTML(request.permission)}</td>
                <td>${escapeHTML(request.reason)}</td>
                <td>${statusBadge(request.status)}</td>
                <td>
                    ${
                        currentRole === "admin" &&
                        request.status === "Pending"
                        ? `
                            <button class="action-btn"
                                onclick="approveRequest(${request.id})">
                                Approve
                            </button>

                            <button class="action-btn reject-btn"
                                onclick="rejectRequest(${request.id})">
                                Reject
                            </button>
                        `
                        : "-"
                    }
                </td>
            </tr>
        `).join("") || `
            <tr><td colspan="6">No requests available.</td></tr>
        `;
}

// APPROVE REQUEST

function approveRequest(id) {
    if (currentRole !== "admin") {
        alert("Only an administrator can approve requests.");
        return;
    }

    const request = requests.find(r => r.id === id);

    if (!request || request.status !== "Pending") return;

    request.status = "Approved";

    const expiry = new Date(
        Date.now() + request.duration * 60 * 60 * 1000
    ).toISOString();

    permissions.push({
        id: Date.now(),
        user: request.user,
        database: request.database,
        permission: request.permission,
        status: "Active",
        expiry: expiry
    });

    addAudit(
        "Access Approved",
        `${request.user} received ${request.permission} access to ${request.database}.`
    );

    saveData();
    renderAll();

    alert("Request approved and demo permission recorded.");
}

// REJECT REQUEST

function rejectRequest(id) {
    if (currentRole !== "admin") {
        alert("Only an administrator can reject requests.");
        return;
    }

    const request = requests.find(r => r.id === id);

    if (!request || request.status !== "Pending") return;

    request.status = "Rejected";

    addAudit(
        "Access Rejected",
        `Request from ${request.user} for ${request.database} was rejected.`
    );

    saveData();
    renderAll();

    alert("Request rejected.");
}

// TEMPORARY ACCESS

function renderTemporary() {
    updateExpiredAccess();

    const temporary = permissions.filter(p => p.expiry);

    document.getElementById("temporaryTable").innerHTML =
        temporary.map(permission => `
            <tr>
                <td>${escapeHTML(permission.user)}</td>
                <td>${escapeHTML(permission.database)}</td>
                <td>${escapeHTML(permission.permission)}</td>
                <td>${escapeHTML(new Date(permission.expiry).toLocaleString())}</td>
                <td>${statusBadge(permission.status)}</td>
            </tr>
        `).join("") || `
            <tr><td colspan="5">No temporary permissions available.</td></tr>
        `;
}

// RISK MONITORING

function getRisks() {
    const risks = [];

    // Dormant or inactive accounts
    users.filter(u => u.status === "Inactive").forEach(user => {
        risks.push({
            title: "Dormant Account",
            user: user.name,
            description: "This account is marked inactive but should be reviewed.",
            level: "High"
        });
    });

    // Excessive permissions
    permissions.filter(p =>
        p.status === "Active" &&
        p.permission.toLowerCase().includes("admin")
    ).forEach(permission => {
        risks.push({
            title: "Excessive Permission",
            user: permission.user,
            description: `Administrator access to ${permission.database} should be reviewed.`,
            level: "High"
        });
    });

    // Shared credentials
    risks.push({
        title: "Shared Credentials",
        user: "Shared01",
        description: "Example shared account. Individual accounts should be used.",
        level: "Medium"
    });

    return risks;
}

function renderRisks() {
    const risks = getRisks();

    document.getElementById("riskList").innerHTML =
        risks.map(risk => `
            <div class="risk-card">
                <h3>${escapeHTML(risk.title)}</h3>
                <p><strong>Account:</strong> ${escapeHTML(risk.user)}</p>
                <p>${escapeHTML(risk.description)}</p>
                <p>${statusBadge(risk.level)}</p>
            </div>
        `).join("");
}

// EMERGENCY ACCESS

document.getElementById("emergencyForm").addEventListener("submit", function(event) {
    event.preventDefault();

    if (!currentUser) return;

    const database = document.getElementById("emergencyDatabase").value;
    const reason = document.getElementById("emergencyReason").value.trim();
    const duration = Number(document.getElementById("emergencyDuration").value);

    const record = {
        id: Date.now(),
        user: currentUser,
        database,
        reason,
        duration,
        expiry: new Date(Date.now() + duration * 3600000).toISOString(),
        status: "Recorded"
    };

    emergencies.unshift(record);

    addAudit(
        "Emergency Access Recorded",
        `${currentUser} recorded an emergency access event for ${database}.`
    );

    saveData();
    this.reset();
    renderAll();

    alert("Emergency access record created successfully.");
});

function renderEmergencies() {
    document.getElementById("emergencyList").innerHTML =
        emergencies.map(record => `
            <div class="database-card">
                <h3>${escapeHTML(record.database)}</h3>
                <p><strong>User:</strong> ${escapeHTML(record.user)}</p>
                <p><strong>Reason:</strong> ${escapeHTML(record.reason)}</p>
                <p><strong>Duration:</strong> ${record.duration} hours</p>
                <p><strong>Expiry:</strong> ${escapeHTML(new Date(record.expiry).toLocaleString())}</p>
                <p>${statusBadge(record.status)}</p>
            </div>
        `).join("") || '<p class="empty">No emergency records available.</p>';
}

// AUDIT LOGS

function renderAudit() {
    document.getElementById("auditTable").innerHTML =
        audits.map(item => `
            <tr>
                <td>${escapeHTML(item.activity)}</td>
                <td>${escapeHTML(item.person)}</td>
                <td>${escapeHTML(item.details)}</td>
                <td>${escapeHTML(item.date)}</td>
            </tr>
        `).join("") || `
            <tr><td colspan="4">No audit records available.</td></tr>
        `;
}

// RENDER ALL MODULES

function renderAll() {
    updateExpiredAccess();

    renderDashboard();
    renderUsers();
    renderDatabases();
    renderPermissions();
    renderRequests();
    renderTemporary();
    renderRisks();
    renderEmergencies();
    renderAudit();
}

// INITIALISE NAVIGATION

renderAll();
