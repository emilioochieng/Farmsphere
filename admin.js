
// FarmSphere Administration Dashboard
// Access is restricted to authorized Supabase administrators.

// Connect to Supabase
const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_ANON_KEY
);

// Demonstration records only.
// These are fictional and are not real FarmSphere applications.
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

// Display a security message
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

// Check whether the logged-in user is an authorized administrator
async function verifyAdministrator() {

    const { data: sessionData, error: sessionError } =
        await supabaseClient.auth.getSession();

    if (sessionError) {
        throw sessionError;
    }

    const session = sessionData?.session;

    // No active session: return to login page
    if (!session) {
        window.location.replace("login.html");
        return false;
    }

    const user = session.user;

    // Check the administrator access table
    const { data: adminRecord, error: adminError } =
        await supabaseClient
            .from("admin_users")
            .select("user_id")
            .eq("user_id", user.id)
            .maybeSingle();

    if (adminError) {
        throw adminError;
    }

    // Authenticated but not an authorized administrator
    if (!adminRecord) {
        await supabaseClient.auth.signOut();
        window.location.replace("login.html");
        return false;
    }

    return true;
}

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
    document.getElementById("totalCount").textContent =
        applications.length;
}

// Display demonstration applications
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

// Initialize dashboard only after administrator verification
document.addEventListener("DOMContentLoaded", async function () {

    try {

        const authorized = await verifyAdministrator();

        if (!authorized) return;

        // Display current year
        document.getElementById("year").textContent =
            new Date().getFullYear();

        // Secure administrator logout
document.getElementById("logoutButton").addEventListener(
    "click",
    async function () {

        const { error } = await supabaseClient.auth.signOut();

        if (error) {
            alert("Logout failed. Please try again.");
            return;
        }

        window.location.replace("login.html");
    }
);

        // Load dashboard after successful authorization
        refreshDashboard();

        console.log("FarmSphere administrator access verified.");

    } catch (error) {

        console.error("FarmSphere security check failed:", error);

        showSecurityMessage(
            "Unable to verify administrator access. Please try again later."
        );
    }

});
