// Import the functions you need from the SDKs you need
// Import from CDN (browser module)
import { initializeApp } from "https://www.gstatic.com/firebasejs/9.6.1/firebase-app.js";
import { getAnalytics, logEvent } from "https://www.gstatic.com/firebasejs/9.6.1/firebase-analytics.js";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyBDJ1cne7eCsdGxA6HJcrDrZD3pCL5ut7w",
  authDomain: "password-analyzer-89671.firebaseapp.com",
  projectId: "password-analyzer-89671",
  storageBucket: "password-analyzer-89671.firebasestorage.app",
  messagingSenderId: "353987644120",
  appId: "1:353987644120:web:d45611d5b99de598e5a5ad"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);

export function logPasswordAttempt(strength, criteria) {
  logEvent(analytics, 'password_check', {
    strength_level: strength,
    has_length: criteria.length,
    has_uppercase: criteria.uppercase,
    has_lowercase: criteria.lowercase,
    has_number: criteria.number,
    has_special: criteria.special,
    timestamp: new Date().toISOString()
  });
}