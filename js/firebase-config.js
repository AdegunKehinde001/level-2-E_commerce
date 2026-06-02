// Firebase Configuration
// Replace these values with your Firebase project credentials
const firebaseConfig = {
  apiKey: "AIzaSyBRIQduCdTCgvyFwzfFj7S_GPPiYRVCbCw",
  authDomain: "mkay2-871e8.firebaseapp.com",
  projectId: "mkay2-871e8",
  storageBucket: "mkay2-871e8.firebasestorage.app",
  messagingSenderId: "97041529008",
  appId: "1:97041529008:web:e0eb2626f810a95b442375",
};

// Wait for Firebase to be defined before initializing
let firebaseInitialized = false;

function initializeFirebase() {
  if (typeof firebase !== "undefined" && !firebase.apps.length) {
    try {
      firebase.initializeApp(firebaseConfig);
      firebaseInitialized = true;
      console.log("Firebase initialized successfully");
    } catch (e) {
      console.warn("Firebase initialization error:", e);
    }
  } else if (firebase && firebase.apps.length) {
    firebaseInitialized = true;
    console.log("Firebase already initialized");
  } else {
    // Retry if Firebase SDK not yet loaded
    setTimeout(initializeFirebase, 50);
  }
}

// Initialize immediately (don't wait for DOMContentLoaded)
initializeFirebase();
