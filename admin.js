
// ======================================================
// FARMSPHERE ADMINISTRATION DASHBOARD
// Supabase + Analytics + Search + Filtering
// ======================================================

// 1. CONNECT TO SUPABASE
const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_ANON_KEY
);

let applications = [];

let applicantDistributionChart = null;
let applicationStatusChart = null;
let monthlyApplicationsChart = null;

// ======================================================
// 2. SECURITY AND AUTHENTICATION
// ======================================================

function showSecurityMessage(message) {
    const mainContent = document.querySelector(".main-content");

    if (!mainContent) return;

    const messageBox = document.createElement("p");
    messageBox.textContent = message;
    messageBox.style.padding = "20px";
    messageBox.style.color = "#b42318";
    messageBox.style.fontWeight = "bold";

    mainContent.prepend(messageBox);
}

async function verifyAdministrator() {
    const { data: sessionData, error: sessionError } =
        await supabaseClient.auth.getSession();

    if (sessionError) throw sessionError;

    const session = sessionData?.session;

    if (!session) {
        window.location.replace("login.html");
        return false;
    }

    const user = session.user;

    const { data: adminRecord, error: adminError } =
        await supabaseClient
            .from("admin_users")
            .select("user_id")
            .eq("user_id", user.id)
            .maybeSingle();

    if (adminError) throw adminError;

    if (!adminRecord) {
        await supabaseClient.auth.signOut();
        window.location.replace("login.html");
        return false;
    }

    return true;
}

// ======================================================
// 3. FETCH APPLICATIONS FROM SUPABASE
// ======================================================

async function loadApplications() {
    const { data, error } = await supabaseClient
        .from("applications")
        .select("*")
        .order("submitted_at", { ascending: false });

    if (error) {
        console.error("Application loading error:", error);
        throw error;
    }

    applications = data || [];

    updateStatistics();
    updateAnalytics();
    displayApplications();

    console.log(
        "Loaded " + applications.length +
        " real FarmSphere applications."
    );
}

// ======================================================
// 4. ORIGINAL DASHBOARD STATISTICS
// ======================================================

function updateStatistics() {
    const farmers = applications.filter(
        app => app.applicant_type === "Farmer"
    ).length;

    const investors = applications.filter(
        app => app.applicant_type === "Investor"
    ).length;

    const partners = applications.filter(
        app => app.applicant_type === "Partner"
    ).length;

    document.getElementById("farmerCount").textContent = farmers;
    document.getElementById("investorCount").textContent = investors;
    document.getElementById("partnerCount").textContent = partners;
    document.getElementById("totalCount").textContent =
        applications.length;
}

// ======================================================
// 5. ANALYTICS SUMMARY AND CHARTS
// ======================================================

function updateAnalytics() {
    const total = applications.length;

    const approved = applications.filter(
        app => app.status === "Approved"
    ).length;

    const pending = applications.filter(
        app => app.status === "Pending"
    ).length;

    const underReview = applications.filter(
        app => app.status === "Under Review"
    ).length;

    const rejected = applications.filter(
        app => app.status === "Rejected"
    ).length;

    const approvalRate = total > 0
        ? ((approved / total) * 100).toFixed(1)
        : "0.0";

    // Update analytics summary cards
    const approvedElement = document.getElementById("approvedCount");
    const pendingElement = document.getElementById("pendingCount");
    const reviewElement = document.getElementById("reviewCount");
    const rateElement = document.getElementById("approvalRate");

    if (approvedElement) approvedElement.textContent = approved;
    if (pendingElement) pendingElement.textContent = pending;
    if (reviewElement) reviewElement.textContent = underReview;
    if (rateElement) rateElement.textContent = approvalRate + "%";

    // Update charts
    createApplicantDistributionChart();
    createApplicationStatusChart();
    createMonthlyApplicationsChart();

    const message = document.getElementById("analyticsMessage");

    if (message) {
        message.textContent = total > 0
            ? "Analytics based on " + total + " applications from Supabase."
            : "No application data is available yet.";
    }

    console.log("FarmSphere analytics updated.");
}

// ======================================================
// 6. APPLICANT DISTRIBUTION DOUGHNUT CHART
// ======================================================

function createApplicantDistributionChart() {
    const canvas = document.getElementById(
        "applicantDistributionChart"
    );

    if (!canvas) {
        console.error("Applicant distribution canvas not found.");
        return;
    }

    if (typeof Chart === "undefined") {
        console.error("Chart.js is not loaded.");
        return;
    }

    const counts = [
        applications.filter(a => a.applicant_type === "Farmer").length,
        applications.filter(a => a.applicant_type === "Investor").length,
        applications.filter(a => a.applicant_type === "Partner").length
    ];

    if (applicantDistributionChart) {
        applicantDistributionChart.destroy();
    }

    applicantDistributionChart = new Chart(canvas, {
        type: "doughnut",

        data: {
            labels: ["Farmers", "Investors", "Partners"],

            datasets: [{
                data: counts,
                backgroundColor: [
                    "#174D35",
                    "#83A94B",
                    "#DDAA43"
                ],
                borderWidth: 2
            }]
        },

        options: {
            responsive: true,
            maintainAspectRatio: true,

            plugins: {
                legend: {
                    position: "bottom"
                },

                title: {
                    display: true,
                    text: "Applications by Category"
                }
            }
        }
    });
}

// ======================================================
// 7. APPLICATION STATUS DOUGHNUT CHART
// ======================================================

function createApplicationStatusChart() {
    const canvas = document.getElementById(
        "applicationStatusChart"
    );

    if (!canvas) {
        console.error("Application status canvas not found.");
        return;
    }

    if (typeof Chart === "undefined") {
        console.error("Chart.js is not loaded.");
        return;
    }

    const counts = [
        applications.filter(a => a.status === "Pending").length,
        applications.filter(a => a.status === "Under Review").length,
        applications.filter(a => a.status === "Approved").length,
        applications.filter(a => a.status === "Rejected").length
    ];

    if (applicationStatusChart) {
        applicationStatusChart.destroy();
    }

    applicationStatusChart = new Chart(canvas, {
        type: "doughnut",

        data: {
            labels: [
                "Pending",
                "Under Review",
                "Approved",
                "Rejected"
            ],

            datasets: [{
                data: counts,

                backgroundColor: [
                    "#DDAA43",
                    "#3976A8",
                    "#83A94B",
                    "#C94C4C"
                ],

                borderWidth: 2
            }]
        },

        options: {
            responsive: true,
            maintainAspectRatio: true,

            plugins: {
                legend: {
                    position: "bottom"
                },

                title: {
                    display: true,
                    text: "Application Status"
                }
            }
        }
    });
}

// ======================================================
// 8. MONTHLY APPLICATION TREND LINE CHART
// ======================================================

function createMonthlyApplicationsChart() {
    const canvas = document.getElementById(
        "monthlyApplicationsChart"
    );

    if (!canvas) {
        console.error("Monthly applications canvas not found.");
        return;
    }

    if (typeof Chart === "undefined") {
        console.error("Chart.js is not loaded.");
        return;
    }

    const months = [];

    const counts = [];

    const now = new Date();

    for (let i = 5; i >= 0; i--) {
        const date = new Date(
            now.getFullYear(),
            now.getMonth() - i,
            1
        );

        months.push(
            date.toLocaleDateString("en-KE", {
                month: "short",
                year: "numeric"
            })
        );

        const monthCount = applications.filter(app => {
            if (!app.submitted_at) return false;

            const submitted = new Date(app.submitted_at);

            return (
                submitted.getFullYear() === date.getFullYear() &&
                submitted.getMonth() === date.getMonth()
            );
        }).length;

        counts.push(monthCount);
    }

    if (monthlyApplicationsChart) {
        monthlyApplicationsChart.destroy();
    }

    monthlyApplicationsChart = new Chart(canvas, {
        type: "line",

        data: {
            labels: months,

            datasets: [{
                label: "Applications Received",

                data: counts,

                borderColor: "#174D35",
                backgroundColor: "rgba(23, 77, 53, 0.12)",

                borderWidth: 3,
                fill: true,
                tension: 0.35,

                pointRadius: 5,
                pointBackgroundColor: "#DDAA43"
            }]
        },

        options: {
            responsive: true,
            maintainAspectRatio: true,

            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        precision: 0
                    }
                }
            },

            plugins: {
                legend: {
                    position: "bottom"
                },

                title: {
                    display: true,
                    text: "Monthly Application Trends"
                }
            }
        }
    });
}

// ======================================================
// 9. CREATE SEARCH AND FILTER CONTROLS
// ======================================================

function createApplicationFilters() {
    const tableBody = document.getElementById("applicationTable");

    if (!tableBody) return;

    const table = tableBody.closest("table");

    if (!table) {
        console.error("Application table element was not found.");
        return;
    }

    if (document.getElementById("applicationFilters")) return;

    const filterContainer = document.createElement("div");

    filterContainer.id = "applicationFilters";

    Object.assign(filterContainer.style, {
        display: "flex",
        flexWrap: "wrap",
        gap: "12px",
        alignItems: "center",
        margin: "20px 0",
        padding: "18px",
        background: "#ffffff",
        borderRadius: "10px",
        boxShadow: "0 2px 8px rgba(0,0,0,0.06)"
    });

    const searchInput = document.createElement("input");

    searchInput.id = "applicationSearch";
    searchInput.type = "search";
    searchInput.placeholder = "Search name, email or phone...";

    Object.assign(searchInput.style, {
        flex: "2",
        minWidth: "220px",
        padding: "12px",
        border: "1px solid #cccccc",
        borderRadius: "7px",
        fontSize: "14px"
    });

    const categoryFilter = document.createElement("select");

    categoryFilter.id = "categoryFilter";

    [
        ["All", "All Categories"],
        ["Farmer", "Farmers"],
        ["Investor", "Investors"],
        ["Partner", "Partners"]
    ].forEach(([value, label]) => {
        const option = document.createElement("option");
        option.value = value;
        option.textContent = label;
        categoryFilter.appendChild(option);
    });

    const statusFilter = document.createElement("select");

    statusFilter.id = "statusFilter";

    [
        ["All", "All Statuses"],
        ["Pending", "Pending"],
        ["Under Review", "Under Review"],
        ["Approved", "Approved"],
        ["Rejected", "Rejected"]
    ].forEach(([value, label]) => {
        const option = document.createElement("option");
        option.value = value;
        option.textContent = label;
        statusFilter.appendChild(option);
    });

    [categoryFilter, statusFilter].forEach(filter => {
        Object.assign(filter.style, {
            flex: "1",
            minWidth: "150px",
            padding: "12px",
            border: "1px solid #cccccc",
            borderRadius: "7px",
            background: "#ffffff",
            fontSize: "14px"
        });
    });

    const clearButton = document.createElement("button");

    clearButton.type = "button";
    clearButton.textContent = "Clear Filters";

    Object.assign(clearButton.style, {
        padding: "12px 18px",
        background: "#174D35",
        color: "#ffffff",
        border: "none",
        borderRadius: "7px",
        cursor: "pointer",
        fontWeight: "bold"
    });

    const resultCount = document.createElement("p");

    resultCount.id = "applicationResultCount";

    Object.assign(resultCount.style, {
        width: "100%",
        margin: "5px 0 0",
        color: "#555555",
        fontSize: "13px"
    });

    searchInput.addEventListener("input", displayApplications);
    categoryFilter.addEventListener("change", displayApplications);
    statusFilter.addEventListener("change", displayApplications);

    clearButton.addEventListener("click", function () {
        searchInput.value = "";
        categoryFilter.value = "All";
        statusFilter.value = "All";
        displayApplications();
    });

    filterContainer.appendChild(searchInput);
    filterContainer.appendChild(categoryFilter);
    filterContainer.appendChild(statusFilter);
    filterContainer.appendChild(clearButton);
    filterContainer.appendChild(resultCount);

    table.parentNode.insertBefore(filterContainer, table);
}

// ======================================================
// 10. FILTER APPLICATIONS
// ======================================================

function getFilteredApplications() {
    const searchInput =
        document.getElementById("applicationSearch");

    const categoryFilter =
        document.getElementById("categoryFilter");

    const statusFilter =
        document.getElementById("statusFilter");

    const searchTerm = searchInput
        ? searchInput.value.trim().toLowerCase()
        : "";

    const selectedCategory = categoryFilter
        ? categoryFilter.value
        : "All";

    const selectedStatus = statusFilter
        ? statusFilter.value
        : "All";

    return applications.filter(application => {
        const name = application.full_name || "";
        const email = application.email || "";
        const phone = application.phone || "";

        const matchesSearch =
            name.toLowerCase().includes(searchTerm) ||
            email.toLowerCase().includes(searchTerm) ||
            phone.toLowerCase().includes(searchTerm);

        const matchesCategory =
            selectedCategory === "All" ||
            application.applicant_type === selectedCategory;

        const matchesStatus =
            selectedStatus === "All" ||
            application.status === selectedStatus;

        return (
            matchesSearch &&
            matchesCategory &&
            matchesStatus
        );
    });
}

// ======================================================
// 11. DISPLAY FILTERED APPLICATIONS
// ======================================================

function displayApplications() {
    const table = document.getElementById("applicationTable");

    if (!table) {
        console.error("Application table was not found.");
        return;
    }

    const filteredApplications = getFilteredApplications();

    table.innerHTML = "";

    const resultCount =
        document.getElementById("applicationResultCount");

    if (resultCount) {
        resultCount.textContent =
            "Showing " + filteredApplications.length +
            " of " + applications.length + " applications";
    }

    if (filteredApplications.length === 0) {
        const row = document.createElement("tr");
        const cell = document.createElement("td");

        cell.colSpan = 5;

        cell.textContent = applications.length === 0
            ? "No applications have been received yet."
            : "No applications match your search or filters.";

        cell.style.textAlign = "center";
        cell.style.padding = "25px";

        row.appendChild(cell);
        table.appendChild(row);

        return;
    }

    filteredApplications.forEach(application => {
        const row = document.createElement("tr");

        const nameCell = document.createElement("td");
        nameCell.textContent = application.full_name || "Not provided";

        const categoryCell = document.createElement("td");
        categoryCell.textContent = application.applicant_type;

        const dateCell = document.createElement("td");

        const submittedDate = application.submitted_at
            ? new Date(application.submitted_at)
            : null;

        dateCell.textContent = submittedDate &&
            !isNaN(submittedDate.getTime())
            ? submittedDate.toLocaleDateString()
            : "Not available";

        const statusCell = document.createElement("td");
        const statusSelect = document.createElement("select");

        ["Pending", "Under Review", "Approved", "Rejected"]
            .forEach(status => {
                const option = document.createElement("option");

                option.value = status;
                option.textContent = status;
                option.selected = application.status === status;

                statusSelect.appendChild(option);
            });

        statusSelect.addEventListener("change", async function () {
            const previousStatus = application.status;
            const newStatus = statusSelect.value;

            statusSelect.disabled = true;

            try {
                await updateApplicationStatus(
                    application.id,
                    newStatus
                );

                application.status = newStatus;

                updateStatistics();
                updateAnalytics();
                displayApplications();

                console.log("Application status updated.");
            } catch (error) {
                console.error("Status update failed:", error);

                alert(
                    "Unable to update application status. Please try again."
                );

                statusSelect.value = previousStatus;
            } finally {
                statusSelect.disabled = false;
            }
        });

        statusCell.appendChild(statusSelect);

        const detailsCell = document.createElement("td");
        const detailsButton = document.createElement("button");

        detailsButton.type = "button";
        detailsButton.textContent = "View Details";

        detailsButton.addEventListener("click", function () {
            viewApplicationDetails(application);
        });

        detailsCell.appendChild(detailsButton);

        row.appendChild(nameCell);
        row.appendChild(categoryCell);
        row.appendChild(dateCell);
        row.appendChild(statusCell);
        row.appendChild(detailsCell);

        table.appendChild(row);
    });
}

// ======================================================
// 12. UPDATE APPLICATION STATUS IN SUPABASE
// ======================================================

async function updateApplicationStatus(applicationId, newStatus) {
    const allowedStatuses = [
        "Pending",
        "Under Review",
        "Approved",
        "Rejected"
    ];

    if (!allowedStatuses.includes(newStatus)) {
        throw new Error("Invalid application status.");
    }

    const { error } = await supabaseClient
        .from("applications")
        .update({
            status: newStatus,
            updated_at: new Date().toISOString()
        })
        .eq("id", applicationId);

    if (error) throw error;
}

// ======================================================
// 13. PROFESSIONAL APPLICATION DETAILS WINDOW
// ======================================================

function viewApplicationDetails(application) {
    const details = application.application_details || {};

    const existingModal = document.getElementById("applicationModal");

    if (existingModal) existingModal.remove();

    const modal = document.createElement("div");

    modal.id = "applicationModal";

    Object.assign(modal.style, {
        position: "fixed",
        inset: "0",
        background: "rgba(0, 0, 0, 0.65)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "20px",
        zIndex: "9999",
        overflowY: "auto"
    });

    const content = document.createElement("div");

    Object.assign(content.style, {
        background: "#ffffff",
        width: "100%",
        maxWidth: "750px",
        maxHeight: "90vh",
        overflowY: "auto",
        borderRadius: "14px",
        padding: "28px",
        boxSizing: "border-box",
        color: "#174D35"
    });

    const heading = document.createElement("h2");

    heading.textContent = "Application Details";
    heading.style.marginBottom = "10px";

    content.appendChild(heading);

    const summary = document.createElement("div");

    Object.assign(summary.style, {
        background: "#F4F1E7",
        padding: "18px",
        borderRadius: "10px",
        marginBottom: "22px"
    });

    const summaryItems = [
        ["Applicant Name", application.full_name],
        ["Application Type", application.applicant_type],
        ["Email Address", application.email],
        ["Phone Number", application.phone],
        ["County / Region", application.county],
        ["Current Status", application.status],
        [
            "Date Submitted",
            application.submitted_at
                ? new Date(application.submitted_at).toLocaleString()
                : "Not available"
        ]
    ];

    summaryItems.forEach(([label, value]) => {
        const paragraph = document.createElement("p");

        paragraph.style.margin = "8px 0";

        const strong = document.createElement("strong");
        strong.textContent = label + ": ";

        paragraph.appendChild(strong);

        paragraph.appendChild(
            document.createTextNode(value || "Not provided")
        );

        summary.appendChild(paragraph);
    });

    content.appendChild(summary);

    const responseHeading = document.createElement("h3");

    responseHeading.textContent = "Submitted Responses";
    responseHeading.style.marginBottom = "14px";

    content.appendChild(responseHeading);

    const responseEntries = Object.entries(details);

    if (responseEntries.length === 0) {
        const emptyMessage = document.createElement("p");

        emptyMessage.textContent =
            "No additional application responses were recorded.";

        content.appendChild(emptyMessage);
    } else {
        responseEntries.forEach(([question, answer]) => {
            const responseCard = document.createElement("div");

            Object.assign(responseCard.style, {
                borderBottom: "1px solid #dddddd",
                padding: "12px 0"
            });

            const questionElement = document.createElement("strong");
            questionElement.textContent = question;

            const answerElement = document.createElement("p");

            answerElement.textContent =
                answer === null || answer === ""
                    ? "Not provided"
                    : typeof answer === "object"
                        ? JSON.stringify(answer)
                        : String(answer);

            answerElement.style.marginTop = "6px";
            answerElement.style.whiteSpace = "pre-wrap";
            answerElement.style.color = "#444444";

            responseCard.appendChild(questionElement);
            responseCard.appendChild(answerElement);

            content.appendChild(responseCard);
        });
    }

    const closeButton = document.createElement("button");

    closeButton.type = "button";
    closeButton.textContent = "Close";

    Object.assign(closeButton.style, {
        marginTop: "22px",
        padding: "12px 28px",
        background: "#174D35",
        color: "#ffffff",
        border: "none",
        borderRadius: "7px",
        cursor: "pointer",
        fontWeight: "bold"
    });

    function closeModal() {
        modal.remove();
        document.removeEventListener("keydown", handleEscape);
    }

    closeButton.addEventListener("click", closeModal);

    content.appendChild(closeButton);

    modal.addEventListener("click", function (event) {
        if (event.target === modal) closeModal();
    });

    function handleEscape(event) {
        if (event.key === "Escape") closeModal();
    }

    document.addEventListener("keydown", handleEscape);

    modal.appendChild(content);
    document.body.appendChild(modal);
}

// ======================================================
// 14. REFRESH DASHBOARD
// ======================================================

async function refreshDashboard() {
    const refreshButton = document.getElementById("refreshButton");

    if (refreshButton) refreshButton.disabled = true;

    try {
        await loadApplications();

        console.log("FarmSphere dashboard refreshed.");
    } catch (error) {
        console.error("Application loading failed:", error);

        showSecurityMessage(
            "Unable to load applications. Please refresh and try again."
        );
    } finally {
        if (refreshButton) refreshButton.disabled = false;
    }
}

// ======================================================
// 15. INITIALIZE DASHBOARD
// ======================================================

document.addEventListener("DOMContentLoaded", async function () {
    try {
        const authorized = await verifyAdministrator();

        if (!authorized) return;

        const yearElement = document.getElementById("year");

        if (yearElement) {
            yearElement.textContent = new Date().getFullYear();
        }

        createApplicationFilters();

        const logoutButton = document.getElementById("logoutButton");

        if (logoutButton) {
            logoutButton.addEventListener("click", async function () {
                const { error } = await supabaseClient.auth.signOut();

                if (error) {
                    alert("Logout failed. Please try again.");
                    return;
                }

                window.location.replace("login.html");
            });
        }

        const refreshButton = document.getElementById("refreshButton");

        if (refreshButton) {
            refreshButton.addEventListener(
                "click",
                refreshDashboard
            );
        }

        await refreshDashboard();

        console.log("FarmSphere administrator access verified.");
    } catch (error) {
        console.error(
            "FarmSphere dashboard initialization failed:",
            error
        );

        showSecurityMessage(
            "Unable to initialize the dashboard. Please check your connection and try again."
        );
    }
});
