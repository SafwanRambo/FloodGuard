
importScripts(
  "https://www.gstatic.com/firebasejs/13.4.0/firebase-app-compat.js"
);

importScripts(
  "https://www.gstatic.com/firebasejs/13.4.0/firebase-messaging-compat.js"
);

firebase.initializeApp({
  apiKey: "AIzaSyDpq3beit9gLul5XI1HQ8iJKmUP4Adl4ds",
  authDomain: "flood-alert-system-4dafb.firebaseapp.com",
  databaseURL: "https://flood-alert-system-4dafb-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "flood-alert-system-4dafb",
  storageBucket: "flood-alert-system-4dafb.firebasestorage.app",
  messagingSenderId: "1088263533978",
  appId: "1:1088263533978:web:453ac96b8e47a2361af623",
  measurementId: "G-4DMKHM1LN9"
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  console.log(
    "[firebase-messaging-sw.js] Background message:",
    payload
  );

  const notificationTitle =
    payload.notification?.title || "FloodGuard Alert";

  const notificationOptions = {
    body:
      payload.notification?.body ||
      "Please check the FloodGuard dashboard.",
    icon: "/favicon.ico",
    data: payload.data || {}
  };

  self.registration.showNotification(
    notificationTitle,
    notificationOptions
  );
});
