
if (window.cordova) {
    document.addEventListener('deviceready', onDeviceReady, false);
} else {
    document.addEventListener('DOMContentLoaded', onDeviceReady);
}

const firebaseConfig = {
    apiKey: "AIzaSyDfkSBH5FXPTa8oHXepTwZrDQym4EA2DYM",
    authDomain: "incident-report-app-d19b2.firebaseapp.com",
    projectId: "incident-report-app-d19b2",
    storageBucket: "incident-report-app-d19b2.firebasestorage.app",
    messagingSenderId: "1034889623463",
    appId: "1:1034889623463:web:1acc7116235ffdb1dfe882",
    // measurementId: "G-HEJ8LNBMWN"
};

let App; let db; let auth;

function onDeviceReady() {
    if (window.cordova) {
        console.log('Running cordova-' + cordova.platformId + '@' + cordova.version);
    } else {
        console.log('Running in browser mode');
    }
    if (typeof firebase !== "undefined") {
        try {
            App = firebase.initializeApp(firebaseConfig);
            db = firebase.firestore();
            auth = firebase.auth();
            console.log('Firebase initialized successfully');
        } catch (error) {
            console.error("Error initializing Firebase: ", error);
        }
    } else {
        console.log("firebase is not loaded");
    }
    getSignupForm();

}

const getSignupForm = () => {
    const signupFormID = document.getElementById("signup-form");
    if (signupFormID) {
        signupFormID.addEventListener("submit", handleSignupForm);
    } else {
        console.error("Could not get signup form");
        return;
    }
}


async function handleSignupForm(e) {
    e.preventDefault();
    console.log("register user function called")
    const fullname = document.getElementById("fullname").value.trim();
    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value.trim();
    const confirm_password = document.getElementById("confirm-password").value.trim();

    if (fullname !== '' && email !== '' && password.length >= 6 && confirm_password.length >= 6) {
        //check password match
        if (password !== confirm_password) {
            alert("password do not match")
            return
        }

        const submitBtn = document.querySelector('#signup-form button[type="submit"]');
        const originalText = submitBtn.textContent;
        submitBtn.textContent = "creating account...";
        submitBtn.disabled = true;
        try {

            const userCredential = await auth.createUserWithEmailAndPassword(email, password)
            const user = userCredential.user;
            await user.updateProfile({
                displayName: fullname
            });
            await db.collection("users").doc(user.uid).set({
                uid: user.uid,
                fullname: fullname,
                email: email,
                updatedAt: firebase.firestore.FieldValue.serverTimestamp()
            });


            alert("account created successful");
            window.location.href = 'login.html';

        } catch (error) {
            submitBtn.textContent = originalText;
            submitBtn.disabled = true;
            console.error("Error during signup: ", error);
            // alert("Error during signup: " + error.message);
        }

    } else {
        //throw error
        alert("please fill all the required field and password must be at least 6 character long")
    }
}
