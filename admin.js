
// FarmSphere Administration Dashboard
// Demonstration data only — not connected to real applications.

const applications = [
    {
        name: "John Otieno",
        category: "Farmer",
        date: "2026-12-01",
        status: "Pending"
    },
    {
        name: "Mary Achieng",
        category: "Investor",
        date: "2026-11-30",
        status: "Under Review"
    },
    {
        name: "David Kamau",
        category: "Partner",
        date: "2026-11-29",
        status: "Approved"
    },
    {
        name: "Grace Atieno",
        category: "Farmer",
        date: "2026-11-28",
        status: "Pending"
    },
    {
        name: "Peter Mwangi",
        category: "Investor",
        date: "2026-11-27",
        status: "Under Review"
    }
];

// Update dashboard statistics
function updateStatistics() {
    const farmers = applications.filter(
        app => app.category === "Farmer"
    ).length;

    const investors = applications.filter(
        app => app.category === "Investor"
    ).length;

    const partners = applications.filter(
        app => app.category === "Partner"
    ).length;

    document.getElementById("farmerCount").textContent = farmers;
    document.getElementById("investorCount").textContent = investors;
    document.getElementById("partnerCount").textContent = partners;
    document.getElementById("totalCount").textContent = applications.length;
}

// Display applications in the table
function displayApplications() {
    const table = document.getElementById("applicationTable");

    table.innerHTML = "";

    applications.forEach(application => {
        const row = document.createElement("tr");

        const nameCell = document.createElement("td");
        nameCell.textContent = application.name;

        const categoryCell = document.createElement("td");
        categoryCell.textContent = application.category;

        const dateCell = document.createElement("td");
        dateCell.textContent = application.date;

        const statusCell = document.createElement("td");
        const statusBadge = document.createElement("span");

        statusBadge.className = "status";
        statusBadge.textContent = application.status;

        statusCell.appendChild(statusBadge);

        row.appendChild(nameCell);
        row.appendChild(categoryCell);
        row.appendChild(dateCell);
        row.appendChild(statusCell);

        table.appendChild(row);
    });
}

// Refresh dashboard
function refreshDashboard() {
    updateStatistics();
    displayApplications();

    console.log("FarmSphere dashboard refreshed.");
}

// Initialize dashboard after HTML has loaded
document.addEventListener("DOMContentLoaded", function () {

    // Display current year
    document.getElementById("year").textContent =
        new Date().getFullYear();

    // Refresh button
    document.getElementById("refreshButton").addEventListener(
        "click",
        refreshDashboard
    );

    // Load dashboard
    refreshDashboard();

});
