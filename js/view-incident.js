let db; let currentUser; let auth;
document.addEventListener("deviceready", onDeviceReady, false);
function onDeviceReady() {
    console.log('Running cordova-' + cordova.platformId + '@' + cordova.version);
    // updateUser();
    initFirebase();

}
if (!window.cordova) {
    console.log('Running in browser mode');
}

// function updateUser() {
//     const user = checkAuth();
//     if (user) {
//         currentUser = user;
//     }

// }
// function checkAuth() {
//     const storedUser = localStorage.getItem("user");
//     if (storedUser) {
//         const user = JSON.parse(storedUser);
//         if (user.isUserLoggedIn) {
//             return user;
//         }

//     }
//     window.location.href = "../pages/login.html"
//     console.log("could not get user")
// }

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
        getReport();
    } else {
        console.log("Firebase SDK could not be found");
    }

}

// Get incident ID from URL
const urlParams = new URLSearchParams(window.location.search);
const incidentId = urlParams.get('id');

async function getReport() {

    if (incidentId) {

        if (!db) {
            console.log("firebase not initialize");
        }
        try {
            const response = await db.collection("incidents").doc(incidentId).get();
            if (response.exists) {
                const incident = response.data();
                let image = ''
                let incident_date = ''
                console.log(incident)
                if (incident.createdAt) {
                    try {
                        if (incident.createdAt.toDate) {
                            incident_date = new Date(incident.createdAt.toDate()).toLocaleDateString();
                        } else {
                            console.log("error in passing date")
                        }
                    } catch (error) {
                        console.log("error in passing date")
                    }
                } else {
                    console.log("no date to parse")
                }

                if (incident.photos) {
                    if (incident.photos.type === 'mobile_paths' && incident.photos.paths) {
                        image = incident.photos.paths.map(path =>
                            `<img src="${path}" class="incident-photo" onclick="viewPhoto('${path}')">`
                        ).join('');
                    }
                    else if (incident.photos.type === 'browser_base64' && incident.photos.images) {
                        image = incident.photos.images.map(base64 =>
                            `<img src="${base64}" class="incident-photo" onclick="viewPhoto()">`
                        ).join('');
                    }
                    else if (Array.isArray(incident.photos)) {
                        image = incident.photos.map(photo =>
                            `<img src="${photo}" class="incident-photo">`
                        ).join('');
                    }
                }
                if (!image) {
                    image = '<div class="no photos"> No photos</div>';
                }
                document.getElementById('incident-photo').innerHTML = image;
                // console.log("image", image)
                // console.log("incident", incident);
                const incident_author = incident.visibility === "user" ? incident.userName : "anonymous";
                document.getElementById('incidentTitle').textContent = incident.title;
                document.getElementById('incidentDescription').textContent = incident.description;
                document.getElementById('incidentLocation').textContent = incident.location;
                document.getElementById('incidentCategory').textContent = incident.category;
                document.getElementById('incidentDate').textContent = incident_date;
                document.getElementById('incidentAuthor').textContent = incident_author;
                document.getElementById('incidentDetails').textContent = incident.details;
                document.getElementById('incidentId').textContent = incident.id;
            } else {
                console.log("no such document")
            }

        } catch (error) {
            console.log("error in getting post");
        }
    } else {
        console.log.log("incident id needed to get incident")
    }

}
// Update status badge
// const statusBadge = document.getElementById('incidentStatus');
// statusBadge.textContent = sampleIncident.status;
// statusBadge.className = `status-badge status-${sampleIncident.status.toLowerCase().replace(' ', '-')}`;

// Navigation functions
function goBack() {
    const urlParams = new URLSearchParams(window.location.search);
    const returnUrl = urlParams.get("returnUrl");
    if (returnUrl) {
        window.location.href = returnUrl;
    } else {
        const user = localStorage("user");
        window.location.href = user ? "../pages/dashboard.html" : "../index.html"
    }
}

function editIncident() {
    alert(`Editing incident: ${incidentId}`);
    // Redirect to edit page:
    // window.location.href = `edit-incident.html?id=${incidentId}`;
}

function deleteIncident() {
    if (confirm('Are you sure you want to delete this incident report? This action cannot be undone.')) {
        alert(`Deleting incident: ${incidentId}`);
        // Add Firebase delete logic here
        // After delete, redirect:
        // window.location.href = '../pages/dashboard.html';
    }
}

// If no ID in URL, show message
if (!incidentId) {
    document.querySelector('.incident-container').innerHTML = `
                <div style="text-align: center; padding: 40px;">
                    <h2 style="color: #dc3545; margin-bottom: 20px;"> No Incident Selected</h2>
                    <p style="margin-bottom: 30px;">Please select an incident from the dashboard to view details.</p>
                    <button class="btn btn-back" onclick="goBack()" style="margin: 0 auto;">← Return to Dashboard</button>
                </div>
            `;
}

