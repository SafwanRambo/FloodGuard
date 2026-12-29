
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";

import {
    getMessaging,
    getToken,
    onMessage,
    isSupported
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-messaging.js";

import {
    getDatabase,
    ref,
    onValue,
    set
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-database.js";

import {
    getAuth,
    signInWithEmailAndPassword
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

// =====================================
// FIREBASE CONFIGURATION
// =====================================

const firebaseConfig = {
    apiKey: "AIzaSyDpq3beit9gLul5XI1HQ8iJKmUP4Adl4ds",
    authDomain: "flood-alert-system-4dafb.firebaseapp.com",
    databaseURL:"https://flood-alert-system-4dafb-default-rtdb.asia-southeast1.firebasedatabase.app",
    projectId: "flood-alert-system-4dafb",
    storageBucket: "flood-alert-system-4dafb.firebasestorage.app",
    messagingSenderId: "1088263533978",
    appId: "1:1088263533978:web:453ac96b8e47a2361af623",
    measurementId: "G-4DMKHM1LN9"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const database = getDatabase(app);
const auth = getAuth(app);

const notificationEmail = "";
const notificationPassword = "";

async function loginNotificationAccount() {
    try {
        const email = prompt("Enter FloodGuard email:");
        if (!email) return false;

        const password = prompt("Enter FloodGuard password:");
        if (!password) return false;

        await signInWithEmailAndPassword(auth, email, password);

        console.log("FloodGuard notification account logged in.");
        return true;

    } catch (error) {
        console.error("Firebase login error:", error);
        alert("Login failed. Please check your email and password.");
        return false;
    }
}
// Firebase Cloud Messaging
const vapidKey = "BKKwhCKDBqfYpN7TWPWk5JrG1-8wuZR5F4sam46e8yRekoVJPo2r5_8TCjra05Pd4IofNHnyZHQi2R9BI0YIuDs";

// Firebase data location
const sensorReference = ref(database, "floodSystem");


// =====================================
// FIREBASE CLOUD MESSAGING (FCM)
// =====================================

let messaging = null;
let messagingReady = false;

async function initializeFCM() {
    try {
        const supported = await isSupported();

        if (!supported) {
            console.warn("FCM is not supported by this browser.");
            return;
        }

        messaging = getMessaging(app);

     await navigator.serviceWorker.register(
    "./firebase-messaging-sw.js",
    { scope: "./" }
);
        messagingReady = true;

        console.log("FCM initialized successfully.");

        // Receive notification while dashboard is open
        onMessage(messaging, (payload) => {
            console.log("Foreground notification:", payload);

            const title =
                payload.notification?.title || "FloodGuard Alert";

            const body =
                payload.notification?.body ||
                "Please check the FloodGuard dashboard.";

            if (Notification.permission === "granted") {
                navigator.serviceWorker.ready.then(registration => {
                    registration.showNotification(title, {
                        body: body,
                        icon: "/favicon.ico"
                    });
                });
            }
        });

    } catch (error) {
        console.error("FCM initialization error:", error);
    }
}

// Ask permission when user clicks the button
async function enableNotifications() {
    try {
        const loginSuccess = await loginNotificationAccount();

if (!loginSuccess) {
    return;
}
        if (!messagingReady) {
            alert("FCM is not ready. Please refresh the website.");
            return;
        }

        const permission = await Notification.requestPermission();

        if (permission !== "granted") {
            alert("Notification permission was not granted.");
            return;
        }

      const swUrl = new URL(
    "./firebase-messaging-sw.js",
    window.location.href
);

const swScope = new URL("./", window.location.href);

const registration = await navigator.serviceWorker.register(
    swUrl,
    { scope: swScope.pathname }
);

        const token = await getToken(messaging, {
            vapidKey: vapidKey,
            serviceWorkerRegistration: registration
        });

        if (token) {
    console.log("FloodGuard FCM Token:", token);

    const user = auth.currentUser;

    if (user) {
        await set(ref(database, "fcmTokens/" + user.uid), {
            token: token,
            platform: "web",
            updatedAt: Date.now()
        });

        console.log("FCM Token saved to Firebase successfully.");
        alert("FloodGuard notifications enabled successfully!");
    } else {
        console.error("No authenticated user found.");
    }

} else {
    console.warn("No FCM token received.");
}

    } catch (error) {
        console.error("Enable notification error:", error);
        alert("Unable to enable notifications. Check the browser console.");
    }
}

// Initialize FCM
initializeFCM();

// Notification button
const notificationButton =
    document.getElementById("enableNotifications");

if (notificationButton) {
    console.log("Notification button detected.");

    notificationButton.addEventListener("click", () => {
        console.log("Enable Notifications button clicked.");
        enableNotifications();
    });

} else {
    console.error(
        "Notification button not found. Check index.html ID."
    );
}

// =====================================
// DASHBOARD VARIABLES
// =====================================

let waterChart = null;
let alertHistory = [];

// =====================================
// CLOCK
// =====================================

function updateClock() {
    const now = new Date();

    const dateElement = document.getElementById("currentDate");
    const timeElement = document.getElementById("currentTime");

    if (dateElement) {
        dateElement.textContent = now.toLocaleDateString("en-MY", {
            day: "2-digit",
            month: "long",
            year: "numeric"
        });
    }

    if (timeElement) {
        timeElement.textContent = now.toLocaleTimeString("en-MY");
    }
}

updateClock();
setInterval(updateClock, 1000);

// =====================================
// CONNECTION STATUS
// =====================================

function setConnection(connected, message) {
    const dot = document.getElementById("connectionDot");
    const text = document.getElementById("connectionText");

    if (dot) {
        dot.style.backgroundColor = connected ? "#22c55e" : "#ef4444";
    }

    if (text) {
        text.textContent = message;
    }
}

// =====================================
// UPDATE DASHBOARD
// =====================================

function updateDashboard(data) {
    if (!data || typeof data !== "object") {
        console.error("Firebase data is empty.");
        return;
    }

    const waterLevel = Number(data.waterLevel);
    const temperature = Number(data.temperature);
    const humidity = Number(data.humidity);

    if (
        !Number.isFinite(waterLevel) ||
        !Number.isFinite(temperature) ||
        !Number.isFinite(humidity)
    ) {
        console.error("Invalid sensor data:", data);
        return;
    }

    // Determine flood status using water level
    let floodStatus = "NORMAL";

    if (waterLevel >= 80) {
        floodStatus = "DANGER";
    } else if (waterLevel >= 60) {
        floodStatus = "WARNING";
    }

    // Update water level
    const waterElement = document.getElementById("waterLevel");
    if (waterElement) {
        waterElement.textContent = waterLevel.toFixed(1);
    }

    // Update temperature
    const temperatureElement = document.getElementById("temperature");
    if (temperatureElement) {
        temperatureElement.textContent = temperature.toFixed(1);
    }

    // Update humidity
    const humidityElement = document.getElementById("humidity");
    if (humidityElement) {
        humidityElement.textContent = humidity.toFixed(1);
    }

    // Update flood status
    const floodElement = document.getElementById("floodStatus");
    if (floodElement) {
        floodElement.textContent = floodStatus;
        floodElement.className = floodStatus.toLowerCase();
    }

    // Update progress bars
    const waterProgress = document.getElementById("waterProgress");
    if (waterProgress) {
        waterProgress.style.width =
            Math.min(Math.max(waterLevel, 0), 100) + "%";
    }

    const humidityProgress = document.getElementById("humidityProgress");
    if (humidityProgress) {
        humidityProgress.style.width =
            Math.min(Math.max(humidity, 0), 100) + "%";
    }

    // Update siren
const sirenElement = document.getElementById("sirenStatus");
const sirenDescription = document.getElementById("sirenDescription");

const sirenValue = data.sirenStatus;

const sirenOn =
    sirenValue === true ||
    sirenValue === 1 ||
    String(sirenValue).toUpperCase() === "ON" ||
    String(sirenValue).toUpperCase() === "TRUE";

if (sirenElement) {
    sirenElement.textContent = sirenOn ? "ON" : "OFF";
}

if (sirenDescription) {
    if (sirenOn) {
        sirenDescription.textContent = "Siren Activated";
    } else if (floodStatus === "WARNING") {
        sirenDescription.textContent = "Warning Level - Siren OFF";
    } else if (floodStatus === "DANGER") {
        sirenDescription.textContent = "Danger Level - Siren OFF";
    } else {
        sirenDescription.textContent = "No danger detected";
    }
}

    if (sirenDescription) {
        sirenDescription.textContent = sirenOn
            ? "Danger level detected"
            : "No danger detected";
    }

    // Update chart
    updateChart(waterLevel);

    // Update history
    addHistory(waterLevel, temperature, humidity, floodStatus);

    // Last update
    const lastUpdateElement = document.getElementById("lastUpdate");

    if (lastUpdateElement) {
        const updateTime = data.lastUpdate
            ? new Date(Number(data.lastUpdate))
            : new Date();

        lastUpdateElement.textContent = updateTime.toLocaleString("en-MY");
    }
}

// =====================================
// WATER LEVEL CHART
// =====================================

function updateChart(waterLevel) {
    const canvas = document.getElementById("waterChart");

    if (!canvas) return;

    const ctx = canvas.getContext("2d");

    if (!waterChart) {
        waterChart = {
            labels: [],
            values: []
        };
    }

    const time = new Date().toLocaleTimeString("en-MY");

    waterChart.labels.push(time);
    waterChart.values.push(waterLevel);

    // Keep latest 10 readings
    if (waterChart.labels.length > 10) {
        waterChart.labels.shift();
        waterChart.values.shift();
    }

    const width = canvas.width;
    const height = canvas.height;

    ctx.clearRect(0, 0, width, height);

    const padding = 30;
    const chartWidth = width - padding * 2;
    const chartHeight = height - padding * 2;

    // Draw horizontal grid lines
    ctx.strokeStyle = "#dddddd";
    ctx.lineWidth = 1;

    for (let i = 0; i <= 4; i++) {
        const y = padding + (chartHeight / 4) * i;

        ctx.beginPath();
        ctx.moveTo(padding, y);
        ctx.lineTo(width - padding, y);
        ctx.stroke();
    }

    if (waterChart.values.length < 2) return;

    // Draw water level line
    ctx.beginPath();
    ctx.strokeStyle = "#2196f3";
    ctx.lineWidth = 3;

    waterChart.values.forEach((value, index) => {
        const x = padding +
            (index / (waterChart.values.length - 1)) * chartWidth;

        const y = padding +
            chartHeight -
            (Math.min(Math.max(value, 0), 100) / 100) * chartHeight;

        if (index === 0) {
            ctx.moveTo(x, y);
        } else {
            ctx.lineTo(x, y);
        }
    });

    ctx.stroke();
}

// =====================================
// ALERT HISTORY
// =====================================

function addHistory(water, temperature, humidity, status) {
    const table = document.getElementById("historyTable");

    if (!table) return;

    const now = new Date();

    const record = {
        time: now.toLocaleString("en-MY"),
        water,
        temperature,
        humidity,
        status
    };

    alertHistory.unshift(record);

    // Keep latest 20 records
    alertHistory = alertHistory.slice(0, 20);

    renderHistory();
}

function renderHistory() {
    const table = document.getElementById("historyTable");

    if (!table) return;

    table.innerHTML = "";

    alertHistory.forEach(record => {
        const row = document.createElement("tr");

        row.innerHTML = `
            <td>${record.time}</td>
            <td>${record.water.toFixed(1)} cm</td>
            <td>${record.temperature.toFixed(1)} °C</td>
            <td>${record.humidity.toFixed(1)} %</td>
            <td>${record.status}</td>
        `;

        table.appendChild(row);
    });
}

// Clear history button
const clearButton = document.getElementById("clearHistory");

if (clearButton) {
    clearButton.addEventListener("click", () => {
        alertHistory = [];
        renderHistory();
    });
}

// =====================================
// FIREBASE REALTIME LISTENER
// =====================================

setConnection(false, "Connecting to Firebase...");

onValue(
    sensorReference,
    (snapshot) => {
        if (snapshot.exists()) {
            const data = snapshot.val();

            console.log("Firebase data received:", data);

            updateDashboard(data);
            checkFloodNotification(data);
            setConnection(true, "Firebase Connected");
        } else {
            setConnection(false, "Waiting for sensor data");
            console.log("No data found at /floodSystem");
        }
    },
    (error) => {
        console.error("Firebase connection error:", error);
        setConnection(false, "Firebase Connection Error");
    }
);
// =====================================
// FLOODGUARD BROWSER NOTIFICATIONS
// =====================================

let previousFloodStatus = null;

function checkFloodNotification(data) {

    if (!("Notification" in window)) {
        console.warn("Browser does not support notifications.");
        return;
    }

    if (Notification.permission !== "granted") {
        return;
    }

    const waterLevel = Number(data.waterLevel);

    if (!Number.isFinite(waterLevel)) {
        return;
    }

    let currentStatus;

    if (waterLevel >= 80) {
        currentStatus = "DANGER";
    } else if (waterLevel >= 60) {
        currentStatus = "WARNING";
    } else {
        currentStatus = "NORMAL";
    }

    // Elakkan notifikasi berulang jika status tidak berubah
    if (previousFloodStatus === null) {
        previousFloodStatus = currentStatus;
        return;
    }

    if (currentStatus === previousFloodStatus) {
        return;
    }

    previousFloodStatus = currentStatus;

    if (currentStatus === "WARNING") {
        new Notification("FloodGuard - WARNING!", {
            body: `Water level has reached ${waterLevel.toFixed(2)} cm. Please stay alert!`,
            icon: "./favicon.ico"
        });
    }

    if (currentStatus === "DANGER") {
        new Notification("FloodGuard - DANGER!", {
            body: `Critical water level: ${waterLevel.toFixed(2)} cm. Take immediate precautions!`,
            icon: "./favicon.ico"
        });
    }

    if (currentStatus === "NORMAL") {
        new Notification("FloodGuard - NORMAL", {
            body: "Water level has returned to normal.",
            icon: "./favicon.ico"
        });
    }

    console.log("FloodGuard notification status:", currentStatus);
}
