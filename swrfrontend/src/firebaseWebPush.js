import {
    getToken,
    deleteToken,
    getMessaging,
    isSupported,
    onMessage,
} from "firebase/messaging";

import { initializeApp, getApps } from "firebase/app";
import { API_BASE_URL } from "./config";

// ======================================================
// FIREBASE CONFIGURATION
// ======================================================

const firebaseConfig = {
    apiKey: process.env.REACT_APP_FIREBASE_API_KEY,
    authDomain: process.env.REACT_APP_FIREBASE_AUTH_DOMAIN,
    projectId: process.env.REACT_APP_FIREBASE_PROJECT_ID,
    messagingSenderId:
        process.env.REACT_APP_FIREBASE_MESSAGING_SENDER_ID,
    appId: process.env.REACT_APP_FIREBASE_APP_ID,
};

const COMPANY_NAME = "South Western Railways";

// ======================================================
// FIREBASE INITIALIZATION
// ======================================================

function getFirebaseApp() {
    const missing = Object.entries(firebaseConfig)
        .filter(([, value]) => !value)
        .map(([key]) => key);

    if (missing.length) {
        throw new Error(
            `Missing Firebase web configuration: ${missing.join(", ")}`
        );
    }

    const existingApps = getApps();

    return existingApps.length
        ? existingApps[0]
        : initializeApp(firebaseConfig);
}

// ======================================================
// MESSAGING SUPPORT
// ======================================================

async function getMessagingIfSupported() {
    const supported = await isSupported();

    if (!supported) {
        throw new Error(
            "Firebase Messaging is not supported in this browser."
        );
    }

    return getMessaging(getFirebaseApp());
}

// ======================================================
// APP BASE PATH AND SERVICE WORKER
// ======================================================

function getAppBasePath() {
    // CRA serves this app under /swrpmis in your current setup.
    // PUBLIC_URL should be configured consistently with deployment.
    const publicUrl = process.env.PUBLIC_URL || "";

    const configuredPath = publicUrl
        ? new URL(publicUrl, window.location.origin).pathname
        : "";

    if (configuredPath && configuredPath !== "/") {
        return configuredPath.replace(/\/+$/, "");
    }

    // Fallback for the current /swrpmis deployment.
    if (
        window.location.pathname === "/swrpmis" ||
        window.location.pathname.startsWith("/swrpmis/")
    ) {
        return "/swrpmis";
    }

    return "";
}

async function registerFirebaseMessagingServiceWorker() {
    if (!("serviceWorker" in navigator)) {
        throw new Error(
            "This browser does not support service workers."
        );
    }

    const appBasePath = getAppBasePath();

    const workerUrl =
        `${appBasePath}/firebase-messaging-sw.js`;

    const workerScope = `${appBasePath || ""}/`;

    console.log("[FCM] Registering service worker:", workerUrl);
    console.log("[FCM] Expected service worker scope:", workerScope);

    const registration = await navigator.serviceWorker.register(
        workerUrl,
        {
            scope: workerScope,
        }
    );

    // Wait for the registration to become usable.
    await navigator.serviceWorker.ready;

    if (!registration.active) {
        throw new Error(
            "Firebase service worker is not active. Reload the page and try again."
        );
    }

    console.log(
        "[FCM] Active worker:",
        registration.active.scriptURL
    );

    console.log(
        "[FCM] Actual worker scope:",
        registration.scope
    );

    // Verify that the worker scope matches the expected app scope.
    const expectedScopeUrl = new URL(
        workerScope,
        window.location.origin
    ).href;

    if (registration.scope !== expectedScopeUrl) {
        console.warn(
            "[FCM] Worker scope differs from expected scope.",
            {
                actual: registration.scope,
                expected: expectedScopeUrl,
            }
        );
    }

    return registration;
}

// ======================================================
// BROWSER DEVICE ID
// ======================================================

export function getBrowserDeviceId() {
    const storageKey = "fcmDeviceId";
    const legacyStorageKey = "swrpmis_browser_device_id";

    // Reuse an ID already saved by either version of the helper.
    let deviceId =
        localStorage.getItem(storageKey) ||
        localStorage.getItem(legacyStorageKey);

    // Generate an ID only if neither key exists.
    if (!deviceId) {
        deviceId =
            typeof crypto !== "undefined" &&
            typeof crypto.randomUUID === "function"
                ? crypto.randomUUID()
                : "web-" +
                  Date.now().toString(36) +
                  "-" +
                  Math.random().toString(36).slice(2);
    }

    // Keep both keys synchronized for compatibility with older code.
    localStorage.setItem(storageKey, deviceId);
    localStorage.setItem(legacyStorageKey, deviceId);

    console.log("[FCM] Browser device ID:", deviceId);

    return deviceId;
}

// ======================================================
// REGISTER TOKEN WITH BACKEND
// ======================================================

async function registerTokenWithBackend(token) {
    const baseUrl = API_BASE_URL.replace(/\/+$/, "");

    const response = await fetch(
        `${baseUrl}/swr/device-tokens/register`,
        {
            method: "POST",
            credentials: "include",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                fcmToken: token,
                platform: "web",
                deviceId: getBrowserDeviceId(),
            }),
        }
    );

    if (!response.ok) {
        const responseText = await response.text();

        throw new Error(
            `Browser token registration failed (${response.status}): ${responseText}`
        );
    }

    return response.json().catch(() => null);
}

// ======================================================
// GET OR REFRESH BROWSER TOKEN
// ======================================================

export async function getBrowserToken() {
    console.log("[FCM] Checking browser messaging support");

    if (typeof window === "undefined") {
        throw new Error(
            "Browser notifications are only available in a browser."
        );
    }

    if (!("serviceWorker" in navigator)) {
        throw new Error(
            "This browser does not support service workers."
        );
    }

    if (!(await isSupported())) {
        throw new Error(
            "Firebase Messaging is not supported in this browser."
        );
    }

    const vapidKey = process.env.REACT_APP_FIREBASE_VAPID_KEY;

    if (!vapidKey) {
        throw new Error(
            "Missing Firebase VAPID key: REACT_APP_FIREBASE_VAPID_KEY"
        );
    }

    const registration =
        await registerFirebaseMessagingServiceWorker();

    const messaging = await getMessagingIfSupported();

    console.log("[FCM] Requesting browser token");

    const token = await getToken(messaging, {
        vapidKey,
        serviceWorkerRegistration: registration,
    });

    console.log(
        "[FCM] Token received:",
        Boolean(token)
    );

    return token || null;
}

// ======================================================
// ENABLE BROWSER NOTIFICATIONS
// Call from a user-clicked button after login.
// ======================================================

export async function enableBrowserNotifications() {
    if (
        typeof window === "undefined" ||
        !("Notification" in window)
    ) {
        throw new Error(
            "This browser does not support notifications."
        );
    }

    const permission = await Notification.requestPermission();

    if (permission !== "granted") {
        return {
            enabled: false,
            reason: "permission-not-granted",
        };
    }

    const token = await getBrowserToken();

    if (!token) {
        throw new Error(
            "Firebase did not return a browser registration token."
        );
    }

    await registerTokenWithBackend(token);

    console.log(
        "[FCM] Browser notification token registered with backend."
    );

    return {
        enabled: true,
    };
}

// ======================================================
// SYNC TOKEN AFTER LOGIN
// Does not prompt for notification permission.
// ======================================================

export async function syncBrowserTokenIfAlreadyGranted() {
    if (
        typeof window === "undefined" ||
        !("Notification" in window) ||
        Notification.permission !== "granted"
    ) {
        return {
            skipped: true,
            reason: "permission-not-granted",
        };
    }

    const token = await getBrowserToken();

    if (!token) {
        throw new Error(
            "Firebase did not return a browser registration token."
        );
    }

    await registerTokenWithBackend(token);

    console.log("[FCM] Existing browser permission and token synced.");

    return {
        registered: true,
    };
}

// ======================================================
// DISABLE BROWSER NOTIFICATIONS
// ======================================================

export async function disableBrowserNotifications() {
    const messaging = await getMessagingIfSupported();

    const deleted = await deleteToken(messaging);

    console.log("[FCM] Browser token deleted:", deleted);

    return {
        deleted,
    };
}

// ======================================================
// FOREGROUND MESSAGES
// ======================================================

// Module label for the header: referenceType ("RFI") first,
// otherwise the prefix of type ("RFI_UPDATED" -> "RFI").
// Keep this identical to getModuleLabel in firebase-messaging-sw.js.
function getModuleLabel(data) {
    const referenceType = String(
        data.referenceType || data.reference_type || ""
    ).trim();

    if (referenceType) {
        return referenceType;
    }

    const type = String(data.type || "").trim();
    return type ? type.split("_")[0] : "";
}

/**
 * Listen for FCM messages while the app is in the foreground.
 * Shows the notification through the service worker registration so the
 * logo, title format and click redirect match background notifications.
 *
 * Usage:
 *
 * const unsubscribe = await listenForForegroundMessages(
 *   (payload) => {
 *     console.log("Foreground FCM message:", payload);
 *   }
 * );
 *
 * Call unsubscribe() when the component unmounts.
 */
// Only one foreground listener may exist at a time; otherwise every
// extra registration shows its own copy of the notification.
let activeUnsubscribe = null;

export async function listenForForegroundMessages(callback) {
    const messaging = await getMessagingIfSupported();

    // Replace any listener from an earlier mount (StrictMode, route changes).
    if (activeUnsubscribe) {
        activeUnsubscribe();
        activeUnsubscribe = null;
    }

    const unsubscribe = onMessage(messaging, async (payload) => {
        console.log("[FCM] Foreground message received:", payload);

        const data = payload?.data || {};
        const moduleLabel = getModuleLabel(data);

        const eventTitle = String(
            data.title || payload?.notification?.title || ""
        ).trim();

        const body = String(
            data.body ||
            payload?.notification?.body ||
            "You have a new notification."
        ).trim();

        const redirectUrl = String(
            data.redirectUrl || data.redirect_url || ""
        ).trim();

        // Same message id => same tag => the browser replaces instead of stacking.
        const messageKey =
            data.notificationId ||
            payload?.messageId ||
            `${data.type || "msg"}-${data.referenceId || ""}`;

        try {
            const basePath = getAppBasePath();
            const registration =
                await navigator.serviceWorker.getRegistration(`${basePath}/`);

            if (registration && Notification.permission === "granted") {
                const text = eventTitle ? `${eventTitle}: ${body}` : body;
                const icon = `${basePath}/swrlogo.png`;

                await registration.showNotification(
                    moduleLabel
                        ? `${COMPANY_NAME} · ${moduleLabel}`
                        : COMPANY_NAME,
                    {
                        body: redirectUrl ? `${text}\nClick to view` : text,
                        icon,
                        badge: icon,
                        data: { ...data, redirectUrl },
                        tag: `notification-${messageKey}`,
                        renotify: false,
                    }
                );
            }
        } catch (error) {
            console.warn("[FCM] Could not show foreground notification:", error);
        }

        if (typeof callback === "function") {
            callback(payload);
        }
    });

    activeUnsubscribe = unsubscribe;

    return () => {
        unsubscribe();
        if (activeUnsubscribe === unsubscribe) {
            activeUnsubscribe = null;
        }
    };
}