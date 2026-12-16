# CYBER DECK 2.0 — Secure. Verify. Control.

**Enterprise Employee Security, Team Governance & Access Management Platform**

Upgraded from the original Cyber Deck (Cyber Shield 3.0) prototype into a multi-role, team-isolated cybersecurity command center built with HTML5, CSS3, Vanilla JavaScript, Firebase Authentication, Cloud Firestore, Firebase Storage, Google Maps JavaScript API, and WebRTC.

---

## 1. Key Upgrades Over Original CYBER DECK
1. **True Role-Isolated Dashboards & Sidebars:** Distinct navigation, KPIs, data queries, and actions for **Employee**, **Team Admin (1 Admin = 1 Team)**, and **Super Admin (Organisation-Wide)**.
2. **Dynamic Team Management:** Pre-seeded with *Alpha, Beta, Gamma, Delta* and dynamically extensible (create/delete teams, assign/reassign Admins and Employees).
3. **Consent-First GPS & Photo Verification Alternative:** One-time explicit browser geolocation check-ins plus an alternative photo evidence workflow that strictly separates **User-Claimed Capture Time** from **Server Upload Timestamp**.
4. **Google Maps & Tactical Coordinate Oversight:** Scoped to the Admin's single team for Team Admins, and organisation-wide with team/employee filters for Super Admins. Employees have zero access to location oversight maps.
5. **Recorded Video Messages & Peer-to-Peer WebRTC Video Calls:** Browser `MediaRecorder` video submissions to Firebase Storage + Firestore WebRTC signalling with mute/camera controls and explicit dual-participant recording consent checks.
6. **Hardened Firestore & Storage Security Rules:** Backend RBAC rules (`firestore.rules` and `storage.rules`) enforcing single-team Admin isolation, safe public Employee signup, and participant-only WebRTC call signalling.
7. **Persistent 5-Theme Command UI:** Fire, Ice, Emerald, Royal, and Violet themes persisted in `localStorage`.

---

## 2. Step-by-Step Setup Instructions (Laptop / Localhost)

### Option A: Run Immediately in Demo Sandbox Mode (Zero Cloud Setup)
1. Extract `CYBER_DECK_2.0.zip`.
2. Start a local HTTP server inside the `CYBER_DECK_2.0` folder (required so browser Camera, Microphone, and Geolocation APIs run in a secure context):
   - **Python 3:** `python -m http.server 8080`
   - **VS Code:** Right-click `index.html` -> **Open with Live Server**
3. Open `http://localhost:8080` in Chrome, Edge, or Firefox.
4. Click **LAUNCH DEMO WORKSPACE** and use the demo-only credentials below.

### Option B: Connect Live Firebase (`cyber-shield-11c28`)
`firebase-config.js` is already pre-configured with your Firebase Web App credentials for `cyber-shield-11c28`. To enable all live backend features:

1. **Enable Authentication:**
   - Open [Firebase Console](https://console.firebase.google.com/) -> `cyber-shield-11c28` -> **Authentication** -> **Sign-in method**.
   - Enable **Email/Password**.
   - Under **Authentication -> Settings -> Authorized domains**, ensure `localhost` and your hosting domain are listed.
2. **Deploy Cloud Firestore & Security Rules:**
   - Go to **Firestore Database** -> Create database (if not already created).
   - Open the **Rules** tab, paste the entire contents of `firestore.rules`, and click **Publish**.
3. **Deploy Firebase Storage & Storage Rules:**
   - Go to **Storage** -> Get started (if not already enabled).
   - Open the **Rules** tab, paste the entire contents of `storage.rules`, and click **Publish**.
4. **Provision Trusted Super Admin & Team Admins Safely:**
   - Public registration in `index.html` always creates `role: "employee"` and `approval: "pending"`.
   - Register your primary account via **Register Employee** and click the verification link sent to your email.
   - Open **Firebase Console -> Firestore Database -> `employees` -> `<your-uid>`** and update:
     - `role`: `"superadmin"`
     - `approval`: `"approved"`
   - Sign in on CYBER DECK 2.0 as Super Admin to dynamically create teams and promote approved employees to single-team `admin` accounts.
5. **Optional — Enable Live Google Maps Tiles:**
   - Obtain a **Google Maps JavaScript API Key** from Google Cloud Console (restrict it by HTTP referrer to `http://localhost:8080/*` and your production domain).
   - Paste the key into `window.GOOGLE_MAPS_API_KEY` inside `firebase-config.js`.
   - *Note:* If left blank, CYBER DECK 2.0 automatically uses its built-in **Tactical Coordinate Telemetry Grid** with direct external Google Maps links.

---

## 3. Demo-Only Login Credentials (Sandbox Mode)
> **Warning:** These credentials work **only** in Demo Mode (`localStorage`) for classroom/project demonstration. They do not authenticate against live Firebase.

| Role | Username / Email | Password | Scope |
| :--- | :--- | :--- | :--- |
| **Employee** | `employee` (or `employee@demo.local`) | `demo1234` | Team Alpha member; personal GPS/photo verification, tasks, bulletins, video comms |
| **Team Admin** | `admin` (or `admin@demo.local`) | `demo1234` | Single-team Lead for **Team Alpha** only; approves Alpha members, reviews Alpha evidence & GPS |
| **Super Admin** | `superadmin` (or `superadmin@demo.local`) | `demo1234` | Organisation-wide control across Alpha, Beta, Gamma, Delta; creates teams & assigns Admins |

---

## 4. Remaining External Requirements & Engineering Notes
1. **Google Maps JavaScript API Key:** Required in `firebase-config.js` if you want embedded interactive Google Map tiles instead of the built-in Tactical Coordinate Grid fallback.
2. **TURN Server for Enterprise WebRTC:** The app uses Google's public STUN servers (`stun.l.google.com:19302`) for peer-to-peer NAT traversal. While STUN works on most home Wi-Fi and standard NATs, calls across strict corporate symmetric NATs or cellular carrier firewalls require a dedicated **TURN relay server** (e.g., Coturn or Twilio/Metered TURN credentials) added to `window.WEBRTC_ICE_SERVERS` in `firebase-config.js`.
3. **HTTPS / Localhost Secure Context:** Modern browsers block `navigator.geolocation` and `navigator.mediaDevices.getUserMedia` on insecure `file://` or plain HTTP remote origins. Always serve via `http://localhost` or `https://`.
4. **Live Call Recording:** Live WebRTC calls are unrecorded peer-to-peer streams by default. Both participants must explicitly toggle recording consent in the UI; automated server-side call recording is intentionally omitted to preserve zero-surveillance privacy compliance.
