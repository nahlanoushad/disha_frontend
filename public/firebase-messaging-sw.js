importScripts(
    "https://www.gstatic.com/firebasejs/12.19.0/firebase-app-compat.js"
);
importScripts(
    "https://www.gstatic.com/firebasejs/12.19.0/firebase-messaging-compat.js"
);

firebase.initializeApp({
    apiKey: "AIzaSyANYH0IUumT1B4TXUj3jU0V8qikDAOhD88",
    authDomain: "disha-c42ce.firebaseapp.com",
    projectId: "disha-c42ce",
    storageBucket: "disha-c42ce.firebasestorage.app",
    messagingSenderId: "561651613430",
    appId: "1:561651613430:web:dca2cfa5b80f69fa1436d7",
    measurementId: "G-5N5NZ2PYP9"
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