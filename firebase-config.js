// CYBER DECK 2.0 — Firebase & External Configuration
// Client-side Firebase Web App config (protected on the backend via firestore.rules & storage.rules)
window.FIREBASE_CONFIG = {
  apiKey: "AIzaSyCQilWZIBkHNXPgb2SyEkEItjL6Syhug_c",
  authDomain: "cyber-shield-11c28.firebaseapp.com",
  projectId: "cyber-shield-11c28",
  storageBucket: "cyber-shield-11c28.firebasestorage.app",
  messagingSenderId: "1078658729202",
  appId: "1:1078658729202:web:2a9028ca291d600dbbbc6b"
};

// Optional: Replace with your Google Maps JavaScript API Key (restricted by HTTP referrer in Google Cloud Console)
// Leave empty to use the built-in interactive SVG/Canvas tactical coordinate fallback grid in Demo/Offline mode.
window.GOOGLE_MAPS_API_KEY = "";

// Optional: WebRTC STUN/TURN configuration. Public STUN works on many LAN/home NATs;
// production cross-network calls behind symmetric NATs require a TURN server.
window.WEBRTC_ICE_SERVERS = [
  { urls: "stun:stun.l.google.com:19302" },
  { urls: "stun:stun1.l.google.com:19302" }
];
