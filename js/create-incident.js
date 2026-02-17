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
    // const latitude = document.getElementById('latitude').value;
    // const longitude = document.getElementById('longitude').value;
    const postAs = document.getElementById('post-as').value;

    // Validation
    if (!title || !description || !category || !location || !postAs) {
        console.log("Please fill all required fields")
        return;
    }

    if (title.length > 100) {
        console.log("'Title must be 100 characters or less', 'error'")
        return;
    }

    if (description.length > 1000) {
        console.log("Description must be 1000 characters or less")
        return;
    }


    let photoData;
    if (selectedPhotos.length > 0) {
        const firstPhoto = selectedPhotos[0];

        if (firstPhoto.source === 'mobile') {
            // MOBILE: Store file paths (TINY - FREE!)
            photoData = {
                type: 'mobile_paths',
                paths: selectedPhotos.map(p => p.data),
                count: selectedPhotos.length
            };
        } else {
            // BROWSER: Store base64 (under 500KB each)
            photoData = {
                type: 'browser_base64',
                images: selectedPhotos.map(p => p.data),
                count: selectedPhotos.length,
                sizes: selectedPhotos.map(p => p.size)
            };
        }
    }

    // Get photos (if any)
    // const photos = getSelectedPhotos();

    // Show loading
    const submitBtn = document.querySelector('#report-form button[type="submit"]');
    const originalText = submitBtn.textContent;
    submitBtn.innerHTML = 'Submitting...';
    submitBtn.disabled = true;


    try {
        const incidentData = {
            title: title,
            description: description,
            category: category,
            photos: photoData,
            location: location,
            userId: currentUser.uid || 'anonymous',
            userName: postAs === 'anonymous' ? 'anonymous' : currentUser.name,
            visibility: postAs,
            createdAt: firebase.firestore.FieldValue.serverTimestamp(),
            updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
        };

        // console.log('Incident data:', incidentData);

        // Save to Firestore
        const docRef = await db.collection('incidents').add(incidentData);
        console.log('incident saved', docRef.id);
        // document.getElementById('incident-form').reset();
        // clearPhotoPreview();
        submitBtn.innerHTML = originalText;
        submitBtn.disabled = false;

        setTimeout(() => {
            window.location.href = "../pages/dashboard.html";
        }, 2000);

    } catch (error) {
        console.error('error saving incident:', error);
        showMessage('failed to save incident: ' + error.message, 'error');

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
        console.log("Browser detected  using file input");
        document.getElementById('photo-upload').click();
        return;
    }
    console.log("Mobile detected - using Cordova camera");
    openMobileGallery();
}


//setup inputfile for browser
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

        // Show file info
        console.log(`File: ${file.name}`);
        console.log(`Size: ${(file.size / 1024).toFixed(2)}KB`);

        // Enforce size limit
        if (file.size > 500 * 1024) {
            alert(` Image too large (${(file.size / 1024).toFixed(0)}KB). Please use image under 500KB`);
            return;
        }

        // Convert to base64
        const reader = new FileReader();
        reader.onload = function (ev) {
            const base64 = ev.target.result;
            console.log(`Base64 size: ${(base64.length / 1024).toFixed(2)}KB`);

            // Add to photos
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
    let cameraSource;
    if (Camera.platformId === "android") {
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
        correctOrientation: true
    };

    navigator.camera.getPicture(
        function (photoData) {
            console.log("Mobile photo selected:", photoData);

            // On mobile, we store the FILE PATH (tiny!)
            addPhoto(photoData, 'mobile');
        },
        function (error) {
            console.log("Mobile gallery error:", error);
        },
        options
    );
}

// FUNCTION TO ADD PHOTO (USED BY BOTH)
let photo;
function addPhoto(photoData, source) {

    if (source === 'mobile') {
        // Mobile: Store file path (tiny - under 100 bytes!)
        photo = {
            id: Date.now(),
            data: photoData,
            source: 'mobile',
            type: 'file_path',
            name: `photo_${Date.now()}.jpg`,
            size: '~0.1KB'
        };
        console.log("Mobile: Storing file path");
    } else {
        // Browser: Store base64 (should be under 500KB)
        photo = {
            id: Date.now(),
            data: photoData,
            source: 'browser',
            type: 'base64',
            name: `photo_${Date.now()}.jpg`,
            size: (photoData.length / 1024).toFixed(1) + 'KB'
        };
        console.log(`Browser: Storing base64 (${photo.size})`);
    }

    selectedPhotos.push(photo);
    updatePhotoDisplay();
}

// FUNCTION TO SHOW PHOTOS
function updatePhotoDisplay() {
    const preview = document.getElementById('photo-preview');

    if (selectedPhotos.length === 0) {
        preview.innerHTML = '<p style="text-align: center; color: #666;">No photos selected</p>';
        return;
    }

    let html = '<div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px;">';

    selectedPhotos.forEach((photo, index) => {
        html += `
            <div style="position: relative;">
                <img src="${photo.data}" 
                     style="width: 100%; height: 100px; object-fit: cover; border-radius: 5px; border: 2px solid #ddd;">
                <button onclick="removePhoto(${index})" 
                        style="position: absolute; top: 5px; right: 5px; background: red; color: white; border: none; border-radius: 50%; width: 25px; height: 25px;">×</button>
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