
/* eslint-env serviceworker */
/* global importScripts, firebase, self, URL */
importScripts(
    "https://www.gstatic.com/firebasejs/10.13.2/firebase-app-compat.js"
);

importScripts(
    "https://www.gstatic.com/firebasejs/10.13.2/firebase-messaging-compat.js"
);

// =====================================================
// FIREBASE CONFIGURATION - ER PMIS
// =====================================================

if (!firebase.apps.length) {
    firebase.initializeApp({
        apiKey: "AIzaSyCxQNX9AMfvVRDmoP0xIKItwyeMKloe96c",
        authDomain: "er---pmis.firebaseapp.com",
        projectId: "er---pmis",
        storageBucket: "er---pmis.firebasestorage.app",
        messagingSenderId: "139767808493",
        appId: "1:139767808493:web:212ef33c38086f96f3a7e4",
        measurementId: "G-PBC0JT6MFE"
    });
}

const messaging = firebase.messaging();

// ======================================================
// APPLICATION CONFIGURATION
// ======================================================

const COMPANY_NAME = "Eastern Railway";
const APP_BASE_PATH = "/erpmis";
const DEFAULT_ROUTE = "/home";

const notificationIcon = new URL(
    `${APP_BASE_PATH}/swrlogo.png`,
    self.location.origin
).href;

console.log("[SW] ER PMIS loaded. Scope:", self.registration.scope);

// ======================================================
// LIFECYCLE
// ======================================================

self.addEventListener("install", () => {
    self.skipWaiting();
});

self.addEventListener("activate", (event) => {
    event.waitUntil(self.clients.claim());
});

// ======================================================
// HELPERS
// ======================================================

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

function isWithinApp(pathname) {
    return (
        pathname === APP_BASE_PATH ||
        pathname.startsWith(`${APP_BASE_PATH}/`)
    );
}

function getAppUrl(rawUrl) {
    const defaultUrl = new URL(
        `${APP_BASE_PATH}${DEFAULT_ROUTE}`,
        self.location.origin
    );

    if (!rawUrl || typeof rawUrl !== "string") {
        return defaultUrl;
    }

    try {
        const candidate = new URL(
            rawUrl.trim(),
            self.location.origin
        );

        if (candidate.origin !== self.location.origin) {
            console.warn("[SW] Ignoring redirect to another origin.");
            return defaultUrl;
        }

        if (!isWithinApp(candidate.pathname)) {
            const path = candidate.pathname.startsWith("/")
                ? candidate.pathname
                : `/${candidate.pathname}`;

            candidate.pathname = `${APP_BASE_PATH}${path}`;
        }

        return candidate;

    } catch (error) {
        console.warn("[SW] Invalid redirect URL:", error);
        return defaultUrl;
    }
}

// ======================================================
// BACKGROUND NOTIFICATIONS
// ======================================================

messaging.onBackgroundMessage((payload) => {
    console.log("[SW] Background message received:", payload);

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

    const messageKey =
        data.notificationId ||
        payload?.messageId ||
        `${data.type || "msg"}-${data.referenceId || ""}`;

    const notificationTitle = moduleLabel
        ? `${COMPANY_NAME} · ${moduleLabel}`
        : COMPANY_NAME;

    const notificationBody = eventTitle
        ? `${eventTitle}: ${body}`
        : body;

    const options = {
        body: redirectUrl
            ? `${notificationBody}\nClick to view`
            : notificationBody,
        icon: notificationIcon,
        badge: notificationIcon,
        data: {
            ...data,
            redirectUrl
        },
        tag: `notification-${messageKey}`,
        renotify: false
    };

    return self.registration.showNotification(
        notificationTitle,
        options
    );
});

// ======================================================
// NOTIFICATION CLICK HANDLER
// ======================================================

self.addEventListener("notificationclick", (event) => {
    event.notification.close();

    const data = event.notification?.data || {};

    const targetUrl = getAppUrl(
        data.redirectUrl || data.redirect_url || ""
    );

    console.log("[SW] Notification clicked. Target:", targetUrl.href);

    event.waitUntil(
        (async () => {
            const windowClients = await self.clients.matchAll({
                type: "window",
                includeUncontrolled: true
            });

            for (const client of windowClients) {
                const clientUrl = new URL(client.url);

                if (
                    clientUrl.origin !== self.location.origin ||
                    !isWithinApp(clientUrl.pathname)
                ) {
                    continue;
                }

                try {
                    if ("navigate" in client) {
                        const navigatedClient = await client.navigate(
                            targetUrl.href
                        );

                        if (navigatedClient) {
                            return navigatedClient.focus();
                        }
                    }
                } catch (error) {
                    console.warn(
                        "[SW] client.navigate failed:",
                        error
                    );
                }

                break;
            }

            return self.clients.openWindow(targetUrl.href);
        })()
    );
});