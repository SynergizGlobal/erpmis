/* eslint-env serviceworker */
/* global importScripts, firebase, self, URL */

importScripts(
  "https://www.gstatic.com/firebasejs/10.13.2/firebase-app-compat.js"
);

importScripts(
  "https://www.gstatic.com/firebasejs/10.13.2/firebase-messaging-compat.js"
);

// ======================================================
// FIREBASE CONFIGURATION
// ======================================================

if (!firebase.apps.length) {
  firebase.initializeApp({
    apiKey: "AIzaSyAZM6Xq4hR8or879uXJ9WDHWU9AWPLYitk",
    authDomain: "swrpmismobile.firebaseapp.com",
    projectId: "swrpmismobile",
    messagingSenderId: "945704282160",
    appId: "1:945704282160:web:f299db4e0921b62d08e5f5",
  });
}

const messaging = firebase.messaging();

// ======================================================
// APPLICATION CONFIGURATION
// ======================================================

const COMPANY_NAME = "South Western Railways";

// Local : http://localhost:3000/swrpmis/
// Prod  : https://pmis-swrindianrailways.org/swrpmis/
// The origin comes from self.location.origin; only the path is fixed.
const APP_BASE_PATH = "/swrpmis";
const DEFAULT_ROUTE = "/home";

const notificationIcon = new URL(
  `${APP_BASE_PATH}/swrlogo.png`,
  self.location.origin
).href;

console.log("[SW] Loaded. Scope:", self.registration.scope);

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

// Module label for the header: referenceType ("RFI") first,
// otherwise the prefix of type ("RFI_UPDATED" -> "RFI").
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
    const candidate = new URL(rawUrl.trim(), self.location.origin);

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
    data.title ||
      payload?.notification?.title ||
      ""
  ).trim();

  const body = String(
    data.body ||
      payload?.notification?.body ||
      "You have a new notification."
  ).trim();

  const redirectUrl = String(
    data.redirectUrl ||
      data.redirect_url ||
      ""
  ).trim();

  const messageKey =
    data.notificationId ||
    payload?.fcmMessageId ||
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
      redirectUrl,
    },

    tag: `notification-${messageKey}`,

    renotify: false,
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
        includeUncontrolled: true,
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
            const navigatedClient = await client.navigate(targetUrl.href);

            if (navigatedClient) {
              return navigatedClient.focus();
            }
          }
        } catch (error) {
          console.warn("[SW] client.navigate failed:", error);
        }

        break;
      }

      return self.clients.openWindow(targetUrl.href);
    })()
  );
});