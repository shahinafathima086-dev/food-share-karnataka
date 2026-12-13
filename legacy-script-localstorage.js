const STORAGE_KEY = "foodshare_donations";

// GET SAVED DONATIONS
function getDonations() {
    try {
        return JSON.parse(
            localStorage.getItem(STORAGE_KEY) || "[]"
        );
    } catch (error) {
        console.error("Unable to read donations:", error);
        return [];
    }
}

// SAVE DONATIONS
function saveDonations(donations) {
    localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(donations)
    );
}

// DONATION FORM
const form = document.getElementById("donationForm");

if (form) {

    form.addEventListener("submit", function(event) {

        event.preventDefault();

        const prepared =
            document.getElementById("prepared").value;

        const deadline =
            document.getElementById("deadline").value;

        const now = new Date();

        if (!prepared || !deadline) {
            alert("Please enter preparation and collection times.");
            return;
        }

        if (new Date(prepared) > now) {
            alert("Preparation time cannot be in the future.");
            return;
        }

        if (
            new Date(deadline) <= now ||
            new Date(deadline) <= new Date(prepared)
        ) {
            alert("Please enter a valid future collection deadline.");
            return;
        }

        if (!document.getElementById("foodSafety").checked) {
            alert("Please confirm the food safety declaration.");
            return;
        }

        const donation = {

            id: Date.now(),

            donor:
                document.getElementById("donor").value.trim(),

            providerType:
                document.getElementById("providerType").value,

            food:
                document.getElementById("food").value.trim(),

            foodCategory:
                document.getElementById("foodCategory").value,

            quantity:
                Number(document.getElementById("quantity").value),

            quantityUnit:
                document.getElementById("quantityUnit").value,

            contact:
                document.getElementById("contact").value,

            prepared: prepared,

            deadline: deadline,

            district:
                document.getElementById("district").value,

            address:
                document.getElementById("address").value.trim(),

            details:
                document.getElementById("details").value.trim(),

            safetyConfirmed:
                document.getElementById("foodSafety").checked,

            status: "Available",

            requestedBy: null,

            collectedBy: null,

            distributionStatus: "Not Distributed",

            createdAt: new Date().toISOString()
        };

        if (
            !donation.donor ||
            !donation.food ||
            !donation.address ||
            donation.quantity <= 0
        ) {
            alert("Please enter all required information.");
            return;
        }

        const donations = getDonations();

        donations.push(donation);

        try {
            saveDonations(donations);

            alert("Food donation submitted successfully!");

            form.reset();

            window.location.href = "available.html";

        } catch (error) {
            alert("Unable to save donation. Please try again.");
            console.error(error);
        }

    });
}


// AVAILABLE FOOD PAGE
const foodList = document.getElementById("foodList");

if (foodList) {

    function displayFood() {

        foodList.innerHTML = "";

        const donations = getDonations();

        const now = new Date();

        const available = donations.filter(function(item) {

            return (
                item.status === "Available" &&
                new Date(item.deadline) > now
            );

        });

        const countElement =
            document.getElementById("donationCount");

        if (countElement) {
            countElement.textContent =
                available.length + " available donations";
        }

        if (available.length === 0) {

            foodList.textContent =
                "No available food donations currently.";

            return;
        }

        available.forEach(function(item) {

            const card = document.createElement("div");

            card.className = "food-card";

            function addText(label, value) {

                const p = document.createElement("p");

                p.textContent = label + ": " + (value || "Not provided");

                card.appendChild(p);
            }

            const heading = document.createElement("h3");

            heading.textContent = item.food;

            card.appendChild(heading);

            addText("Provider", item.donor);

            addText("Provider Type", item.providerType);

            addText("Category", item.foodCategory);

            addText(
                "Quantity",
                item.quantity + " " + item.quantityUnit
            );

            addText("District", item.district);

            addText("Pickup Address", item.address);

            addText(
                "Preparation Time",
                new Date(item.prepared).toLocaleString()
            );

            addText(
                "Collection Deadline",
                new Date(item.deadline).toLocaleString()
            );

            addText("Storage and Allergens", item.details);

            addText("Status", item.status);

            foodList.appendChild(card);

        });

    }

    displayFood();
}
// ================= NGO REGISTRATION =================

const NGO_STORAGE_KEY = "foodshare_ngos";

function getNGOs() {
    return JSON.parse(localStorage.getItem(NGO_STORAGE_KEY) || "[]");
}

function saveNGOs(ngos) {
    localStorage.setItem(NGO_STORAGE_KEY, JSON.stringify(ngos));
}

const ngoRegisterForm = document.getElementById("ngoRegisterForm");

if (ngoRegisterForm) {
    ngoRegisterForm.addEventListener("submit", function(event) {
        event.preventDefault();

        const ngoEmail = document.getElementById("ngoEmail").value
            .trim().toLowerCase();

        const ngos = getNGOs();

        // Check if this email is already registered
        const existingNGO = ngos.find(function(ngo) {
            return ngo.email === ngoEmail;
        });

        if (existingNGO) {
            alert("This email is already registered. Please login.");
            return;
        }

        const newNGO = {
            name: document.getElementById("ngoName").value,
            registrationNumber: document.getElementById("registrationNumber").value,
            contactPerson: document.getElementById("contactPerson").value,
            email: ngoEmail,
            phone: document.getElementById("ngoPhone").value,
            district: document.getElementById("ngoDistrict").value,
            address: document.getElementById("ngoAddress").value,
            serviceType: document.getElementById("serviceType").value,
            password: document.getElementById("ngoPassword").value,
            status: "Pending Verification"
        };

        ngos.push(newNGO);
        saveNGOs(ngos);

        alert("NGO registration successful! You can now login.");

        ngoRegisterForm.reset();

        window.location.href = "ngo-login.html";
    });
}


// ================= NGO LOGIN =================

const ngoLoginForm = document.getElementById("ngoLoginForm");

if (ngoLoginForm) {
    ngoLoginForm.addEventListener("submit", function(event) {
        event.preventDefault();

        const email = document.getElementById("loginEmail").value
            .trim().toLowerCase();

        const password = document.getElementById("loginPassword").value;

        const ngos = getNGOs();

        const foundNGO = ngos.find(function(ngo) {
            return ngo.email === email &&
                   ngo.password === password;
        });

        if (foundNGO) {
            alert("Login successful! Welcome " + foundNGO.name);

            window.location.href = "available.html";
        } else {
            alert("Invalid email or password. Please register first.");
        }
    });
}
// ================= DISPLAY REGISTERED NGOS =================

const registeredNGOList = document.getElementById("registeredNGOList");

if (registeredNGOList) {

    function displayRegisteredNGOs() {

        const ngos = JSON.parse(
            localStorage.getItem("foodshare_ngos") || "[]"
        );

        registeredNGOList.innerHTML = "";

        if (ngos.length === 0) {
            registeredNGOList.textContent =
                "No NGOs have registered yet.";
            return;
        }

        ngos.forEach(function(ngo) {

            const card = document.createElement("div");
            card.className = "registered-ngo-card";

            const name = document.createElement("h3");
            name.textContent = "🏢 " + (ngo.name || "NGO Name Not Provided");

            const registration = document.createElement("p");
            registration.textContent =
                "📋 Registration Number: " +
                (ngo.registrationNumber || "Not provided");

            const person = document.createElement("p");
            person.textContent =
                "👤 Contact Person: " +
                (ngo.contactPerson || "Not provided");

            const email = document.createElement("p");
            email.textContent =
                "📧 Email: " +
                (ngo.email || ngo.ngoEmail || "Not provided");

            const phone = document.createElement("p");
            phone.textContent =
                "📞 Phone: " +
                (ngo.phone || ngo.ngoPhone || "Not provided");

            const district = document.createElement("p");
            district.textContent =
                "📍 District: " +
                (ngo.district || "Not provided");

            const address = document.createElement("p");
            address.textContent =
                "🏠 Address: " +
                (ngo.address || ngo.ngoAddress || "Not provided");

            const service = document.createElement("p");
            service.textContent =
                "🤝 Service Type: " +
                (ngo.serviceType || "Not provided");

            const status = document.createElement("p");
            status.textContent =
                "📝 Status: " +
                (ngo.status || "Pending Verification");

            card.append(
                name,
                registration,
                person,
                email,
                phone,
                district,
                address,
                service,
                status
            );

            registeredNGOList.appendChild(card);
        });
    }

    displayRegisteredNGOs();
}
// CUSTOM FOODSHARE NOTIFICATION

function showNotification(title, message, type = "success") {

    const oldToast = document.querySelector(".toast-notification");

    if (oldToast) {
        oldToast.remove();
    }

    const toast = document.createElement("div");
    toast.className = "toast-notification " + type;

    let icon = "✅";

    if (type === "error") {
        icon = "❌";
    }

    if (type === "warning") {
        icon = "⚠️";
    }

    toast.innerHTML = `
        <div class="toast-icon">${icon}</div>
        <div>
            <h3>${title}</h3>
            <p>${message}</p>
        </div>
    `;

    document.body.appendChild(toast);

    setTimeout(() => {
        toast.classList.add("hide");

        setTimeout(() => {
            toast.remove();
        }, 400);

    }, 3500);
}
