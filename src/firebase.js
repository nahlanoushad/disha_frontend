import { initializeApp } from "firebase/app";
import { getMessaging } from "firebase/messaging";

// Public web config. Keep public/firebase-messaging-sw.js identical, and the
// backend's service-account key must belong to the same project.
const firebaseConfig = {
    apiKey: "AIzaSyBfa6zj_FcI4RKszNn_LhayP3NikZGIFHQ",
    authDomain: "disha-7eb39.firebaseapp.com",
    projectId: "disha-7eb39",
    storageBucket: "disha-7eb39.firebasestorage.app",
    messagingSenderId: "484888855292",
    appId: "1:484888855292:web:961f59ff41e8112ada4d79",
    measurementId: "G-240FT11EF4"
};

const app = initializeApp(firebaseConfig);

export const messaging = getMessaging(app);