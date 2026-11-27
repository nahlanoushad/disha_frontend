import { getToken, isSupported, onMessage } from "firebase/messaging";
import { messaging } from "../firebase";
import studentApi from "../services/studentApi";

const VAPID_KEY =
    "BESgtU5Z6gg0UHsCz2Q-DQ9_sAnXHOdVDvpKJmA8LaWgnHKqjQFvVEAPOs_lLk31Shg5m8E9LKsEcLycPKrn4rk";

let fcmInitializationPromise = null;

// Firebase reuses any existing push subscription, even one made with a different
// VAPID key (for example from a previous Firebase project), which would never
// receive messages. Remove such a subscription so a new one is created.
async function removeOutdatedSubscription(serviceWorkerRegistration) {
    const subscription = await serviceWorkerRegistration.pushManager.getSubscription();
    const key = subscription?.options?.applicationServerKey;

    if (!key) {
        return;
    }

    const base64Url = btoa(String.fromCharCode(...new Uint8Array(key)))
        .replace(/\+/g, "-")
        .replace(/\//g, "_")
        .replace(/=+$/, "");

    if (base64Url !== VAPID_KEY) {
        await subscription.unsubscribe();
    }
}

export async function initializeFCM() {
    // Prevent duplicate initialization in development
    if (fcmInitializationPromise) {
        return fcmInitializationPromise;
    }

    fcmInitializationPromise = initializeFCMInternal();

    return fcmInitializationPromise;
}

/**
 * Tell the server this browser's student has logged out. The device stays
 * registered for announcements but stops receiving personal messages.
 * Pass the auth token explicitly: it is removed from storage right after logout
 * starts. Also resets initialization so the next login re-registers the device.
 */
export async function unregisterFCMDevice(authToken) {
    fcmInitializationPromise = null;

    if (!authToken) {
        return;
    }

    try {
        const { getInstallations, getId } = await import("firebase/installations");
        const fid = await getId(getInstallations());

        if (fid) {
            await studentApi.deactivateDevice({ fid }, authToken);
        }
    } catch (err) {
        // Best effort: logout must never fail because of notifications
        console.debug("FCM device logout skipped:", err?.message);
    }
}

/**
 * Asks for notification permission and returns this browser's push registration
 * ({ fcmToken, fid, platform }), or null if push is unsupported or not allowed.
 * Throws if Firebase rejects the request.
 */
export async function getDeviceRegistration() {
    const supported = await isSupported();

    if (!supported) {
        console.log("FCM is not supported in this browser.");
        return null;
    }

    if (Notification.permission !== "granted") {
        const permission = await Notification.requestPermission();

        if (permission !== "granted") {
            console.log("Notification permission denied.");
            return null;
        }
    }

    const serviceWorkerRegistration =
        await navigator.serviceWorker.register(
            "/firebase-messaging-sw.js"
        );

    // Ensure service worker is fully activated and ready
    await navigator.serviceWorker.ready;

    await removeOutdatedSubscription(serviceWorkerRegistration);

    // Obtain the real FCM delivery registration token
    const currentToken = await getToken(messaging, {
        vapidKey: VAPID_KEY,
        serviceWorkerRegistration
    });

    if (!currentToken) {
        console.warn("No registration token available. Request permission to generate one.");
        return null;
    }

    // Optionally retrieve the installation identifier (FID) as a separate field
    let installationId = null;
    try {
        const { getInstallations, getId } = await import("firebase/installations");
        installationId = await getId(getInstallations());
    } catch (fidErr) {
        console.debug("FID retrieval skipped/unavailable:", fidErr?.message);
    }

    return {
        fcmToken: currentToken,
        fid: installationId || undefined,
        platform: "web"
    };
}

async function initializeFCMInternal() {
    try {
        const registration = await getDeviceRegistration();

        if (!registration) {
            return;
        }

        try {
            await studentApi.registerDevice(registration);
            console.log("Successfully registered device with FCM token to Student profile.");
        } catch (err) {
            console.error("Failed to link FCM token to Student profile:", err);
        }

        // Foreground Message Handler
        onMessage(messaging, (payload) => {
            console.log("Foreground message received:", payload);
            window.dispatchEvent(new Event("disha:notification"));

            // Fallback to basic DOM toast for safe foreground UI notification
            const toast = document.createElement("div");
            toast.style.position = "fixed";
            toast.style.top = "20px";
            toast.style.right = "20px";
            toast.style.backgroundColor = "#7c3aed";
            toast.style.color = "white";
            toast.style.padding = "16px";
            toast.style.borderRadius = "8px";
            toast.style.boxShadow = "0 4px 12px rgba(124, 58, 237, 0.4)";
            toast.style.zIndex = "9999";
            toast.style.fontFamily = "var(--font-sans)";
            toast.style.maxWidth = "300px";

            const title = document.createElement("strong");
            title.style.display = "block";
            title.style.marginBottom = "4px";
            title.innerText = payload.notification?.title || "New Notification";

            const body = document.createElement("span");
            body.style.fontSize = "0.9rem";
            body.innerText = payload.notification?.body || "";

            toast.appendChild(title);
            toast.appendChild(body);

            document.body.appendChild(toast);

            // Auto remove after 5 seconds
            setTimeout(() => {
                if (document.body.contains(toast)) {
                    document.body.removeChild(toast);
                }
            }, 5000);
        });

        console.log("FCM registration completed.");
    } catch (error) {
        console.error("FCM registration failed:", error);

        // Allow retry if initialization failed
        fcmInitializationPromise = null;
    }
}
