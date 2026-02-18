let App; let db; let auth; let currentUser;
document.addEventListener("deviceready", onDeviceReady, false);
function onDeviceReady() {
    console.log('Running cordova-' + cordova.platformId + '@' + cordova.version);
    updateUser();
    initFirebase();


}
if (!window.cordova) {
    console.log('Running in browser mode');
}

function updateUser() {
    const user = checkAuth();
    if (user) {
        currentUser = user;
        const navRight = document.querySelector(".nav-right");
        if (navRight) {
            navRight.innerHTML = ""
            navRight.innerHTML = ` <div class="user-welcome">
                    <span class="welcome-text">Welcome,</span>
                    <span class="user-name"> <a href="#" class="user-name-link" onclick="userDashBoard()">${user.name || 'User'}</a></span>
                    <span class="user-avatar">👤</span>
                </div>`;
        }

    }

}
function checkAuth() {
    const storedUser = localStorage.getItem("user");
    if (storedUser) {
        const user = JSON.parse(storedUser);
        if (user.isUserLoggedIn) {
            return user;
        }
    }
    console.log("could not get user")
}

function userDashBoard() {
    window.location.href = "../pages/dashboard.html";
    return false;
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

        firebase.initializeApp(firebaseConfig);
        db = firebase.firestore();
        auth = firebase.auth();
        console.log('Firebase initialized');
        displayUserIncidentreports();
    } else {
        console.log("Firebase SDK could not be found");
    }

}

async function displayUserIncidentreports() {
    const reportSection = document.querySelector(".reports-section");
    reportSection.innerHTML = `<div class="loading-spinner"></div>
        <p style="font-size:18px;">Loading reports...</p>`;

    const incidents = await getUserIncidentreports();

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
    // console.log("is owner", isOwner);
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



async function getUserIncidentreports() {
    if (!db) {
        console.error("Firestore not initialized!");
        return [];
    } else {

        try {
            const reports = await db.collection('incidents').get();
            if (reports.empty) {
                console.log(" no incidents report");
                return [];
            } else {
                const incidents = [];
                reports.forEach(doc => {
                    incidents.push({
                        id: doc.id,
                        ...doc.data()
                    });
                });
                return incidents;
            }
        } catch (error) {

        }
    }
}

function viewIncident(incidentId) {
    const returnUrl = encodeURIComponent("../index.html");
    // console.log("View incident:", incidentId);
    setTimeout(() => {
        window.location.href = `../pages/view-incident.html?id=${incidentId}&returnUrl=${returnUrl}`;
    }, 1000)
}

function editIncident(incidentId) {
    alert("edit functionality to be implement.")
    // window.location.href = `edit-incident.html?id=${incidentId}`;
}

async function deleteIncident(incidentId) {
    if (confirm('Are you sure you want to delete this incident?')) {
        try {
            await db.collection("incidents").doc(incidentId).delete();
            alert('Incident deleted successfully!');
            // Remove card from DOM
            document.querySelector(`.incidents-card[data-id="${incidentId}"]`).remove();
        } catch (error) {
            console.error("Error deleting incident:", error);
            alert('Failed to delete incident');
        }
    }
}

const createReportBTN = document.querySelectorAll("#create-report");
if (createReportBTN) {
    createReportBTN.forEach((element) => {
        element.addEventListener("click", () => {
            if (currentUser) {
                window.location.href = '../pages/create-incident.html'
                return false
            }
            else {
                alert("please login to create a report");
                window.location.href = '../pages/login.html'
            }
        })
    })
}

