importScripts(
    "https://www.gstatic.com/firebasejs/12.19.0/firebase-app-compat.js"
);
importScripts(
    "https://www.gstatic.com/firebasejs/12.19.0/firebase-messaging-compat.js"
);

// Activate an updated worker immediately instead of waiting for every tab to close
self.addEventListener("install", () => self.skipWaiting());

// Must match src/firebase.js
firebase.initializeApp({
    apiKey: "AIzaSyBfa6zj_FcI4RKszNn_LhayP3NikZGIFHQ",
    authDomain: "disha-7eb39.firebaseapp.com",
    projectId: "disha-7eb39",
    storageBucket: "disha-7eb39.firebasestorage.app",
    messagingSenderId: "484888855292",
    appId: "1:484888855292:web:961f59ff41e8112ada4d79",
    measurementId: "G-240FT11EF4"
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
    // Messages with a `notification` block are already displayed by the Firebase SDK.
    // Showing them again here would give the user two copies.
    if (payload.notification) {
        return;
    }

    console.log('[firebase-messaging-sw.js] Received background message ', payload);

    const notificationTitle = payload.data?.title || 'New DISHA Notification';
    const notificationOptions = {
        body: payload.data?.body || '',
        icon: '/favicon.svg',
    };

    self.registration.showNotification(notificationTitle, notificationOptions);
});