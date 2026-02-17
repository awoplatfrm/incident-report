if (window.cordova) {
    document.addEventListener('deviceready', onDeviceReady, false);
} else {
    document.addEventListener('DOMContentLoaded', onDeviceReady);
}

// Firebase configuration - use global script instead of imports
const firebaseConfig = {
    apiKey: "AIzaSyDfkSBH5FXPTa8oHXepTwZrDQym4EA2DYM",
    authDomain: "incident-report-app-d19b2.firebaseapp.com",
    projectId: "incident-report-app-d19b2",
    storageBucket: "incident-report-app-d19b2.firebasestorage.app",
    messagingSenderId: "1034889623463",
    appId: "1:1034889623463:web:1acc7116235ffdb1dfe882",
    // measurementId: "G-HEJ8LNBMWN"
};

let app, auth;

function onDeviceReady() {
    if (window.cordova) {
        console.log('Running cordova-' + cordova.platformId + '@' + cordova.version);
    } else {
        console.log('Running in browser mode');
    }

    // Initialize Firebase after Cordova is ready
    if (typeof firebase !== 'undefined') {
        try {
            app = firebase.initializeApp(firebaseConfig);
            auth = firebase.auth();
            console.log('Firebase initialized successfully');
        } catch (error) {
            console.error("Error initializing Firebase: ", error);
        }
    } else {
        console.error('Firebase not loaded!');
    };
    getLoginForm();

    // document.getElementById('deviceready').classList.add('ready');
}

function getLoginForm() {
    const loginFormID = document.getElementById("login-form");
    if (loginFormID) {
        loginFormID.addEventListener("submit", handleLoginForm);
    } else {
        console.error("Could not get login form");
        return;
    }
}

// function initUI() {
//     // Setup button click events
//     const homeBtn = document.getElementById('home-btn');
//     if (homeBtn) {
//         homeBtn.addEventListener('click', () => {
//             window.location.href = "index.html"; // Use relative path
//         });
//     }

//     // Setup login form if exists
//     const loginForm = document.getElementById('login-form');
//     if (loginForm) {
//         loginForm.addEventListener('submit', handleLogin);
//     }
// }

async function handleLoginForm(e) {
    e.preventDefault();
    console.log("login btn clicked");

    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value.trim();
    if (email !== "" && password !== "") {
        const submitBtn = document.querySelector('#login-form button[type="submit"]');
        const originalText = submitBtn.textContent;
        submitBtn.textContent = "Logging in...";
        submitBtn.disabled = true;
        try {
            const response = await auth.signInWithEmailAndPassword(email, password);
            const user_details = response.user;
            localStorage.setItem("user", JSON.stringify({
                name: user_details.displayName,
                isUserLoggedIn: true,
                uid: user_details.uid,
                email: user_details.email

            }));
            console.log("user login successfull", user_details);
            setTimeout(() => {
                console.log("redirecting to home page . . .")
                window.location.href = "../index.html"
            }, 2000)
        } catch (error) {

            alert(error.message);
            submitBtn.textContent = originalText;
            submitBtn.disabled = false;
        }

    } else {
        alert("all field must be fill")
    }

}
document.getElementById("create-account-btn").addEventListener("click", () => {
    window.location.href = "../pages/signup.html"
    return false
})
