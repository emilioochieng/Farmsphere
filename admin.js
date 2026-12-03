
/* ======================================================
   FARMSPHERE ADMINISTRATION DASHBOARD
   Supabase + Analytics + Reporting + Role-Based Access
   + Secure Administrator Invitations
   ====================================================== */


// ======================================================
// 1. CONNECT TO SUPABASE
// ======================================================

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_ANON_KEY
);

let applications = [];

let applicantDistributionChart = null;
let applicationStatusChart = null;
let monthlyApplicationsChart = null;

let reportApplications = [];

let currentAdministrator = null;
let administratorUsers = [];

const ADMIN_ROLES = [
    "Super Administrator",
    "Application Manager",
    "Farmer Relations Officer",
    "Investor Relations Officer",
    "Partnership Manager"
];


// ======================================================
// 2. GENERAL HELPERS
// ======================================================

function getElement(id) {
    return document.getElementById(id);
}

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}

function formatDate(value) {
    if (!value) return "Not available";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "Not available";

    return date.toLocaleDateString("en-KE", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    });
}

function showSecurityMessage(message) {
    const mainContent = document.querySelector(".main-content");

    if (!mainContent) return;

    let messageBox = getElement("securityMessage");

    if (!messageBox) {
        messageBox = document.createElement("p");
        messageBox.id = "securityMessage";

        Object.assign(messageBox.style, {
            padding: "20px",
            color: "#b42318",
            fontWeight: "bold"
        });

        mainContent.prepend(messageBox);
    }

    messageBox.textContent = message;
}


// ======================================================
// 3. ROLE-BASED AUTHENTICATION
// ======================================================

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
            .select("user_id, role, full_name, email, is_active")
            .eq("user_id", user.id)
            .maybeSingle();

    if (adminError) {
        console.error("Administrator verification error:", adminError);
        throw adminError;
    }

    if (!adminRecord) {
        await supabaseClient.auth.signOut();
        window.location.replace("login.html");
        return false;
    }

    if (adminRecord.is_active !== true) {
        await supabaseClient.auth.signOut();
        alert("Your administrator account has been deactivated.");
        window.location.replace("login.html");
        return false;
    }

    if (!ADMIN_ROLES.includes(adminRecord.role)) {
        await supabaseClient.auth.signOut();
        window.location.replace("login.html");
        return false;
    }

    currentAdministrator = {
        ...adminRecord,
        email: adminRecord.email || user.email
    };

    updateAdministratorInterface();

    console.log(
        "Authenticated administrator:",
        currentAdministrator.role
    );

    return true;
}


// ======================================================
// 4. UPDATE ADMINISTRATOR INTERFACE
// ======================================================

function updateAdministratorInterface() {
    if (!currentAdministrator) return;

    const info = getElement("currentAdminInfo");

    if (info) {
        const name =
            currentAdministrator.full_name ||
            currentAdministrator.email ||
            "Administrator";

        info.textContent =
            name + " | " + currentAdministrator.role;
    }

    const isSuperAdministrator =
        currentAdministrator.role === "Super Administrator";

    const managementNav = getElement("userManagementNav");
    const managementSection = getElement("userManagement");

    if (managementNav) {
        managementNav.hidden = !isSuperAdministrator;
        managementNav.style.display =
            isSuperAdministrator ? "" : "none";
    }

    if (!isSuperAdministrator && managementSection) {
        managementSection.hidden = true;
        managementSection.style.display = "none";
    }

    if (isSuperAdministrator && managementSection) {
        managementSection.hidden = false;
        managementSection.style.display = "";
    }
}


// ======================================================
// 5. CHECK ADMINISTRATOR ROLE
// ======================================================

function isSuperAdministrator() {
    return currentAdministrator?.role === "Super Administrator";
}

function getAdministratorApplicationType() {
    switch (currentAdministrator?.role) {
        case "Farmer Relations Officer":
            return "Farmer";

        case "Investor Relations Officer":
            return "Investor";

        case "Partnership Manager":
            return "Partner";

        default:
            return "All";
    }
}


// ======================================================
// 6. LOAD APPLICATIONS FROM SUPABASE
// ======================================================

async function loadApplications() {
    const table = getElement("applicationTable");

    if (table) {
        table.innerHTML = `
            <tr>
                <td colspan="5">Loading applications...</td>
            </tr>
        `;
    }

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

    populateReportCounties();
    generateReport();

    console.log(
        "Loaded " + applications.length +
        " permitted FarmSphere applications."
    );
}


// ======================================================
// 7. DASHBOARD STATISTICS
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

    if (getElement("farmerCount")) {
        getElement("farmerCount").textContent = farmers;
    }

    if (getElement("investorCount")) {
        getElement("investorCount").textContent = investors;
    }

    if (getElement("partnerCount")) {
        getElement("partnerCount").textContent = partners;
    }

    if (getElement("totalCount")) {
        getElement("totalCount").textContent = applications.length;
    }
}


// ======================================================
// 8. ANALYTICS SUMMARY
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

    const approvalRate = total > 0
        ? ((approved / total) * 100).toFixed(1)
        : "0.0";

    if (getElement("approvedCount")) {
        getElement("approvedCount").textContent = approved;
    }

    if (getElement("pendingCount")) {
        getElement("pendingCount").textContent = pending;
    }

    if (getElement("reviewCount")) {
        getElement("reviewCount").textContent = underReview;
    }

    if (getElement("approvalRate")) {
        getElement("approvalRate").textContent = approvalRate + "%";
    }

    createApplicantDistributionChart();
    createApplicationStatusChart();
    createMonthlyApplicationsChart();

    const message = getElement("analyticsMessage");

    if (message) {
        message.textContent = total > 0
            ? "Analytics based on " + total +
              " applications available to your administrator role."
            : "No application data is available for your role yet.";
    }
}


// ======================================================
// 9. APPLICANT DISTRIBUTION CHART
// ======================================================

function createApplicantDistributionChart() {
    const canvas = getElement("applicantDistributionChart");

    if (!canvas || typeof Chart === "undefined") return;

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
// 10. APPLICATION STATUS CHART
// ======================================================

function createApplicationStatusChart() {
    const canvas = getElement("applicationStatusChart");

    if (!canvas || typeof Chart === "undefined") return;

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
// 11. MONTHLY APPLICATION TREND
// ======================================================

function createMonthlyApplicationsChart() {
    const canvas = getElement("monthlyApplicationsChart");

    if (!canvas || typeof Chart === "undefined") return;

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
// 12. APPLICATION SEARCH AND FILTER CONTROLS
// ======================================================

function createApplicationFilters() {
    const tableBody = getElement("applicationTable");

    if (!tableBody) return;

    const table = tableBody.closest("table");

    if (!table) {
        console.error("Application table element was not found.");
        return;
    }

    if (getElement("applicationFilters")) return;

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

    const permittedType = getAdministratorApplicationType();

    if (permittedType !== "All") {
        categoryFilter.value = permittedType;
        categoryFilter.disabled = true;
    }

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

        categoryFilter.value =
            permittedType === "All" ? "All" : permittedType;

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
// 13. FILTER APPLICATIONS
// ======================================================

function getFilteredApplications() {
    const searchInput = getElement("applicationSearch");
    const categoryFilter = getElement("categoryFilter");
    const statusFilter = getElement("statusFilter");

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
        const searchableText = [
            application.full_name || "",
            application.email || "",
            application.phone || "",
            application.county || ""
        ].join(" ").toLowerCase();

        const matchesSearch =
            !searchTerm || searchableText.includes(searchTerm);

        const matchesCategory =
            selectedCategory === "All" ||
            application.applicant_type === selectedCategory;

        const matchesStatus =
            selectedStatus === "All" ||
            application.status === selectedStatus;

        return matchesSearch && matchesCategory && matchesStatus;
    });
}


// ======================================================
// 14. DISPLAY APPLICATIONS
// ======================================================

function displayApplications() {
    const table = getElement("applicationTable");

    if (!table) return;

    const filteredApplications = getFilteredApplications();

    table.innerHTML = "";

    const resultCount = getElement("applicationResultCount");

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
        categoryCell.textContent = application.applicant_type || "N/A";

        const dateCell = document.createElement("td");
        dateCell.textContent = formatDate(application.submitted_at);

        const statusCell = document.createElement("td");
        const statusSelect = document.createElement("select");

        ["Pending", "Under Review", "Approved", "Rejected"]
            .forEach(status => {
                const option = document.createElement("option");

                option.value = status;
                option.textContent = status;
                option.selected =
                    (application.status || "Pending") === status;

                statusSelect.appendChild(option);
            });

        statusSelect.addEventListener("change", async function () {
            const previousStatus = application.status || "Pending";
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
                generateReport();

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
// 15. UPDATE APPLICATION STATUS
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
// 16. APPLICATION DETAILS MODAL
// ======================================================

function viewApplicationDetails(application) {
    const details = application.application_details || {};

    const existingModal = getElement("applicationModal");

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
        ["Date Submitted", formatDate(application.submitted_at)]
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
// 17. REPORT COUNTY FILTER
// ======================================================

function populateReportCounties() {
    const countySelect = getElement("reportCounty");

    if (!countySelect) return;

    const currentValue = countySelect.value || "All";

    const counties = [
        ...new Set(
            applications
                .map(app => String(app.county || "").trim())
                .filter(Boolean)
        )
    ].sort((a, b) => a.localeCompare(b));

    countySelect.innerHTML =
        '<option value="All">All Counties</option>';

    counties.forEach(county => {
        const option = document.createElement("option");

        option.value = county;
        option.textContent = county;

        countySelect.appendChild(option);
    });

    countySelect.value = counties.includes(currentValue)
        ? currentValue
        : "All";
}


// ======================================================
// 18. REPORT FILTERING
// ======================================================

function getReportFilteredApplications() {
    const category = getElement("reportCategory")?.value || "All";
    const status = getElement("reportStatus")?.value || "All";
    const county = getElement("reportCounty")?.value || "All";

    const startDate = getElement("reportStartDate")?.value || "";
    const endDate = getElement("reportEndDate")?.value || "";

    if (startDate && endDate && startDate > endDate) {
        throw new Error(
            "The start date cannot be after the end date."
        );
    }

    return applications.filter(application => {
        const matchesCategory =
            category === "All" ||
            application.applicant_type === category;

        const matchesStatus =
            status === "All" ||
            application.status === status;

        const applicationCounty = String(
            application.county || ""
        ).trim();

        const matchesCounty =
            county === "All" ||
            applicationCounty === county;

        const submitted = application.submitted_at
            ? new Date(application.submitted_at)
            : null;

        const validDate = submitted &&
            !Number.isNaN(submitted.getTime());

        const matchesStartDate = !startDate || (
            validDate &&
            submitted >= new Date(`${startDate}T00:00:00`)
        );

        const matchesEndDate = !endDate || (
            validDate &&
            submitted < new Date(
                new Date(`${endDate}T00:00:00`).getTime() +
                24 * 60 * 60 * 1000
            )
        );

        return (
            matchesCategory &&
            matchesStatus &&
            matchesCounty &&
            matchesStartDate &&
            matchesEndDate
        );
    });
}


// ======================================================
// 19. GENERATE REPORT
// ======================================================

function generateReport() {
    try {
        reportApplications = getReportFilteredApplications();

        const total = reportApplications.length;

        const approved = reportApplications.filter(
            app => app.status === "Approved"
        ).length;

        const pending = reportApplications.filter(
            app => app.status === "Pending"
        ).length;

        const review = reportApplications.filter(
            app => app.status === "Under Review"
        ).length;

        if (getElement("reportTotalCount")) {
            getElement("reportTotalCount").textContent = total;
        }

        if (getElement("reportApprovedCount")) {
            getElement("reportApprovedCount").textContent = approved;
        }

        if (getElement("reportPendingCount")) {
            getElement("reportPendingCount").textContent = pending;
        }

        if (getElement("reportReviewCount")) {
            getElement("reportReviewCount").textContent = review;
        }

        renderReportTable();

        if (getElement("reportResultMessage")) {
            getElement("reportResultMessage").textContent =
                total + " application(s) match your selected report filters.";
        }

    } catch (error) {
        console.error("Report generation failed:", error);

        reportApplications = [];

        if (getElement("reportResultMessage")) {
            getElement("reportResultMessage").textContent = error.message;
        }

        renderReportTable();

        [
            "reportTotalCount",
            "reportApprovedCount",
            "reportPendingCount",
            "reportReviewCount"
        ].forEach(id => {
            if (getElement(id)) {
                getElement(id).textContent = "0";
            }
        });
    }
}


// ======================================================
// 20. DISPLAY REPORT RESULTS
// ======================================================

function renderReportTable() {
    const table = getElement("reportTable");

    if (!table) return;

    if (reportApplications.length === 0) {
        table.innerHTML = `
            <tr>
                <td colspan="7">
                    No applications match the selected filters.
                </td>
            </tr>
        `;

        return;
    }

    table.innerHTML = reportApplications.map(application => `
        <tr>
            <td>${escapeHTML(application.full_name || "Not provided")}</td>
            <td>${escapeHTML(application.applicant_type || "N/A")}</td>
            <td>${escapeHTML(application.email || "N/A")}</td>
            <td>${escapeHTML(application.phone || "N/A")}</td>
            <td>${escapeHTML(application.county || "N/A")}</td>
            <td>${escapeHTML(formatDate(application.submitted_at))}</td>
            <td>${escapeHTML(application.status || "Pending")}</td>
        </tr>
    `).join("");
}


// ======================================================
// 21. REPORT EXPORT DATA
// ======================================================

function getReportExportData() {
    return reportApplications.map(application => ({
        "Applicant Name": application.full_name || "",
        "Category": application.applicant_type || "",
        "Email": application.email || "",
        "Phone": application.phone || "",
        "County": application.county || "",
        "Date Submitted": application.submitted_at
            ? new Date(application.submitted_at).toLocaleString("en-KE")
            : "",
        "Status": application.status || "Pending"
    }));
}

function validateExportData() {
    if (reportApplications.length === 0) {
        alert(
            "There are no applications to export. Generate a report first."
        );

        return false;
    }

    return true;
}


// ======================================================
// 22. DOWNLOAD FILE HELPER
// ======================================================

function downloadFile(blob, filename) {
    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;
    link.download = filename;

    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(() => URL.revokeObjectURL(url), 1000);
}


// ======================================================
// 23. EXPORT CSV
// ======================================================

function exportCSV() {
    if (!validateExportData()) return;

    const rows = getReportExportData();
    const headers = Object.keys(rows[0]);

    function escapeCSV(value) {
        let text = String(value ?? "");

        if (/^[\s]*[=+\-@]/.test(text)) {
            text = "'" + text;
        }

        return `"${text.replace(/"/g, '""')}"`;
    }

    const csvContent = [
        headers.map(escapeCSV).join(","),
        ...rows.map(row =>
            headers.map(header => escapeCSV(row[header])).join(",")
        )
    ].join("\r\n");

    const blob = new Blob(
        ["\uFEFF" + csvContent],
        { type: "text/csv;charset=utf-8;" }
    );

    downloadFile(blob, "FarmSphere_Application_Report.csv");
}


// ======================================================
// 24. EXPORT EXCEL
// ======================================================

function exportExcel() {
    if (!validateExportData()) return;

    if (typeof XLSX === "undefined") {
        alert(
            "Excel export library is unavailable. Check your internet connection."
        );

        return;
    }

    const rows = getReportExportData();

    const worksheet = XLSX.utils.json_to_sheet(rows);

    worksheet["!cols"] = [
        { wch: 25 },
        { wch: 15 },
        { wch: 30 },
        { wch: 18 },
        { wch: 18 },
        { wch: 23 },
        { wch: 18 }
    ];

    const workbook = XLSX.utils.book_new();

    XLSX.utils.book_append_sheet(
        workbook,
        worksheet,
        "Applications Report"
    );

    XLSX.writeFile(
        workbook,
        "FarmSphere_Application_Report.xlsx"
    );
}


// ======================================================
// 25. EXPORT PDF
// ======================================================

function exportPDF() {
    if (!validateExportData()) return;

    if (!window.jspdf || !window.jspdf.jsPDF) {
        alert(
            "PDF export library is unavailable. Check your internet connection."
        );

        return;
    }

    const { jsPDF } = window.jspdf;

    const pdf = new jsPDF({
        orientation: "landscape",
        unit: "mm",
        format: "a4"
    });

    const rows = getReportExportData();
    const headers = Object.keys(rows[0]);

    const tableRows = rows.map(row =>
        headers.map(header => String(row[header] ?? ""))
    );

    pdf.setFontSize(18);
    pdf.text("FarmSphere Application Report", 14, 18);

    pdf.setFontSize(10);

    pdf.text(
        "Generated: " + new Date().toLocaleString("en-KE"),
        14,
        26
    );

    pdf.text(
        "Total applications: " + reportApplications.length,
        14,
        32
    );

    if (typeof pdf.autoTable !== "function") {
        alert(
            "PDF table library is unavailable. Please refresh the page."
        );

        return;
    }

    pdf.autoTable({
        head: [headers],
        body: tableRows,
        startY: 39,
        theme: "grid",

        styles: {
            fontSize: 8,
            cellPadding: 3,
            overflow: "linebreak"
        },

        headStyles: {
            fillColor: [23, 77, 53]
        }
    });

    pdf.save("FarmSphere_Application_Report.pdf");
}


// ======================================================
// 26. CLEAR REPORT FILTERS
// ======================================================

function clearReportFilters() {
    [
        "reportCategory",
        "reportStatus",
        "reportCounty"
    ].forEach(id => {
        const element = getElement(id);

        if (element) element.value = "All";
    });

    [
        "reportStartDate",
        "reportEndDate"
    ].forEach(id => {
        const element = getElement(id);

        if (element) element.value = "";
    });

    generateReport();
}


// ======================================================
// 27. REPORT EVENT LISTENERS
// ======================================================

function setupReportEventListeners() {
    const generateButton = getElement("generateReportButton");

    if (generateButton) {
        generateButton.addEventListener("click", generateReport);
    }

    [
        "reportCategory",
        "reportStatus",
        "reportCounty",
        "reportStartDate",
        "reportEndDate"
    ].forEach(id => {
        const element = getElement(id);

        if (element) {
            element.addEventListener("change", generateReport);
        }
    });

    const clearButton = getElement("clearReportFiltersButton");

    if (clearButton) {
        clearButton.addEventListener("click", clearReportFilters);
    }

    const csvButton = getElement("exportCsvButton");

    if (csvButton) {
        csvButton.addEventListener("click", exportCSV);
    }

    const excelButton = getElement("exportExcelButton");

    if (excelButton) {
        excelButton.addEventListener("click", exportExcel);
    }

    const pdfButton = getElement("exportPdfButton");

    if (pdfButton) {
        pdfButton.addEventListener("click", exportPDF);
    }
}


// ======================================================
// 28. ADMINISTRATOR MANAGEMENT
// SUPER ADMINISTRATOR ONLY
// ======================================================

async function loadAdministratorUsers() {
    if (!isSuperAdministrator()) {
        throw new Error(
            "Only Super Administrators can manage administrator accounts."
        );
    }

    const table = getElement("adminUsersTable");

    if (table) {
        table.innerHTML = `
            <tr>
                <td colspan="6">Loading administrator accounts...</td>
            </tr>
        `;
    }

    const { data, error } = await supabaseClient
        .from("admin_users")
        .select("user_id, full_name, email, role, is_active, created_at")
        .order("created_at", { ascending: false });

    if (error) {
        console.error("Administrator loading error:", error);
        throw error;
    }

    administratorUsers = data || [];

    updateAdministratorStatistics();
    renderAdministratorUsers();

    console.log(
        "Loaded " + administratorUsers.length +
        " administrator accounts."
    );
}


// ======================================================
// 29. ADMINISTRATOR STATISTICS
// ======================================================

function updateAdministratorStatistics() {
    const total = administratorUsers.length;

    const active = administratorUsers.filter(
        user => user.is_active === true
    ).length;

    const inactive = administratorUsers.filter(
        user => user.is_active !== true
    ).length;

    if (getElement("adminTotalCount")) {
        getElement("adminTotalCount").textContent = total;
    }

    if (getElement("adminActiveCount")) {
        getElement("adminActiveCount").textContent = active;
    }

    if (getElement("adminInactiveCount")) {
        getElement("adminInactiveCount").textContent = inactive;
    }
}


// ======================================================
// 30. DISPLAY ADMINISTRATOR ACCOUNTS
// ======================================================

function renderAdministratorUsers() {
    const table = getElement("adminUsersTable");

    if (!table) return;

    if (!administratorUsers.length) {
        table.innerHTML = `
            <tr>
                <td colspan="6">
                    No administrator accounts were found.
                </td>
            </tr>
        `;

        return;
    }

    table.innerHTML = "";

    administratorUsers.forEach(user => {
        const row = document.createElement("tr");

        // Name
        const nameCell = document.createElement("td");
        nameCell.textContent = user.full_name || "Not provided";

        // Email
        const emailCell = document.createElement("td");
        emailCell.textContent = user.email || "Not provided";

        // Role selector
        const roleCell = document.createElement("td");
        const roleSelect = document.createElement("select");

        ADMIN_ROLES.forEach(role => {
            const option = document.createElement("option");

            option.value = role;
            option.textContent = role;
            option.selected = user.role === role;

            roleSelect.appendChild(option);
        });

        const isOwnAccount =
            user.user_id === currentAdministrator.user_id;

        roleSelect.disabled = isOwnAccount;

        roleSelect.addEventListener("change", async function () {
            const newRole = roleSelect.value;
            const previousRole = user.role;

            if (!ADMIN_ROLES.includes(newRole)) {
                roleSelect.value = previousRole;
                return;
            }

            if (!confirm(
                "Change this administrator's role to " + newRole + "?"
            )) {
                roleSelect.value = previousRole;
                return;
            }

            roleSelect.disabled = true;

            try {
                await updateAdministrator(user.user_id, {
                    role: newRole
                });

                user.role = newRole;

                showUserManagementMessage(
                    "Administrator role updated successfully.",
                    true
                );

                await loadAdministratorUsers();

            } catch (error) {
                console.error("Role update failed:", error);

                alert(
                    "Unable to update the administrator role. Check your permissions."
                );

                roleSelect.value = previousRole;

            } finally {
                roleSelect.disabled = isOwnAccount;
            }
        });

        roleCell.appendChild(roleSelect);

        // Account status
        const statusCell = document.createElement("td");

        const statusLabel = document.createElement("span");

        statusLabel.textContent = user.is_active
            ? "Active"
            : "Inactive";

        statusLabel.style.fontWeight = "bold";
        statusLabel.style.color = user.is_active
            ? "#174D35"
            : "#b42318";

        statusCell.appendChild(statusLabel);

        // Date created
        const dateCell = document.createElement("td");

        dateCell.textContent = formatDate(user.created_at);

        // Actions
        const actionCell = document.createElement("td");

        const toggleButton = document.createElement("button");

        toggleButton.type = "button";

        toggleButton.textContent = user.is_active
            ? "Deactivate"
            : "Activate";

        toggleButton.disabled = isOwnAccount;

        Object.assign(toggleButton.style, {
            padding: "8px 12px",
            border: "none",
            borderRadius: "6px",
            cursor: isOwnAccount ? "not-allowed" : "pointer",
            background: user.is_active ? "#b42318" : "#174D35",
            color: "#ffffff"
        });

        toggleButton.addEventListener("click", async function () {
            if (isOwnAccount) return;

            const newActiveStatus = !user.is_active;

            const action = newActiveStatus
                ? "activate"
                : "deactivate";

            if (!confirm(
                "Are you sure you want to " + action +
                " this administrator account?"
            )) {
                return;
            }

            toggleButton.disabled = true;

            try {
                await updateAdministrator(user.user_id, {
                    is_active: newActiveStatus
                });

                user.is_active = newActiveStatus;

                showUserManagementMessage(
                    "Administrator account " + action + "d successfully.",
                    true
                );

                await loadAdministratorUsers();

            } catch (error) {
                console.error("Account status update failed:", error);

                alert(
                    "Unable to update this account. Please check your permissions."
                );

            } finally {
                toggleButton.disabled = false;
            }
        });

        actionCell.appendChild(toggleButton);

        row.appendChild(nameCell);
        row.appendChild(emailCell);
        row.appendChild(roleCell);
        row.appendChild(statusCell);
        row.appendChild(dateCell);
        row.appendChild(actionCell);

        table.appendChild(row);
    });
}


// ======================================================
// 31. UPDATE ADMINISTRATOR ACCOUNT
// ======================================================

async function updateAdministrator(userId, updates) {
    if (!isSuperAdministrator()) {
        throw new Error(
            "You do not have permission to manage administrators."
        );
    }

    if (userId === currentAdministrator.user_id) {
        throw new Error(
            "You cannot change your own role or account status here."
        );
    }

    const allowedFields = ["role", "is_active"];

    const updateKeys = Object.keys(updates);

    if (
        updateKeys.length !== 1 ||
        !allowedFields.includes(updateKeys[0])
    ) {
        throw new Error("Invalid administrator update.");
    }

    if (
        updates.role &&
        !ADMIN_ROLES.includes(updates.role)
    ) {
        throw new Error("Invalid administrator role.");
    }

    const { data, error } = await supabaseClient
        .from("admin_users")
        .update(updates)
        .eq("user_id", userId)
        .select("user_id");

    if (error) throw error;

    if (!data || data.length === 0) {
        throw new Error(
            "No administrator record was updated. Check database permissions."
        );
    }

    return true;
}


// ======================================================
// 32. USER MANAGEMENT MESSAGES
// ======================================================

function showUserManagementMessage(message, success = false) {
    const messageElement = getElement("userManagementMessage");

    if (!messageElement) return;

    messageElement.textContent = message;

    messageElement.style.color = success
        ? "#174D35"
        : "#b42318";
}


// ======================================================
// 33. SEND ADMINISTRATOR INVITATION
// SECURE SUPABASE EDGE FUNCTION
// ======================================================

function showInvitationMessage(message, success = false) {
    const messageElement = getElement("inviteAdminMessage");

    if (!messageElement) return;

    messageElement.textContent = message;

    messageElement.style.color = success
        ? "#174D35"
        : "#b42318";
}

async function sendAdministratorInvitation(event) {
    event.preventDefault();

    if (!isSuperAdministrator()) {
        showInvitationMessage(
            "Only a Super Administrator can send invitations."
        );

        return;
    }

    const form = getElement("inviteAdminForm");
    const submitButton = getElement("inviteAdminButton");

    const fullName = getElement("inviteAdminName")?.value.trim();
    const email = getElement("inviteAdminEmail")?.value.trim().toLowerCase();
    const role = getElement("inviteAdminRole")?.value;

    if (!form || !submitButton) return;

    if (!fullName || fullName.length < 2 || fullName.length > 100) {
        showInvitationMessage(
            "Please enter a valid full name between 2 and 100 characters."
        );
        return;
    }

    if (
        !email ||
        email.length > 254 ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    ) {
        showInvitationMessage(
            "Please enter a valid email address."
        );
        return;
    }

    const permittedInvitationRoles = [
        "Application Manager",
        "Farmer Relations Officer",
        "Investor Relations Officer",
        "Partnership Manager"
    ];

    if (!permittedInvitationRoles.includes(role)) {
        showInvitationMessage(
            "Please select a valid administrator role."
        );
        return;
    }

    // Prevent inviting an existing administrator again.
    const existingAdministrator = administratorUsers.find(
        user => String(user.email || "").toLowerCase() === email
    );

    if (existingAdministrator) {
        showInvitationMessage(
            "This email already belongs to an administrator account."
        );
        return;
    }

    submitButton.disabled = true;
    submitButton.textContent = "Sending Invitation...";

    showInvitationMessage(
        "Please wait while FarmSphere processes the invitation...",
        true
    );

    try {
        const { data, error } =
            await supabaseClient.functions.invoke(
                "invite-administrator",
                {
                    body: {
                        full_name: fullName,
                        email: email,
                        role: role
                    }
                }
            );

        if (error) {
            console.error("Invitation function error:", error);

            let errorMessage = error.message ||
                "The invitation could not be sent.";

            // Read a detailed response from the Edge Function if available.
            if (error.context && typeof error.context.json === "function") {
                try {
                    const responseBody = await error.context.json();

                    if (responseBody?.error) {
                        errorMessage = responseBody.error;
                    }
                } catch (readError) {
                    console.warn(
                        "Could not read invitation error response:",
                        readError
                    );
                }
            }

            throw new Error(errorMessage);
        }

        if (!data || data.success !== true) {
            throw new Error(
                data?.error || "The invitation was not confirmed."
            );
        }

        showInvitationMessage(
            data.message ||
            "Administrator invitation sent successfully.",
            true
        );

        form.reset();

        await loadAdministratorUsers();

        showUserManagementMessage(
            "Administrator invitation processed successfully.",
            true
        );

    } catch (error) {
        console.error(
            "FarmSphere administrator invitation failed:",
            error
        );

        showInvitationMessage(
            error.message ||
            "Unable to send the invitation. Please try again."
        );

    } finally {
        submitButton.disabled = false;
        submitButton.textContent = "Send Administrator Invitation";
    }
}


// ======================================================
// 34. INVITATION FORM EVENT LISTENER
// ======================================================

function setupAdministratorInvitation() {
    const form = getElement("inviteAdminForm");

    if (!form) {
        console.warn("Administrator invitation form was not found.");
        return;
    }

    form.addEventListener(
        "submit",
        sendAdministratorInvitation
    );
}


// ======================================================
// 35. REFRESH DASHBOARD
// ======================================================

async function refreshDashboard() {
    const refreshButton = getElement("refreshButton");

    if (refreshButton) {
        refreshButton.disabled = true;
    }

    try {
        await loadApplications();

        if (isSuperAdministrator()) {
            await loadAdministratorUsers();
        }

        console.log("FarmSphere dashboard refreshed.");

    } catch (error) {
        console.error("Dashboard refresh failed:", error);

        showSecurityMessage(
            "Unable to load dashboard information. Please refresh and try again."
        );

    } finally {
        if (refreshButton) {
            refreshButton.disabled = false;
        }
    }
}


// ======================================================
// 36. LOGOUT
// ======================================================

async function logoutAdministrator() {
    const confirmed = confirm(
        "Are you sure you want to log out?"
    );

    if (!confirmed) return;

    const { error } = await supabaseClient.auth.signOut();

    if (error) {
        console.error("Logout failed:", error);
        alert("Logout failed. Please try again.");
        return;
    }

    window.location.replace("login.html");
}


// ======================================================
// 37. INITIALIZE DASHBOARD
// ======================================================

document.addEventListener("DOMContentLoaded", async function () {
    try {
        const yearElement = getElement("year");

        if (yearElement) {
            yearElement.textContent = new Date().getFullYear();
        }

        const authorized = await verifyAdministrator();

        if (!authorized) return;

        createApplicationFilters();
        setupReportEventListeners();

        // Connect administrator invitation form.
        setupAdministratorInvitation();

        const logoutButton = getElement("logoutButton");

        if (logoutButton) {
            logoutButton.addEventListener(
                "click",
                logoutAdministrator
            );
        }

        const refreshButton = getElement("refreshButton");

        if (refreshButton) {
            refreshButton.addEventListener(
                "click",
                refreshDashboard
            );
        }

        await refreshDashboard();

        console.log(
            "FarmSphere administration dashboard initialized successfully."
        );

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
