let App; let db; let auth; let currentUser; let selectedPhotos = [];
document.addEventListener('DOMContentLoaded', function () {
    if (!window.cordova) {
        console.log("running in browser mode.")
        checkAuth();

    }
    console.log('Running cordova-' + cordova.platformId + '@' + cordova.version);
    checkAuth();

});
function checkAuth() {
    const storedUser = localStorage.getItem('user');
    if (storedUser) {
        try {
            const user = JSON.parse(storedUser);
            if (user.isUserLoggedIn) {
                currentUser = user
                // console.log('User logged in', user.name);
                initFirebase();
                setupIncidentForm();

                return;
            }
        } catch (error) {
            console.error('Error parsing user data:', error);
        }
    } else {
        alert('Please login to create an incident');
        window.location.href = '../pages/login.html';
    }
};


function setupIncidentForm() {
    const submitForm = document.getElementById('report-form');
    // console.log("Form element:", submitForm);

    if (submitForm) {
        // add eventlistener to FORM SUBMISSION
        submitForm.addEventListener("submit", handleIncidentSubmit);
        // Get camera buttons
        const takePhotoBtn = document.getElementById('take-photo');
        const uploadPhotoBtn = document.getElementById('upload-photo');

        // Add click events to camera button
        if (takePhotoBtn) {
            takePhotoBtn.addEventListener('click', function (e) {
                e.preventDefault();
                e.stopPropagation();
                console.log("Take Photo button clicked");
                openCamera();
            });
        } else {
            console.log("Take Photo button not found");
        }
        //add click event to upload button
        if (uploadPhotoBtn) {
            uploadPhotoBtn.addEventListener('click', function (e) {
                e.preventDefault();
                e.stopPropagation();
                console.log("Upload button clicked");
                openGallery();
            });
        } else {
            console.log("Upload button not found");
        }

        console.log("Form setup complete with camera buttons");
    } else {
        console.log("Could not find report form element");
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

        firebase.initializeApp(firebaseConfig);
        db = firebase.firestore();
        auth = firebase.auth();
        console.log('Firebase initialized');

    }
}





async function handleIncidentSubmit(e) {
    e.preventDefault();
    console.log('submitting incident report...');

    const title = document.getElementById('title').value.trim();
    const description = document.getElementById('description').value.trim();
    const category = document.getElementById('category').value;
    const location = document.getElementById('location').value.trim();
    const postAs = document.getElementById('post-as').value;

    // Validation
    if (!title || !description || !category || !location || !postAs) {
        alert("Please fill all required fields"); // Use alert instead of console.log
        return;
    }

    if (title.length > 100) {
        alert("Title must be 100 characters or less");
        return;
    }

    if (description.length > 1000) {
        alert("Description must be 1000 characters or less");
        return;
    }

    // Handle photos - FIX: Initialize photoData properly
    let photoData = null; // Initialize as null, not undefined

    if (selectedPhotos && selectedPhotos.length > 0) {
        const firstPhoto = selectedPhotos[0];

        if (firstPhoto.source === 'mobile') {
            // MOBILE: Store file paths
            photoData = {
                type: 'mobile_paths',
                paths: selectedPhotos.map(p => p.data),
                count: selectedPhotos.length
            };
        } else {
            // BROWSER: Store base64
            photoData = {
                type: 'browser_base64',
                images: selectedPhotos.map(p => p.data),
                count: selectedPhotos.length,
                //only include file size if available or calculate on fly
                sizes: selectedPhotos.map(p => p.size || ((p.data.length / 1024).toFixed(1) + 'KB'))
            };
        }
    }

    // Show loading
    const submitBtn = document.querySelector('#report-form button[type="submit"]');
    const originalText = submitBtn.textContent;
    submitBtn.innerHTML = 'Submitting...';
    submitBtn.disabled = true;

    try {
        // Get current user safely
        const userId = currentUser?.uid || 'anonymous';
        const userName = postAs === 'anonymous' ? 'anonymous' : (currentUser?.name || 'Anonymous');

        const incidentData = {
            title: title,
            description: description,
            category: category,
            location: location,
            userId: userId,
            userName: userName,
            visibility: postAs,
            createdAt: firebase.firestore.FieldValue.serverTimestamp(),
            updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
        };

        // Only add photos field if there are photos
        if (photoData) {
            incidentData.photos = photoData;
        }

        console.log('Saving incident:', incidentData);

        // Save to Firestore
        const docRef = await db.collection('incidents').add(incidentData);
        console.log('✅ Incident saved with ID:', docRef.id);

        // Clear form
        document.getElementById('report-form').reset();

        // Clear photos
        selectedPhotos = [];
        updatePhotoDisplay();

        // Show success message
        alert('Incident reported successfully!');

        // Redirect
        setTimeout(() => {
            window.location.href = "../pages/dashboard.html";
        }, 2000);

    } catch (error) {
        console.error('❌ Error saving incident:', error);

        // Show user-friendly error
        if (error.code === 'permission-denied') {
            alert('You do not have permission to save incidents. Please log in again.');
        } else if (error.code === 'unavailable') {
            alert('Network error. Please check your connection.');
        } else {
            alert('Failed to save incident: ' + error.message);
        }

        // Reset button
        submitBtn.innerHTML = originalText;
        submitBtn.disabled = false;
    }
}







// FUNCTION TO OPEN CAMERA 
function openCamera() {
    if (!navigator.camera) {
        alert("camera not available. Make sure camera plugin is install");
        console.error("Camera plugin not found");
    }
    console.log("Opening camera to take NEW photo");
    const cameraOptions = {
        quality: 80,
        destinationType: Camera.DestinationType.FILE_URI,
        sourceType: Camera.PictureSourceType.CAMERA,
        encodingType: Camera.EncodingType.JPEG,
        allowEdit: false,
        correctOrientation: true
    };

    // Open camera
    navigator.camera.getPicture(
        // Success - photo taken
        function (photoData) {
            console.log("New photo taken!")
            addPhoto(photoData, "camera");
        },
        function (error) {
            console.log("Camera cancelled or error:", error);
        },
        cameraOptions
    );
}

// FUNCTION TO OPEN GALLERY
function openGallery() {
    console.log("Opening gallery... Platform:", cordova.platformId);

    // Setup file input if not exists
    setupFileInput();

    // BROWSER: Use file input
    if (!window.cordova || cordova.platformId === 'browser') {
        console.log("🌐 Browser detected - using file input");
        document.getElementById('photo-upload').click();
        return;
    }

    console.log("📱 Mobile detected - using Cordova gallery");
    openMobileGallery();
}

// Setup input file for browser
function setupFileInput() {
    // Check if already exists
    if (document.getElementById('photo-upload')) return;

    const input = document.createElement('input');
    input.type = 'file';
    input.id = 'photo-upload';
    input.accept = 'image/*';
    input.style.display = 'none';

    input.addEventListener('change', function (e) {
        const file = e.target.files[0];
        if (!file) return;

        console.log(`📁 File: ${file.name}`);
        console.log(`📊 Size: ${(file.size / 1024).toFixed(2)}KB`);

        // Enforce size limit
        if (file.size > 500 * 1024) {
            alert(`Image too large (${(file.size / 1024).toFixed(0)}KB). Please use image under 500KB`);
            return;
        }

        // Convert to base64
        const reader = new FileReader();
        reader.onload = function (ev) {
            const base64 = ev.target.result;
            console.log(`✅ Base64 size: ${(base64.length / 1024).toFixed(2)}KB`);

            // Add to photos (browser mode)
            addPhoto(base64, 'browser');

            // Clear input so same file can be selected again
            document.getElementById('photo-upload').value = '';
        };
        reader.readAsDataURL(file);
    });

    document.body.appendChild(input);
}

function openMobileGallery() {
    if (typeof Camera === 'undefined') {
        alert("Camera plugin not available");
        return;
    }

    // ✅ FIXED: Use cordova.platformId
    let cameraSource;
    if (cordova.platformId === "android") {
        cameraSource = Camera.PictureSourceType.SAVEDPHOTOALBUM;
    } else {
        cameraSource = Camera.PictureSourceType.PHOTOLIBRARY;
    }

    const options = {
        quality: 80,
        destinationType: Camera.DestinationType.FILE_URI, // FILE_URI for mobile!
        sourceType: cameraSource,
        encodingType: Camera.EncodingType.JPEG,
        mediaType: Camera.MediaType.PICTURE,
        correctOrientation: true,
        targetWidth: 1024,  // Optional: resize to save memory
        targetHeight: 1024
    };

    navigator.camera.getPicture(
        function (photoData) {
            console.log("📱 Mobile photo selected:", photoData);
            console.log("Type:", photoData.startsWith('file://') ? 'FILE_URI' :
                photoData.startsWith('content://') ? 'CONTENT_URI' : 'OTHER');

            // On mobile, we store the FILE PATH
            addPhoto(photoData, 'mobile');
        },
        function (error) {
            console.log("Mobile gallery error:", error);
            if (error !== "Selection cancelled." && error !== "Camera cancelled.") {
                alert("Gallery error: " + error);
            }
        },
        options
    );
}

// Updated addPhoto function to handle mobile file URIs properly
function addPhoto(photoData, source) {
    console.log(`Adding photo - Source: ${source}, Data type: ${typeof photoData}`);

    // Detect if this is a mobile file URI
    const isFileUri = typeof photoData === 'string' &&
        (photoData.startsWith('file://') ||
            photoData.startsWith('content://') ||
            photoData.startsWith('/storage/'));

    const photo = {
        id: Date.now(),
        data: photoData,
        source: source,
        type: isFileUri ? 'file_path' : 'base64',
        name: `${source}_${Date.now()}.jpg`,
        displayData: null,  // Will hold converted data for display
        isConverting: false
    };

    selectedPhotos.push(photo);

    // If it's a file URI on mobile, convert it for display
    if (isFileUri && window.resolveLocalFileSystemURL) {
        convertMobilePhotoForDisplay(photo);
    } else {
        updatePhotoDisplay();
    }
}

// Convert mobile file URI to displayable format
function convertMobilePhotoForDisplay(photo) {
    photo.isConverting = true;
    updatePhotoDisplay(); // Show loading state

    window.resolveLocalFileSystemURL(photo.data, function (fileEntry) {
        fileEntry.file(function (file) {
            const reader = new FileReader();
            reader.onloadend = function () {
                photo.displayData = this.result;
                photo.isConverting = false;
                updatePhotoDisplay(); // Update with actual image
            };
            reader.onerror = function () {
                console.error("Error reading file");
                photo.isConverting = false;
                photo.displayData = null;
                updatePhotoDisplay();
            };
            reader.readAsDataURL(file);
        }, function (error) {
            console.error("Error getting file:", error);
            photo.isConverting = false;
            updatePhotoDisplay();
        });
    }, function (error) {
        console.error("Error resolving file system URL:", error);
        photo.isConverting = false;
        updatePhotoDisplay();
    });
}

// Updated display function
function updatePhotoDisplay() {
    const preview = document.getElementById('photo-preview');

    if (selectedPhotos.length === 0) {
        preview.innerHTML = '<p style="text-align: center; color: #666;">No photos selected</p>';
        return;
    }

    let html = '<div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; width:100%; height:100%;">';

    selectedPhotos.forEach((photo, index) => {
        // Determine what to display
        let displaySrc;
        let loadingClass = '';

        if (photo.displayData) {
            // Already converted
            displaySrc = photo.displayData;
        } else if (photo.isConverting) {
            // Currently converting - show loading
            displaySrc = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 100 100"><rect width="100" height="100" fill="%23f0f0f0"/><text x="50" y="50" font-family="Arial" font-size="12" fill="%23999" text-anchor="middle">Loading...</text></svg>';
            loadingClass = 'loading';
        } else if (photo.type === 'base64') {
            // Browser base64 - use directly
            displaySrc = photo.data;
        } else {
            // File URI not yet converted - show placeholder and trigger conversion
            displaySrc = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 100 100"><rect width="100" height="100" fill="%23f0f0f0"/><text x="50" y="50" font-family="Arial" font-size="12" fill="%23999" text-anchor="middle">Processing...</text></svg>';

            // Trigger conversion if not already started
            if (!photo.isConverting && window.resolveLocalFileSystemURL) {
                photo.isConverting = true;
                convertMobilePhotoForDisplay(photo);
            }
        }

        html += `
            <div style="position: relative; width:100%; min-width:0; min-height:0;" data-photo-id="${photo.id}">
                <img src="${displaySrc}" 
                     class="incident-photo ${loadingClass}"
                     style="width: 100%; height: 100px; object-fit: cover; border-radius: 5px; border: 2px solid #ddd;"
                     onerror="this.src='data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%22100%22 height=%22100%22 viewBox=%220 0 100 100%22><rect width=%22100%22 height=%22100%22 fill=%22%23ffebee%22/><text x=%2250%22 y=%2250%22 font-family=%22Arial%22 font-size=%2212%22 fill=%22%23c62828%22 text-anchor=%22middle%22>Error</text></svg>'">
                <button onclick="removePhoto(${index})" 
                        style="position: absolute; top: 5px; right: 5px; background: red; color: white; border: none; border-radius: 50%; width: 25px; height: 25px; cursor: pointer;">×</button>
                <p style="font-size: 12px; text-align: center; margin: 5px 0;">${photo.name}</p>
            </div>
        `;
    });

    html += '</div>';
    preview.innerHTML = html;
}

// FUNCTION TO REMOVE PHOTO
function removePhoto(index) {
    if (confirm("Remove this photo?")) {
        selectedPhotos.splice(index, 1);
        updatePhotoDisplay();
    }
}

function getCurrentLocation() {
    const locationInput = document.getElementById('location');
    const btn = document.getElementById('use-my-location');

    if (!navigator.geolocation) {
        alert("Geolocation not supported");
        return;
    }

    btn.disabled = true;
    btn.textContent = 'Getting location...';

    navigator.geolocation.getCurrentPosition(
        async (position) => {
            const { latitude, longitude } = position.coords;

            try {
                // Get city/area name
                const response = await fetch(
                    `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&zoom=10`
                );
                const data = await response.json();

                // Extract just city/town/village name
                const city = data.address.city ||
                    data.address.town ||
                    data.address.village ||
                    data.address.county ||
                    `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`;

                // Set the input value to simple location name
                locationInput.value = city + ', ' + (data.address.country || 'Nigeria');

            } catch (error) {
                // Fallback to coordinates
                locationInput.value = `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`;
            }

            btn.disabled = false;
            btn.textContent = '📍 Use My Location';
        },
        (error) => {
            alert('Could not get location: ' + error.message);
            btn.disabled = false;
            btn.textContent = '📍 Use My Location';
        }
    );
}