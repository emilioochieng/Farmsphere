
/* =========================================================
   TERRAPULSE AI — FARMER DASHBOARD
   FarmSphere Supabase integration
   ========================================================= */

(() => {
    "use strict";

    const BUCKET_NAME = "terrapulse-farm-images";
    const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

    const supabaseClient = window.supabase.createClient(
        SUPABASE_URL,
        SUPABASE_ANON_KEY
    );

    let currentUser = null;
    let farmerProfile = null;
    let farms = [];
    let assessments = [];
    let recommendations = [];
    let reviews = [];

    const $ = (id) => document.getElementById(id);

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
        if (!value) return "Date unavailable";

        const date = new Date(value);

        return Number.isNaN(date.getTime())
            ? "Date unavailable"
            : date.toLocaleDateString("en-KE", {
                day: "numeric",
                month: "short",
                year: "numeric"
            });
    }

    function showMessage(message, type = "success") {
        const element = $("dashboardMessage");

        if (!element) return;

        element.textContent = message;
        element.className = `message-box ${type}`;
        element.style.display = "block";

        element.scrollIntoView({
            behavior: "smooth",
            block: "nearest"
        });
    }

    function hideMessage() {
        const element = $("dashboardMessage");

        if (!element) return;

        element.textContent = "";
        element.style.display = "none";
    }

    function setButtonLoading(button, loading, loadingText, normalText) {
        if (!button) return;

        button.disabled = loading;
        button.textContent = loading ? loadingText : normalText;
    }

    function renderEmpty(elementId, message) {
        const element = $(elementId);

        if (element) {
            element.innerHTML =
                `<div class="empty-state">${escapeHTML(message)}</div>`;
        }
    }

    function renderList(elementId, items, emptyMessage, renderer) {
        const element = $(elementId);

        if (!element) return;

        if (!items.length) {
            renderEmpty(elementId, emptyMessage);
            return;
        }

        element.innerHTML = items.map(renderer).join("");
    }

    /* =====================================================
       DASHBOARD NAVIGATION
       ===================================================== */

    function initialiseNavigation() {
        document.querySelectorAll(".dashboard-nav [data-target]")
            .forEach(button => {
                button.addEventListener("click", () => {
                    openSection(button.dataset.target);
                });
            });

        document.querySelectorAll("[data-open-section]")
            .forEach(button => {
                button.addEventListener("click", () => {
                    openSection(button.dataset.openSection);
                });
            });
    }

    function openSection(sectionId) {
        const target = $(sectionId);

        if (!target) return;

        document.querySelectorAll(".dashboard-section")
            .forEach(section => section.classList.remove("active"));

        document.querySelectorAll(".dashboard-nav [data-target]")
            .forEach(button => {
                button.classList.toggle(
                    "active",
                    button.dataset.target === sectionId
                );
            });

        target.classList.add("active");

        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });
    }

    /* =====================================================
       AUTHENTICATION
       ===================================================== */

    async function initialiseDashboard() {
        try {
            const { data, error } =
                await supabaseClient.auth.getSession();

            if (error) throw error;

            if (!data.session) {
                window.location.replace("farmer-login.html");
                return;
            }

            const { data: userData, error: userError } =
                await supabaseClient.auth.getUser();

            if (userError || !userData.user) {
                await supabaseClient.auth.signOut();
                window.location.replace("farmer-login.html");
                return;
            }

            currentUser = userData.user;

            const accountType =
                currentUser.user_metadata?.account_type;

            if (accountType !== "farmer") {
                await supabaseClient.auth.signOut();

                window.location.replace("farmer-login.html");
                return;
            }

            initialiseNavigation();
            initialiseForms();
            initialiseLogout();

            await loadDashboard();

        } catch (error) {
            console.error("Dashboard initialisation error:", error);

            showMessage(
                "Unable to load your dashboard. Please sign in again.",
                "error"
            );
        }
    }

    /* =====================================================
       FARMER PROFILE
       ===================================================== */

    async function loadProfile() {
        const { data, error } = await supabaseClient
            .from("farmer_profiles")
            .select("*")
            .eq("user_id", currentUser.id)
            .maybeSingle();

        if (error) throw error;

        const metadata = currentUser.user_metadata || {};

        farmerProfile = data || {
            full_name: metadata.full_name || "Farmer",
            phone: metadata.phone || "",
            county: metadata.county || "",
            sub_county: metadata.sub_county || "",
            village: metadata.village || "",
            farming_type: metadata.farming_type || ""
        };

        const name = farmerProfile.full_name || "Farmer";

        $("farmerName").textContent = name;
        $("farmerCounty").textContent = farmerProfile.county
            ? `Your farming activities in ${farmerProfile.county} County.`
            : "Your agricultural workspace at a glance.";

        $("profileName").textContent = name;
        $("profileEmail").textContent = currentUser.email || "Not provided";
        $("profilePhone").textContent = farmerProfile.phone || "Not provided";
        $("profileCounty").textContent = farmerProfile.county || "Not provided";
        $("profileSubCounty").textContent =
            farmerProfile.sub_county || "Not provided";
        $("profileVillage").textContent =
            farmerProfile.village || "Not provided";
        $("profileFarmingType").textContent =
            farmerProfile.farming_type || "Not provided";
    }

    /* =====================================================
       LOAD FARMS
       ===================================================== */

    async function loadFarms() {
        const { data, error } = await supabaseClient
            .from("farms")
            .select("*")
            .eq("owner_id", currentUser.id)
            .order("created_at", { ascending: false });

        if (error) throw error;

        farms = data || [];

        $("totalFarms").textContent = farms.length;

        renderList(
            "farmsList",
            farms.slice(0, 5),
            "You have not registered a farm yet.",
            renderFarm
        );

        renderList(
            "allFarmsList",
            farms,
            "You have not registered any farms yet.",
            renderFarm
        );

        const farmSelect = $("soilFarm");

        if (farmSelect) {
            farmSelect.innerHTML =
                '<option value="">Select a registered farm</option>';

            farms.forEach(farm => {
                const option = document.createElement("option");

                option.value = farm.id;
                option.textContent = farm.farm_name;

                farmSelect.appendChild(option);
            });
        }
    }

    function renderFarm(farm) {
        const crops = Array.isArray(farm.crops)
            ? farm.crops.join(", ")
            : "";

        const livestock = Array.isArray(farm.livestock)
            ? farm.livestock.join(", ")
            : "";

        return `
            <div class="list-item">
                <div>
                    <h4>${escapeHTML(farm.farm_name)}</h4>
                    <p>
                        ${escapeHTML(farm.county || "County not provided")}
                        ${farm.sub_county
                            ? " · " + escapeHTML(farm.sub_county)
                            : ""}
                    </p>
                    <small>
                        ${farm.farm_size_acres
                            ? escapeHTML(farm.farm_size_acres) + " acres"
                            : "Farm size not provided"}
                    </small>
                    ${crops
                        ? `<p>Crops: ${escapeHTML(crops)}</p>`
                        : ""}
                    ${livestock
                        ? `<p>Livestock: ${escapeHTML(livestock)}</p>`
                        : ""}
                </div>
                <span class="status-badge">Registered</span>
            </div>
        `;
    }

    /* =====================================================
       REGISTER A FARM
       ===================================================== */

    function initialiseForms() {
        $("farmForm")?.addEventListener("submit", saveFarm);
        $("soilForm")?.addEventListener("submit", submitSoilAssessment);
    }

    async function saveFarm(event) {
        event.preventDefault();
        hideMessage();

        const button = $("saveFarmButton");

        const farmName = $("farmName").value.trim();

        if (!farmName) {
            showMessage("Please enter a farm name.", "error");
            return;
        }

        const sizeValue = $("farmSize").value.trim();

        if (sizeValue && Number(sizeValue) < 0) {
            showMessage("Farm size cannot be negative.", "error");
            return;
        }

        const farmData = {
            owner_id: currentUser.id,
            farm_name: farmName,
            county: $("farmCounty").value.trim() || null,
            sub_county: $("farmSubCounty").value.trim() || null,
            village: $("farmVillage").value.trim() || null,
            farm_size_acres: sizeValue ? Number(sizeValue) : null,
            farming_type: $("farmType").value || null,
            crops: parseCommaList($("farmCrops").value),
            livestock: parseCommaList($("farmLivestock").value)
        };

        setButtonLoading(
            button,
            true,
            "Saving farm...",
            "Save Farm"
        );

        try {
            const { error } = await supabaseClient
                .from("farms")
                .insert(farmData);

            if (error) throw error;

            $("farmForm").reset();

            await loadFarms();
            await loadDashboardStats();

            showMessage("Your farm has been registered successfully.");

        } catch (error) {
            console.error("Farm registration error:", error);

            showMessage(
                error.message || "Unable to register your farm.",
                "error"
            );

        } finally {
            setButtonLoading(
                button,
                false,
                "Saving farm...",
                "Save Farm"
            );
        }
    }

    function parseCommaList(value) {
        return value
            .split(",")
            .map(item => item.trim())
            .filter(Boolean);
    }

    /* =====================================================
       SOIL ASSESSMENT SUBMISSION
       ===================================================== */

    async function submitSoilAssessment(event) {
        event.preventDefault();
        hideMessage();

        const button = $("submitSoilButton");

        const farmId = $("soilFarm").value;
        const notes = $("soilNotes").value.trim();
        const file = $("soilImage").files[0];

        if (!farmId || !notes) {
            showMessage(
                "Please select a farm and describe your observations.",
                "error"
            );
            return;
        }

        const selectedFarm = farms.find(farm => farm.id === farmId);

        if (!selectedFarm) {
            showMessage("Please select one of your registered farms.", "error");
            return;
        }

        if (file) {
            const allowedTypes = [
                "image/jpeg",
                "image/png",
                "image/webp"
            ];

            if (!allowedTypes.includes(file.type)) {
                showMessage(
                    "Please upload a JPG, PNG or WEBP image.",
                    "error"
                );
                return;
            }

            if (file.size > MAX_IMAGE_SIZE) {
                showMessage(
                    "Your image exceeds the 5 MB limit.",
                    "error"
                );
                return;
            }
        }

        setButtonLoading(
            button,
            true,
            "Submitting...",
            "Submit Assessment"
        );

        let uploadedPath = null;
        let imageRecordId = null;

        try {
            // Upload an optional image into the farmer's own folder.
            if (file) {
                const safeFilename = file.name
                    .replace(/[^a-zA-Z0-9._-]/g, "_");

                uploadedPath =
                    `${currentUser.id}/${farmId}/${Date.now()}-${safeFilename}`;

                const { error: uploadError } = await supabaseClient
                    .storage
                    .from(BUCKET_NAME)
                    .upload(uploadedPath, file, {
                        contentType: file.type,
                        upsert: false
                    });

                if (uploadError) throw uploadError;

                const { data: imageRecord, error: imageError } =
                    await supabaseClient
                        .from("farm_images")
                        .insert({
                            farm_id: farmId,
                            storage_path: uploadedPath,
                            image_type: "soil_assessment"
                        })
                        .select("id")
                        .single();

                if (imageError) throw imageError;

                imageRecordId = imageRecord.id;
            }

            const { error: assessmentError } = await supabaseClient
                .from("soil_analyses")
                .insert({
                    farm_id: farmId,
                    analysis_type: "photo_assessment",
                    status: "pending",
                    observations: {
                        notes: notes,
                        image_submitted: Boolean(file)
                    }
                });

            if (assessmentError) throw assessmentError;

            $("soilForm").reset();

            await loadAssessments();
            await loadDashboardStats();

            showMessage(
                "Your assessment request has been submitted successfully. " +
                "It is awaiting review."
            );

        } catch (error) {
            console.error("Soil assessment error:", error);

            // Clean up an uploaded image if the assessment could not be saved.
            if (uploadedPath) {
                if (imageRecordId) {
                    await supabaseClient
                        .from("farm_images")
                        .delete()
                        .eq("id", imageRecordId);
                }

                await supabaseClient
                    .storage
                    .from(BUCKET_NAME)
                    .remove([uploadedPath]);
            }

            showMessage(
                error.message || "Unable to submit your assessment.",
                "error"
            );

        } finally {
            setButtonLoading(
                button,
                false,
                "Submitting...",
                "Submit Assessment"
            );
        }
    }

    /* =====================================================
       LOAD SOIL ASSESSMENTS
       ===================================================== */

    async function loadAssessments() {
        const farmIds = farms.map(farm => farm.id);

        assessments = [];

        if (farmIds.length) {
            const { data, error } = await supabaseClient
                .from("soil_analyses")
                .select("*")
                .in("farm_id", farmIds)
                .order("created_at", { ascending: false });

            if (error) throw error;

            assessments = data || [];
        }

        renderList(
            "assessmentsList",
            assessments.slice(0, 5),
            "You have not submitted any soil assessments.",
            renderAssessment
        );

        renderList(
            "allAssessmentsList",
            assessments,
            "Your assessment history will appear here.",
            renderAssessment
        );

        $("pendingAssessments").textContent =
            assessments.filter(item => item.status === "pending").length;
    }

    function renderAssessment(assessment) {
        const farm = farms.find(item => item.id === assessment.farm_id);

        const notes = assessment.observations?.notes || "";

        return `
            <div class="list-item">
                <div>
                    <h4>${escapeHTML(farm?.farm_name || "Farm assessment")}</h4>
                    <p>${escapeHTML(notes || "No observations recorded.")}</p>
                    <small>${formatDate(assessment.created_at)}</small>
                </div>
                <span class="status-badge">
                    ${escapeHTML(assessment.status || "pending")}
                </span>
            </div>
        `;
    }

    /* =====================================================
       LOAD CROP RECOMMENDATIONS
       ===================================================== */

    async function loadRecommendations() {
        const farmIds = farms.map(farm => farm.id);

        recommendations = [];

        if (farmIds.length) {
            const { data, error } = await supabaseClient
                .from("crop_recommendations")
                .select("*")
                .in("farm_id", farmIds)
                .order("created_at", { ascending: false });

            if (error) throw error;

            recommendations = data || [];
        }

        $("recommendationCount").textContent =
            recommendations.length;

        renderList(
            "recommendationsList",
            recommendations,
            "No crop recommendations are available yet.",
            renderRecommendation
        );
    }

    function renderRecommendation(item) {
        const farm = farms.find(farm => farm.id === item.farm_id);

        let guidance = "";

        if (item.planting_guidance) {
            guidance = typeof item.planting_guidance === "string"
                ? item.planting_guidance
                : JSON.stringify(item.planting_guidance, null, 2);
        }

        return `
            <div class="list-item">
                <div>
                    <h4>${escapeHTML(item.recommended_crop)}</h4>
                    <p>${escapeHTML(item.recommendation)}</p>
                    <small>
                        Farm: ${escapeHTML(farm?.farm_name || "Farm")}
                        · ${formatDate(item.created_at)}
                    </small>
                    ${guidance
                        ? `<p>Planting guidance: ${escapeHTML(guidance)}</p>`
                        : ""}
                </div>
                <span class="status-badge">
                    ${escapeHTML(item.status || "active")}
                </span>
            </div>
        `;
    }

    /* =====================================================
       LOAD AGRONOMIST REVIEWS
       ===================================================== */

    async function loadReviews() {
        const analysisIds = assessments.map(item => item.id);

        reviews = [];

        if (analysisIds.length) {
            const { data, error } = await supabaseClient
                .from("agronomist_reviews")
                .select("*")
                .in("soil_analysis_id", analysisIds)
                .order("created_at", { ascending: false });

            if (error) throw error;

            reviews = data || [];
        }

        renderList(
            "reviewsList",
            reviews,
            "No agronomist reviews are available yet.",
            renderReview
        );
    }

    function renderReview(review) {
        const assessment = assessments.find(
            item => item.id === review.soil_analysis_id
        );

        const farm = farms.find(
            item => item.id === assessment?.farm_id
        );

        let guidance = "";

        if (review.recommendations) {
            guidance = typeof review.recommendations === "string"
                ? review.recommendations
                : JSON.stringify(review.recommendations, null, 2);
        }

        return `
            <div class="list-item">
                <div>
                    <h4>Agronomist feedback</h4>
                    <p>${escapeHTML(review.review_notes)}</p>
                    ${guidance
                        ? `<p>Recommendations: ${escapeHTML(guidance)}</p>`
                        : ""}
                    <small>
                        ${escapeHTML(farm?.farm_name || "Farm")}
                        · ${formatDate(review.created_at)}
                    </small>
                </div>
            </div>
        `;
    }

    /* =====================================================
       DASHBOARD REFRESH
       ===================================================== */

    async function loadDashboardStats() {
        $("totalFarms").textContent = farms.length;

        $("pendingAssessments").textContent =
            assessments.filter(item => item.status === "pending").length;

        $("recommendationCount").textContent =
            recommendations.length;
    }

    async function loadDashboard() {
        hideMessage();

        try {
            await loadProfile();
            await loadFarms();
            await loadAssessments();
            await loadRecommendations();
            await loadReviews();
            await loadDashboardStats();

        } catch (error) {
            console.error("Dashboard data loading error:", error);

            showMessage(
                "Some dashboard information could not be loaded. " +
                "Please refresh the page or check your account permissions.",
                "error"
            );
        }
    }

    /* =====================================================
       SIGN OUT
       ===================================================== */

    function initialiseLogout() {
        $("logoutButton")?.addEventListener("click", async () => {
            const button = $("logoutButton");

            button.disabled = true;
            button.textContent = "Signing out...";

            try {
                const { error } = await supabaseClient.auth.signOut();

                if (error) throw error;

                window.location.replace("farmer-login.html");

            } catch (error) {
                console.error("Logout error:", error);

                showMessage(
                    "Unable to sign out. Please try again.",
                    "error"
                );

                button.disabled = false;
                button.textContent = "Sign out";
            }
        });
    }

    /* =====================================================
       START APPLICATION
       ===================================================== */

    document.addEventListener("DOMContentLoaded", initialiseDashboard);

})();
