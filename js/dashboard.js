
document.addEventListener("deviceready", onDeviceReady, false);
let App; let db; let auth; let currentUser;

function onDeviceReady() {
    checkAuth();
    console.log('Running cordova-' + cordova.platformId + '@' + cordova.version);
}
if (!window.cordova) {
    checkAuth();
    console.log('Running in browser mode');
}


// Update user dashboard info
const navInfo = document.querySelector(".user-info");
const profileCardInfo = document.querySelector(".user-profile-card");
function updateUser() {
    if (currentUser && navInfo && profileCardInfo) {
        navInfo.innerHTML = `<span class="user-name">${currentUser.name}</span>
                                <span class="user-icon">👤</span>`;
        profileCardInfo.innerHTML = `<div class="user-avatar">SA</div>
             <h3 class="user-display-name">${currentUser.name}</h3>
                              <p class="user-email">${currentUser.email}</p>`;
        initFirebase();

    } else {
        console.error("Could not update user info - missing elements or user data", error);
    }

}

function checkAuth() {
    const storedUser = localStorage.getItem('user');
    if (storedUser) {
        try {
            const user = JSON.parse(storedUser);
            // console.log("user", user);
            if (user.isUserLoggedIn) {
                currentUser = user;
                updateUser();
                return;
            }
        } catch (error) {
            console.error('Error parsing user data:', error);
        }
    } else {
        alert('Please login to view dashboard');
        window.location.href = '../pages/login.html';
    }
}






function initFirebase() {
    if (typeof firebase !== 'undefined') {
        const firebaseConfig = {
            apiKey: "AIzaSyDfkSBH5FXPTa8oHXepTwZrDQym4EA2DYM",
            authDomain: "incident-report-app-d19b2.firebasestorage.app",
            projectId: "incident-report-app-d19b2",
            storageBucket: "incident-report-app-d19b2.firebasestorage.app",
            messagingSenderId: "1034889623463",
            appId: "1:1034889623463:web:1acc7116235ffdb1dfe882"
        };

        // Initialize Firebase only once
        if (!firebase.apps.length) {
            firebase.initializeApp(firebaseConfig);
        }

        db = firebase.firestore();
        auth = firebase.auth();
        console.log('Firebase initialized');

        // Now display the reports
        displayUserIncidentreports();
    } else {
        console.log("Firebase SDK could not be found");
    }
}

async function displayUserIncidentreports() {
    const reportSection = document.querySelector(".reports-section");
    reportSection.innerHTML = `<div class="loading-spinner"></div>
        <p>Loading your reports please wait...</p>`;

    const incidents = await getUserIncidentReport();

    if (incidents.length === 0) {
        reportSection.innerHTML = `
            <div class="empty-state">
                <h3>No incidents reported yet</h3>
                <p>Be the first to report an incident in your area</p>
                <button class="action-btn" onclick="goToReport()">Report First Incident</button>
            </div>`;
        return;
    }

    reportSection.innerHTML = '';

    const gridContainer = document.createElement('div');
    gridContainer.className = 'reports-grid';

    incidents.forEach(incident => {
        // Pass the ENTIRE incident with ALL photos
        const reportCard = createReportsGridCard(incident);
        gridContainer.appendChild(reportCard);
    });

    reportSection.appendChild(gridContainer);
};



async function getUserIncidentReport() {
    if (!currentUser || !currentUser.isUserLoggedIn) {
        window.location.href = "../index.html";
        return [];
    }
    console.log("Fetching incidents for userId:", currentUser.uid);

    if (!db) {
        console.error("Firestore not initialized and incident could be fetch.");
        return [];
    }


    try {
        const userReport = await db.collection("incidents")
            .where("userId", '==', currentUser.uid)
            .get();

        // console.log("Query successful, found", userReport.size, documents);
        console.log("incidents", userReport)
        if (userReport.empty) {
            console.log("User has no incidents report", userReport);
            return [];
        }

        const incidents = [];
        userReport.forEach(doc => {
            incidents.push({
                id: doc.id,
                ...doc.data()
            });
        });

        // Sort by date (newest first) on client side
        incidents.sort((a, b) => {
            const getDate = (item) => {
                if (!item.createdAt) return new Date(0);
                if (item.createdAt.toDate) {
                    return item.createdAt.toDate();
                }
                if (item.createdAt.seconds) {
                    return new Date(item.createdAt.seconds * 1000);
                }
                return new Date(item.createdAt);
            };

            const dateA = getDate(a);
            const dateB = getDate(b);
            return dateB.getTime() - dateA.getTime();
        });

        return incidents;
    } catch (error) {
        console.log("Error while getting user incidents:", error);
        return [];
    }
}



function createReportsGridCard(incident) {
    const card = document.createElement("div");
    card.className = "incidents-card";
    card.dataset.id = incident.id;

    // Format date
    let date = 'Date not available';
    if (incident.createdAt) {
        try {
            if (incident.createdAt.toDate) {
                date = new Date(incident.createdAt.toDate()).toLocaleDateString();
            } else if (incident.createdAt.seconds) {
                date = new Date(incident.createdAt.seconds * 1000).toLocaleDateString();
            }
        } catch (e) {
            console.error("Error parsing date:", e);
        }
    }

    // CHECK IF CURRENT USER OWNS THIS INCIDENT
    const isOwner = currentUser && incident.userId === currentUser.uid;
    console.log("owner", isOwner)

    // Generate photos HTML (same as before)
    let photosHTML = '';
    if (incident.photos) {
        if (incident.photos.type === 'mobile_paths' && incident.photos.paths) {
            photosHTML = incident.photos.paths.map(path =>
                `<img src="${path}" class="incident-photo" onclick="viewPhoto('${path}')">`
            ).join('');
        }
        else if (incident.photos.type === 'browser_base64' && incident.photos.images) {
            photosHTML = incident.photos.images.map(base64 =>
                `<img src="${base64}" class="incident-photo" onclick="viewPhoto()">`
            ).join('');
        }
        else if (Array.isArray(incident.photos)) {
            photosHTML = incident.photos.map(photo =>
                `<img src="${photo}" class="incident-photo">`
            ).join('');
        }
    }

    if (!photosHTML) {
        photosHTML = '<div class="no-photos"> No photos</div>';
    }

    // CONDITIONAL BUTTONS - Only show Edit/Delete if user owns this incident
    let actionButtons = '';

    if (isOwner) {
        // User owns this incident - show all buttons
        actionButtons = `
            <button class="btn-view" onclick="viewIncident('${incident.id}')">
                👁️ View
            </button>
            <button class="btn-edit" onclick="editIncident('${incident.id}')">
                ✏️ Edit
            </button>
            <button class="btn-delete" onclick="deleteIncident('${incident.id}')">
                🗑️ Delete
            </button>
        `;
    } else {
        // General view - ONLY show View button
        actionButtons = `
            <button class="btn-view" onclick="viewIncident('${incident.id}')" style="flex: 1;">
                👁️ View Details
            </button>
        `;
    }

    card.innerHTML = `
        <div class="card-header">
            <h3>${incident.title || 'No Title'}</h3>
            <span class="category ${incident.category?.toLowerCase().replace(/\s+/g, '-')}">${incident.category || 'Uncategorized'}</span>
        </div> 
        
        <div class="card-body">
            <div class="photo-gallery">
                ${photosHTML}
            </div>
            
            <p class="description">${incident.description || 'No description'}</p>
            
            <div class="meta-info">
                <div class="meta-item">
                    <span class="meta-icon">📍</span>
                    <span>${incident.location || 'Location not specified'}</span>
                </div>
                <div class="meta-item">
                    <span class="meta-icon">📆</span>
                    <span>${date}</span>
                </div>
                <div class="meta-item">
                    <span class="meta-icon">👤</span>
                    <span>${incident.userName || 'Anonymous'}</span>
                </div>
            </div>
        </div>
        
        <div class="card-footer">
            ${actionButtons}
        </div>
    `;

    return card;
}






// Menu toggle functionality
const menuToggle = document.getElementById('menu-toggle');
const sidebar = document.getElementById('sidebar');

if (menuToggle && sidebar) {
    menuToggle.addEventListener('click', function () {
        sidebar.classList.toggle('active');
    });
}

// Logout button
const logoutBtn = document.querySelector("#logout-btn");
if (logoutBtn) {
    logoutBtn.addEventListener("click", (e) => {
        e.preventDefault();
        if (confirm('Are you sure you want to logout?')) {
            localStorage.removeItem("user");
            alert('Logging out...');
            window.location.href = '../index.html';
        }
    });

}

async function deleteIncident(incidentId) {
    if (confirm('Are you sure you want to delete this incident?')) {
        try {
            await db.collection("incidents").doc(incidentId).delete();
            alert('Incident deleted successfully!');
            document.querySelector(`.incidents-card[data-id="${incidentId}"]`).remove();
            refreshPostCount();
        } catch (error) {
            console.error("Error deleting incident:", error);
            alert('Failed to delete incident');
        }
    }
}
function editIncident(incidentId) {
    console.log("Editing incident:", incidentId);
    // Redirect to edit page or show edit modal
    window.location.href = `edit-incident.html?id=${incidentId}`;
}

function viewIncident(incidentId) {
    const returnUrl = encodeURIComponent("../pages/dashboard.html");
    // console.log("Viewing incident:", incidentId);
    window.location.href = `../pages/view-incident.html?id=${incidentId}&returnUrl=${returnUrl}`;
}

// New report button
const newReportBtn = document.getElementById("new-report-btn");
if (newReportBtn) {
    newReportBtn.addEventListener("click", (e) => {
        e.preventDefault();
        window.location.href = "../pages/create-incident.html";
    });
}

// Add missing global functions
function goToReport() {
    window.location.href = "../pages/create-incident.html";
}


function editIncident(incidentId) {
    console.log("Edit incident:", incidentId);

    alert(`Edit incident ${incidentId} - to be implemented`);
}


function viewMap() {
    alert('Map view will open');
}

function viewCommunity() {
    alert('Community page will open');
}

function viewHelp() {
    alert('Help guide will open');
}
function refreshPostCount() {
    const count = document.querySelectorAll('.incidents-card').length;
    console.log(`Current posts: ${count}`);
    return count;
}