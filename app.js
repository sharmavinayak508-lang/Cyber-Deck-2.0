/* ============================================================================
   CYBER DECK 2.0 — Core Application Engine
   Roles: employee | admin (1 team) | superadmin (org-wide)
   ============================================================================ */

const $ = (id) => document.getElementById(id);
const views = ["homeView", "authView", "dashboardView"];

// Global runtime state
let mode = "demo"; // "demo" | "live"
let currentUser = null;
let profile = null;
let auth = null;
let db = null;
let storage = null;
let liveReady = false;

// Media & WebRTC state
let photoCameraStream = null;
let pendingPhotoDataUrl = null;
let recMediaStream = null;
let mediaRecorder = null;
let recordedChunks = [];
let recordedBlob = null;

let rtcPeer = null;
let localCallStream = null;
let activeCallId = null;
let callDocUnsub = null;
let incomingCallsUnsub = null;
let micMuted = false;
let camDisabled = false;
let peerRecConsent = false;

// Google Maps state
let gMap = null;
let gMarkers = [];
let googleMapsLoaded = false;

// Demo seed data (stored in localStorage under cd2_*)
const DEFAULT_DEMO_STATE = {
  teams: [
    { id: "alpha", name: "Alpha", sector: "SOC & Threat Defense", adminUid: "demo-admin" },
    { id: "beta", name: "Beta", sector: "Cloud & Infrastructure Security", adminUid: "demo-admin-beta" },
    { id: "gamma", name: "Gamma", sector: "Identity & Access Governance", adminUid: "" },
    { id: "delta", name: "Delta", sector: "Incident Response & Forensics", adminUid: "" }
  ],
  employees: {
    "demo-employee": {
      uid: "demo-employee",
      name: "Aarav Sharma",
      email: "employee@demo.local",
      role: "employee",
      approval: "approved",
      teamId: "alpha",
      emailVerified: true
    },
    "demo-emp-2": {
      uid: "demo-emp-2",
      name: "Riya Nair",
      email: "riya.nair@demo.local",
      role: "employee",
      approval: "pending",
      teamId: "alpha",
      emailVerified: true
    },
    "demo-emp-3": {
      uid: "demo-emp-3",
      name: "Kabir Mehta",
      email: "kabir.mehta@demo.local",
      role: "employee",
      approval: "approved",
      teamId: "beta",
      emailVerified: true
    },
    "demo-emp-4": {
      uid: "demo-emp-4",
      name: "Neha Verma",
      email: "neha.verma@demo.local",
      role: "employee",
      approval: "pending",
      teamId: "",
      emailVerified: true
    },
    "demo-admin": {
      uid: "demo-admin",
      name: "Vikram Rathore (Alpha Lead)",
      email: "admin@demo.local",
      role: "admin",
      approval: "approved",
      teamId: "alpha",
      emailVerified: true
    },
    "demo-admin-beta": {
      uid: "demo-admin-beta",
      name: "Sanya Malhotra (Beta Lead)",
      email: "beta.admin@demo.local",
      role: "admin",
      approval: "approved",
      teamId: "beta",
      emailVerified: true
    },
    "demo-superadmin": {
      uid: "demo-superadmin",
      name: "Director Devendra Sen",
      email: "superadmin@demo.local",
      role: "superadmin",
      approval: "approved",
      teamId: "",
      emailVerified: true
    }
  },
  bulletins: [
    {
      id: "b1",
      title: "Zero-Trust Key Rotation Schedule",
      message: "All team operators must rotate SSH and API hardware tokens before Friday 18:00 IST.",
      scope: "company",
      teamId: "",
      sender: "Director Devendra Sen",
      createdAtStr: "2026-12-15 09:30"
    },
    {
      id: "b2",
      title: "Alpha Team Shift Verification Protocol",
      message: "Submit voluntary GPS check-in or timestamped workstation photo prior to shift handover.",
      scope: "team",
      teamId: "alpha",
      sender: "Vikram Rathore (Alpha Lead)",
      createdAtStr: "2026-12-16 08:15"
    },
    {
      id: "b3",
      title: "Beta Cloud Perimeter Drill",
      message: "Beta team members: verify IAM bastion logs before 16:00.",
      scope: "team",
      teamId: "beta",
      sender: "Sanya Malhotra (Beta Lead)",
      createdAtStr: "2026-12-16 10:00"
    }
  ],
  tasks: [
    {
      id: "t1",
      title: "Audit firewall egress rules on Alpha gateway",
      teamId: "alpha",
      assignedTo: "demo-employee",
      assigneeName: "Aarav Sharma",
      priority: "high",
      dueDate: "2026-12-18",
      status: "open",
      assignedBy: "Vikram Rathore (Alpha Lead)"
    },
    {
      id: "t2",
      title: "Submit daily identity & location verification",
      teamId: "alpha",
      assignedTo: "TEAM",
      assigneeName: "Entire Team Alpha",
      priority: "normal",
      dueDate: "2026-12-17",
      status: "in_progress",
      assignedBy: "Vikram Rathore (Alpha Lead)"
    },
    {
      id: "t3",
      title: "Patch Kubernetes ingress TLS certificates",
      teamId: "beta",
      assignedTo: "demo-emp-3",
      assigneeName: "Kabir Mehta",
      priority: "critical",
      dueDate: "2026-12-17",
      status: "open",
      assignedBy: "Sanya Malhotra (Beta Lead)"
    }
  ],
  locationCheckins: [
    {
      id: "loc1",
      uid: "demo-employee",
      name: "Aarav Sharma",
      email: "employee@demo.local",
      teamId: "alpha",
      latitude: 30.2512,
      longitude: 77.0468,
      accuracyMeters: 18,
      consentGranted: true,
      createdAtStr: "2026-12-16 09:05:12"
    },
    {
      id: "loc2",
      uid: "demo-emp-3",
      name: "Kabir Mehta",
      email: "kabir.mehta@demo.local",
      teamId: "beta",
      latitude: 28.6139,
      longitude: 77.2090,
      accuracyMeters: 24,
      consentGranted: true,
      createdAtStr: "2026-12-16 10:12:44"
    }
  ],
  verifications: [
    {
      id: "ver1",
      uid: "demo-employee",
      name: "Aarav Sharma",
      teamId: "alpha",
      type: "photo",
      claimedTime: "2026-12-15T17:40",
      serverUploadTime: "2026-12-15 17:41:08",
      note: "SOC Desk Terminal #04",
      imageUrl: "",
      status: "approved",
      reviewedBy: "Vikram Rathore (Alpha Lead)"
    }
  ],
  videoMessages: [],
  securityLogs: [
    {
      id: "log1",
      time: "2026-12-16T08:15:00.000Z",
      category: "Bulletin",
      actor: "admin@demo.local",
      role: "admin",
      teamId: "alpha",
      details: "Published team bulletin: Alpha Team Shift Verification Protocol",
      status: "SUCCESS"
    },
    {
      id: "log2",
      time: "2026-12-16T09:05:12.000Z",
      category: "Location Verification",
      actor: "employee@demo.local",
      role: "employee",
      teamId: "alpha",
      details: "Submitted voluntary one-time GPS check-in (30.2512, 77.0468)",
      status: "SUCCESS"
    },
    {
      id: "log3",
      time: "2026-12-16T10:12:44.000Z",
      category: "Location Verification",
      actor: "kabir.mehta@demo.local",
      role: "employee",
      teamId: "beta",
      details: "Submitted voluntary one-time GPS check-in (28.6139, 77.2090)",
      status: "SUCCESS"
    }
  ]
};

function getDemoDB() {
  const raw = localStorage.getItem("cd2_demo_db");
  if (!raw) {
    localStorage.setItem("cd2_demo_db", JSON.stringify(DEFAULT_DEMO_STATE));
    return JSON.parse(JSON.stringify(DEFAULT_DEMO_STATE));
  }
  return JSON.parse(raw);
}

function saveDemoDB(state) {
  localStorage.setItem("cd2_demo_db", JSON.stringify(state));
}

function escapeHtml(str) {
  return String(str ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function toast(msg) {
  const t = $("toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(window._toastTimer);
  window._toastTimer = setTimeout(() => t.classList.remove("show"), 3400);
}

function showView(id) {
  views.forEach((v) => $(v).classList.toggle("active", v === id));
}

function getRole() {
  return profile?.role || "employee";
}
function isEmployee() {
  return getRole() === "employee";
}
function isAdmin() {
  return getRole() === "admin";
}
function isSuperAdmin() {
  return getRole() === "superadmin";
}

function getTeamName(teamId, teamsList = []) {
  if (!teamId) return "Unassigned";
  const found = teamsList.find((t) => t.id === teamId);
  return found ? found.name : teamId.toUpperCase();
}

/* ============================================================================
   1. THEME PERSISTENCE (5 THEMES IN LOCALSTORAGE)
   ============================================================================ */
function initTheme() {
  const saved = localStorage.getItem("cd2_theme") || "fire";
  document.body.dataset.theme = saved;
  if ($("themeSelect")) $("themeSelect").value = saved;
}

$("themeSelect").onchange = (e) => {
  const val = e.target.value;
  document.body.dataset.theme = val;
  localStorage.setItem("cd2_theme", val);
  toast(`Theme switched to ${val.toUpperCase()}`);
};

/* ============================================================================
   2. FIREBASE INITIALIZATION
   ============================================================================ */
function initFirebase() {
  try {
    const cfg = window.FIREBASE_CONFIG;
    if (!cfg || !cfg.apiKey || cfg.apiKey.startsWith("PASTE_") || typeof firebase === "undefined") {
      $("envStatusText").textContent = "DEMO READY";
      return false;
    }
    if (!firebase.apps.length) {
      firebase.initializeApp(cfg);
    }
    auth = firebase.auth();
    db = firebase.firestore();
    storage = firebase.storage ? firebase.storage() : null;
    liveReady = true;
    $("envStatusText").textContent = "FIREBASE READY";

    auth.onAuthStateChanged(async (user) => {
      if (mode !== "live") return;
      if (!user) {
        currentUser = null;
        profile = null;
        return;
      }
      currentUser = user;
      try {
        await user.reload();
        const snap = await db.collection("employees").doc(user.uid).get();
        if (!snap.exists) return;
        const data = snap.data();
        if (!user.emailVerified || data.approval !== "approved") return;
        profile = {
          uid: user.uid,
          ...data,
          email: user.email,
          emailVerified: user.emailVerified
        };
        await enterDashboard();
      } catch (err) {
        console.error("Auth state sync error:", err);
      }
    });
    return true;
  } catch (err) {
    console.error("Firebase init failed:", err);
    return false;
  }
}

/* ============================================================================
   3. SECURITY AUDIT LOGGING
   ============================================================================ */
async function logEvent(category, details, status = "SUCCESS", explicitTeamId = null) {
  const entry = {
    time: new Date().toISOString(),
    category,
    actor: profile?.email || currentUser?.email || "anonymous",
    role: profile?.role || "guest",
    teamId: explicitTeamId !== null ? explicitTeamId : (profile?.teamId || ""),
    details,
    status
  };

  if (mode === "demo") {
    const state = getDemoDB();
    state.securityLogs.unshift({ id: "log_" + Date.now(), ...entry });
    state.securityLogs = state.securityLogs.slice(0, 250);
    saveDemoDB(state);
  } else if (db && currentUser) {
    try {
      await db.collection("securityLogs").add({
        ...entry,
        uid: currentUser.uid,
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
      });
    } catch (e) {
      console.warn("Could not write audit log:", e.message);
    }
  }
}

/* ============================================================================
   4. NAVIGATION & AUTHENTICATION FLOWS
   ============================================================================ */
function enterAuth(targetMode) {
  mode = targetMode;
  $("authModeLabel").textContent = mode === "demo" ? "ENVIRONMENT 01 • DEMO SANDBOX" : "ENVIRONMENT 02 • LIVE FIREBASE";
  $("authHeading").innerHTML =
    mode === "demo"
      ? "Explore<br><span class='gradient-text'>Demo Workspace.</span>"
      : "Authenticate<br><span class='gradient-text'>to Cyber Deck.</span>";
  $("authMessage").textContent = "";
  $("signInForm").classList.remove("hidden");
  $("signUpForm").classList.add("hidden");
  $("signInTab").classList.add("active");
  $("signUpTab").classList.remove("active");
  $("signUpTab").classList.toggle("hidden", mode === "demo");
  $("demoQuickPills").classList.toggle("hidden", mode !== "demo");
  $("resendVerify").classList.add("hidden");

  if (mode === "live" && !liveReady) {
    $("authMessage").textContent = "Firebase SDK did not initialize. Check internet connection or firebase-config.js.";
  }
  showView("authView");
}

$("demoEnter").onclick = () => enterAuth("demo");
$("liveEnter").onclick = () => enterAuth("live");

document.querySelectorAll("[data-back]").forEach((btn) => {
  btn.onclick = () => {
    cleanupAllMedia();
    showView("homeView");
  };
});

$("brandHome").onclick = (e) => {
  e.preventDefault();
  cleanupAllMedia();
  showView("homeView");
};

document.querySelectorAll("[data-demofill]").forEach((btn) => {
  btn.onclick = () => {
    $("loginEmail").value = btn.dataset.demofill;
    $("loginPassword").value = "demo1234";
  };
});

$("signInTab").onclick = () => {
  $("signInForm").classList.remove("hidden");
  $("signUpForm").classList.add("hidden");
  $("signInTab").classList.add("active");
  $("signUpTab").classList.remove("active");
  $("authMessage").textContent = "";
};

$("signUpTab").onclick = () => {
  $("signUpForm").classList.remove("hidden");
  $("signInForm").classList.add("hidden");
  $("signUpTab").classList.add("active");
  $("signInTab").classList.remove("active");
  $("authMessage").textContent = "";
};

$("signInForm").onsubmit = async (e) => {
  e.preventDefault();
  const identifier = $("loginEmail").value.trim().toLowerCase();
  const password = $("loginPassword").value;

  if (mode === "demo") {
    const state = getDemoDB();
    const demoKeyMap = {
      employee: "demo-employee",
      "employee@demo.local": "demo-employee",
      admin: "demo-admin",
      "admin@demo.local": "demo-admin",
      "beta.admin@demo.local": "demo-admin-beta",
      superadmin: "demo-superadmin",
      "superadmin@demo.local": "demo-superadmin"
    };
    const uid = demoKeyMap[identifier];
    if (password !== "demo1234" || !uid || !state.employees[uid]) {
      $("authMessage").textContent = "Invalid demo credentials. Use employee, admin, or superadmin with password demo1234.";
      return;
    }
    profile = { ...state.employees[uid] };
    currentUser = { uid: profile.uid, email: profile.email };
    await logEvent("Authentication", `Signed in to Demo Sandbox as ${profile.role.toUpperCase()}`, "SUCCESS");
    await enterDashboard();
    return;
  }

  // LIVE FIREBASE SIGN IN
  if (!liveReady) {
    $("authMessage").textContent = "Firebase is not initialized. Check your network and firebase-config.js.";
    return;
  }

  try {
    $("authMessage").textContent = "Verifying credentials...";
    const cred = await auth.signInWithEmailAndPassword(identifier, password);
    currentUser = cred.user;
    await currentUser.reload();

    if (!currentUser.emailVerified) {
      $("authMessage").textContent = "Email address not verified yet. Please click the verification link sent to your inbox.";
      $("resendVerify").classList.remove("hidden");
      return;
    }

    const snap = await db.collection("employees").doc(currentUser.uid).get();
    if (!snap.exists) {
      $("authMessage").textContent = "Employee profile record missing in Firestore. Contact Super Admin.";
      await auth.signOut();
      return;
    }

    const data = snap.data();
    if (data.approval !== "approved") {
      $("authMessage").textContent = `Account status is "${(data.approval || "pending").toUpperCase()}". An Admin or Super Admin must approve your account before access is granted.`;
      await auth.signOut();
      return;
    }

    profile = {
      uid: currentUser.uid,
      ...data,
      email: currentUser.email,
      emailVerified: currentUser.emailVerified
    };

    await logEvent("Authentication", `Live Firebase sign-in verified (${profile.role.toUpperCase()})`, "SUCCESS");
    await enterDashboard();
  } catch (err) {
    $("authMessage").textContent = err.message;
  }
};

// PUBLIC REGISTRATION: STRICTLY CREATES EMPLOYEE + PENDING
$("signUpForm").onsubmit = async (e) => {
  e.preventDefault();
  if (!liveReady) {
    $("authMessage").textContent = "Firebase is not initialized.";
    return;
  }
  const name = $("signupName").value.trim();
  const email = $("signupEmail").value.trim();
  const password = $("signupPassword").value;

  try {
    $("authMessage").textContent = "Creating Employee account...";
    const cred = await auth.createUserWithEmailAndPassword(email, password);
    await cred.user.updateProfile({ displayName: name });

    // Strictly enforce employee role & pending status (validated by firestore.rules)
    await db.collection("employees").doc(cred.user.uid).set({
      uid: cred.user.uid,
      name,
      email,
      role: "employee",
      approval: "pending",
      teamId: "",
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    });

    await cred.user.sendEmailVerification();
    await db.collection("securityLogs").add({
      uid: cred.user.uid,
      time: new Date().toISOString(),
      category: "Authentication",
      actor: email,
      role: "employee",
      teamId: "",
      details: "New employee self-registered (Pending verification & approval)",
      status: "INFO",
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    });

    await auth.signOut();
    $("authMessage").textContent = "Registration complete! Verification email sent. After verifying your email, wait for a Team Admin or Super Admin to approve your account.";
  } catch (err) {
    $("authMessage").textContent = err.message;
  }
};

$("resendVerify").onclick = async () => {
  try {
    if (auth && auth.currentUser) {
      await auth.currentUser.sendEmailVerification();
      $("authMessage").textContent = "Verification email re-sent. Check your inbox and spam folder.";
    } else {
      $("authMessage").textContent = "Sign in again to trigger a fresh verification email.";
    }
  } catch (err) {
    $("authMessage").textContent = err.message;
  }
};

$("logoutBtn").onclick = async () => {
  await logEvent("Authentication", `User signed out (${getRole().toUpperCase()})`, "INFO");
  cleanupAllMedia();
  if (mode === "live" && auth) {
    await auth.signOut();
  }
  currentUser = null;
  profile = null;
  showView("homeView");
  toast("Session terminated securely.");
};

/* ============================================================================
   5. DATA LAYER (UNIFIED DEMO + LIVE FIRESTORE QUERIES WITH ROLE SCOPING)
   ============================================================================ */
async function fetchTeams() {
  if (mode === "demo") {
    return getDemoDB().teams;
  }
  const snap = await db.collection("teams").get();
  if (snap.empty && isSuperAdmin()) {
    // Seed initial 4 teams if Super Admin opens an empty live project
    const seeds = [
      { id: "alpha", name: "Alpha", sector: "SOC & Threat Defense", adminUid: "" },
      { id: "beta", name: "Beta", sector: "Cloud & Infrastructure Security", adminUid: "" },
      { id: "gamma", name: "Gamma", sector: "Identity & Access Governance", adminUid: "" },
      { id: "delta", name: "Delta", sector: "Incident Response & Forensics", adminUid: "" }
    ];
    for (const t of seeds) {
      await db.collection("teams").doc(t.id).set(t);
    }
    return seeds;
  }
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

async function fetchEmployeesScoped() {
  if (mode === "demo") {
    const all = Object.values(getDemoDB().employees);
    if (isSuperAdmin()) return all;
    if (isAdmin()) {
      // Admin sees ONLY their own team + unassigned pending employees for onboarding
      return all.filter((u) => u.teamId === profile.teamId || (!u.teamId && u.role === "employee"));
    }
    // Employee sees own profile + basic teammate names for WebRTC calling
    return all.filter((u) => u.uid === profile.uid || (u.teamId && u.teamId === profile.teamId && u.approval === "approved"));
  }

  // Live Firestore queries aligned with firestore.rules
  if (isSuperAdmin()) {
    const snap = await db.collection("employees").get();
    return snap.docs.map((d) => ({ uid: d.id, ...d.data() }));
  }
  if (isAdmin()) {
    if (!profile.teamId) return [profile];
    const [teamSnap, unassignedSnap] = await Promise.all([
      db.collection("employees").where("teamId", "==", profile.teamId).get(),
      db.collection("employees").where("teamId", "==", "").get()
    ]);
    const map = new Map();
    teamSnap.docs.forEach((d) => map.set(d.id, { uid: d.id, ...d.data() }));
    unassignedSnap.docs.forEach((d) => map.set(d.id, { uid: d.id, ...d.data() }));
    return Array.from(map.values());
  }
  // Employee: fetch own profile + approved teammates in same team for call selector
  if (!profile.teamId) return [profile];
  const snap = await db.collection("employees").where("teamId", "==", profile.teamId).get();
  return snap.docs.map((d) => ({ uid: d.id, ...d.data() }));
}

async function fetchBulletinsScoped() {
  if (mode === "demo") {
    const all = getDemoDB().bulletins;
    if (isSuperAdmin()) return all;
    return all.filter((b) => b.scope === "company" || (profile.teamId && b.teamId === profile.teamId));
  }
  const snap = await db.collection("bulletins").orderBy("createdAt", "desc").limit(50).get().catch(() => null);
  const all = snap ? snap.docs.map((d) => ({ id: d.id, ...d.data() })) : [];
  if (isSuperAdmin()) return all;
  return all.filter((b) => b.scope === "company" || (profile.teamId && b.teamId === profile.teamId));
}

async function fetchTasksScoped() {
  if (mode === "demo") {
    const all = getDemoDB().tasks;
    if (isSuperAdmin()) return all;
    if (isAdmin()) return all.filter((t) => t.teamId === profile.teamId);
    return all.filter((t) => t.assignedTo === profile.uid || (t.assignedTo === "TEAM" && t.teamId === profile.teamId));
  }
  let q = db.collection("tasks");
  if (!isSuperAdmin() && profile.teamId) {
    q = q.where("teamId", "==", profile.teamId);
  }
  const snap = await q.get().catch(() => null);
  const list = snap ? snap.docs.map((d) => ({ id: d.id, ...d.data() })) : [];
  if (isEmployee()) {
    return list.filter((t) => t.assignedTo === profile.uid || t.assignedTo === "TEAM");
  }
  return list;
}

async function fetchLocationsScoped() {
  if (isEmployee()) return []; // Employees never access organisation/team location dashboard
  if (mode === "demo") {
    const all = getDemoDB().locationCheckins;
    if (isSuperAdmin()) return all;
    return all.filter((c) => c.teamId === profile.teamId);
  }
  let q = db.collection("locationCheckins");
  if (isAdmin()) {
    if (!profile.teamId) return [];
    q = q.where("teamId", "==", profile.teamId);
  }
  const snap = await q.get().catch(() => null);
  return snap ? snap.docs.map((d) => ({ id: d.id, ...d.data() })) : [];
}

async function fetchVerificationsScoped() {
  if (mode === "demo") {
    const all = getDemoDB().verifications;
    if (isSuperAdmin()) return all;
    if (isAdmin()) return all.filter((v) => v.teamId === profile.teamId);
    return all.filter((v) => v.uid === profile.uid);
  }
  let q = db.collection("verifications");
  if (isEmployee()) {
    q = q.where("uid", "==", profile.uid);
  } else if (isAdmin()) {
    if (!profile.teamId) return [];
    q = q.where("teamId", "==", profile.teamId);
  }
  const snap = await q.get().catch(() => null);
  return snap ? snap.docs.map((d) => ({ id: d.id, ...d.data() })) : [];
}

async function fetchLogsScoped() {
  if (mode === "demo") {
    const all = getDemoDB().securityLogs;
    if (isSuperAdmin()) return all;
    if (isAdmin()) return all.filter((l) => l.teamId === profile.teamId || l.actor === profile.email);
    return all.filter((l) => l.actor === profile.email);
  }
  let q = db.collection("securityLogs");
  if (isEmployee()) {
    q = q.where("uid", "==", profile.uid);
  } else if (isAdmin()) {
    if (!profile.teamId) return [];
    q = q.where("teamId", "==", profile.teamId);
  }
  const snap = await q.limit(150).get().catch(() => null);
  const rows = snap ? snap.docs.map((d) => ({ id: d.id, ...d.data() })) : [];
  return rows.sort((a, b) => (b.time || "").localeCompare(a.time || ""));
}

/* ============================================================================
   6. ROLE-SPECIFIC DASHBOARD BUILDER
   ============================================================================ */
const ROLE_NAV_CONFIG = {
  employee: [
    { id: "overview", label: "My Command Overview" },
    { id: "verify", label: "GPS & Photo Verification" },
    { id: "comms", label: "Video Messages & Live Call" },
    { id: "bulletins", label: "Company & Team Bulletins" },
    { id: "tasks", label: "My Assigned Tasks" },
    { id: "logs", label: "My Activity History" }
  ],
  admin: [
    { id: "overview", label: "Team Lead Overview" },
    { id: "team-admin", label: "My Team & Evidence Reviews" },
    { id: "locations", label: "Team GPS Check-Ins (Map)" },
    { id: "comms", label: "Team Video & Live Calls" },
    { id: "bulletins", label: "Team Bulletins" },
    { id: "tasks", label: "Team Task Management" },
    { id: "logs", label: "Team Security Logs" }
  ],
  superadmin: [
    { id: "overview", label: "Organisation Overview" },
    { id: "org-control", label: "Teams, Admins & Employees" },
    { id: "locations", label: "Global GPS Oversight (Map)" },
    { id: "bulletins", label: "Company-Wide Bulletins" },
    { id: "tasks", label: "Cross-Team Tasks" },
    { id: "comms", label: "Executive Video & Calls" },
    { id: "logs", label: "Organisation SIEM Logs" }
  ]
};

async function enterDashboard() {
  showView("dashboardView");
  $("sessionModeBadge").textContent = mode === "demo" ? "DEMO SANDBOX" : "LIVE FIREBASE";

  const teams = await fetchTeams();
  const teamLabel = isSuperAdmin()
    ? "Organisation-Wide"
    : getTeamName(profile.teamId, teams);

  // Sidebar identity card
  const initials = (profile.name || "U")
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  $("userAvatarInitials").textContent = initials;
  $("sidebarUserName").textContent = profile.name || profile.email;
  $("roleBadge").textContent = getRole().toUpperCase();
  $("sidebarTeamTag").textContent = isSuperAdmin() ? "Scope: All Teams" : `Team: ${teamLabel}`;

  // Build role-distinct sidebar navigation
  const navItems = ROLE_NAV_CONFIG[getRole()] || ROLE_NAV_CONFIG.employee;
  const navBox = $("dashNav");
  navBox.innerHTML = "";
  navItems.forEach((item, idx) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "nav-btn" + (idx === 0 ? " active" : "");
    btn.dataset.panel = item.id;
    btn.textContent = item.label;
    btn.onclick = () => switchPanel(item.id);
    navBox.appendChild(btn);
  });

  // Role-distinct headings & visibility toggles
  if (isEmployee()) {
    $("navScopeLabel").textContent = "EMPLOYEE CLEARANCE";
    $("dashRoleEyebrow").textContent = "EMPLOYEE SECURITY PORTAL";
    $("dashHeading").innerHTML = `Operator <span class="gradient-text">Deck.</span>`;
    $("dashSubtitle").textContent = "Submit voluntary location or photo verification, manage assigned tasks, and connect with your team.";
  } else if (isAdmin()) {
    $("navScopeLabel").textContent = `ADMIN • TEAM ${teamLabel.toUpperCase()}`;
    $("dashRoleEyebrow").textContent = `SINGLE-TEAM COMMAND • TEAM ${teamLabel.toUpperCase()}`;
    $("dashHeading").innerHTML = `Team <span class="gradient-text">Command.</span>`;
    $("dashSubtitle").textContent = `Isolated governance for Team ${teamLabel}. Approve members, review evidence, and monitor team check-ins.`;
  } else {
    $("navScopeLabel").textContent = "SUPER ADMIN • ORG CONTROL";
    $("dashRoleEyebrow").textContent = "ORGANISATION SECURITY COMMAND";
    $("dashHeading").innerHTML = `Global <span class="gradient-text">Control.</span>`;
    $("dashSubtitle").textContent = "Full multi-team architecture, Admin role provisioning, organisation-wide GPS oversight, and SIEM audit reporting.";
  }

  document.querySelectorAll(".admin-or-super").forEach((el) => {
    el.classList.toggle("hidden", isEmployee());
  });
  document.querySelectorAll(".super-only").forEach((el) => {
    el.classList.toggle("hidden", !isSuperAdmin());
  });

  // Populate profile card
  $("profileName").textContent = profile.name || "—";
  $("profileEmail").textContent = profile.email || "—";
  $("profileRole").textContent = getRole().toUpperCase();
  $("profileTeam").textContent = teamLabel;
  $("profileVerified").textContent = profile.emailVerified ? "Verified" : "Unverified";
  $("profileApproval").textContent = (profile.approval || "approved").toUpperCase();
  $("editDisplayName").value = profile.name || "";

  // Set default claimed photo datetime input to current local ISO minute
  const nowLocal = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  if ($("claimedPhotoTime") && !$("claimedPhotoTime").value) {
    $("claimedPhotoTime").value = nowLocal;
  }

  switchPanel("overview");
  await refreshAllWorkspaceData();
  startIncomingCallListener();
}

function switchPanel(panelId) {
  // Enforce hard UI guard in addition to Firestore Rules
  if (panelId === "locations" && isEmployee()) {
    toast("Access Denied: Location oversight is restricted to Admin and Super Admin.");
    return;
  }
  if (panelId === "team-admin" && !isAdmin() && !isSuperAdmin()) {
    toast("Access Denied: Team administration requires Admin clearance.");
    return;
  }
  if (panelId === "org-control" && !isSuperAdmin()) {
    toast("Access Denied: Organisation control requires Super Admin clearance.");
    return;
  }

  document.querySelectorAll(".dash-panel").forEach((p) => {
    p.classList.toggle("active", p.id === "panel-" + panelId);
  });
  document.querySelectorAll(".nav-btn").forEach((b) => {
    b.classList.toggle("active", b.dataset.panel === panelId);
  });

  if (panelId === "locations") {
    renderLocationsAndMap();
  }
}

document.querySelectorAll("[data-goto]").forEach((btn) => {
  btn.onclick = () => switchPanel(btn.dataset.goto);
});

$("refreshWorkspaceBtn").onclick = async () => {
  await refreshAllWorkspaceData();
  toast("Workspace synchronized.");
};

async function refreshAllWorkspaceData() {
  const [teams, employees, bulletins, tasks, locations, verifications, logs] = await Promise.all([
    fetchTeams(),
    fetchEmployeesScoped(),
    fetchBulletinsScoped(),
    fetchTasksScoped(),
    fetchLocationsScoped(),
    fetchVerificationsScoped(),
    fetchLogsScoped()
  ]);

  renderRoleKPIs({ teams, employees, bulletins, tasks, locations, verifications, logs });
  renderQuickActions();
  renderOverviewPreviews(bulletins, logs);
  renderBulletins(bulletins, teams);
  renderTasks(tasks, teams, employees);
  renderMyVerifications(verifications);
  renderCallPeerOptions(employees);
  renderVideoMessagesList(teams);
  renderLogsTable(logs, teams);

  if (isAdmin() || isSuperAdmin()) {
    renderAdminTeamPanel(employees, verifications, teams);
  }
  if (isSuperAdmin()) {
    renderSuperAdminPanel(teams, employees);
  }
}

function renderRoleKPIs({ teams, employees, tasks, locations, verifications, logs }) {
  const grid = $("statGrid");
  grid.innerHTML = "";

  const addCard = (label, value, sub) => {
    const div = document.createElement("div");
    div.className = "stat-card";
    div.innerHTML = `<small>${escapeHtml(label)}</small><strong>${escapeHtml(value)}</strong><span>${escapeHtml(sub)}</span>`;
    grid.appendChild(div);
  };

  if (isEmployee()) {
    const openTasks = tasks.filter((t) => t.status !== "done").length;
    addCard("CLEARANCE STATUS", "APPROVED", "Email verified & active");
    addCard("ASSIGNED TEAM", getTeamName(profile.teamId, teams).toUpperCase(), "Isolated team workspace");
    addCard("PENDING TASKS", String(openTasks), `${tasks.length} total assigned`);
    addCard("MY SUBMISSIONS", String(verifications.length), "Photo / evidence uploads");
  } else if (isAdmin()) {
    const teamMembers = employees.filter((e) => e.teamId === profile.teamId);
    const pendingApprovals = teamMembers.filter((e) => e.approval === "pending").length;
    addCard("MANAGED TEAM", getTeamName(profile.teamId, teams).toUpperCase(), "Single-team authority");
    addCard("TEAM ROSTER", String(teamMembers.length), `${pendingApprovals} pending approval`);
    addCard("TEAM GPS CHECK-INS", String(locations.length), "Voluntary submissions");
    addCard("EVIDENCE QUEUE", String(verifications.filter((v) => v.status === "pending").length), "Awaiting team review");
  } else {
    const adminCount = employees.filter((e) => e.role === "admin").length;
    addCard("ACTIVE TEAMS", String(teams.length), "Dynamic org structure");
    addCard("TOTAL PERSONNEL", String(employees.length), `${adminCount} Team Admins active`);
    addCard("ORG GPS RECORDS", String(locations.length), "Across all teams");
    addCard("AUDIT EVENTS", String(logs.length), "SIEM security trail");
  }
}

function renderQuickActions() {
  const box = $("quickActionsList");
  box.innerHTML = "";
  const actions = isEmployee()
    ? [
        { label: "SUBMIT VOLUNTARY GPS / PHOTO CHECK-IN", panel: "verify", primary: true },
        { label: "OPEN VIDEO MESSAGES & WEBRTC CALL", panel: "comms", primary: false },
        { label: "VIEW MY ASSIGNED TASKS", panel: "tasks", primary: false }
      ]
    : isAdmin()
    ? [
        { label: "MANAGE MY TEAM & REVIEW EVIDENCE", panel: "team-admin", primary: true },
        { label: "OPEN TEAM GOOGLE MAPS OVERSIGHT", panel: "locations", primary: false },
        { label: "PUBLISH TEAM BULLETIN OR TASK", panel: "bulletins", primary: false }
      ]
    : [
        { label: "MANAGE TEAMS, ADMINS & ROLES", panel: "org-control", primary: true },
        { label: "ORGANISATION GPS MAP OVERSIGHT", panel: "locations", primary: false },
        { label: "EXPORT ORGANISATION SECURITY LOGS", panel: "logs", primary: false }
      ];

  actions.forEach((a) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = a.primary ? "btn btn-primary full" : "btn btn-ghost full";
    btn.textContent = a.label;
    btn.onclick = () => switchPanel(a.panel);
    box.appendChild(btn);
  });
}

function renderOverviewPreviews(bulletins, logs) {
  const bBox = $("overviewBulletins");
  bBox.innerHTML = "";
  bulletins.slice(0, 3).forEach((b) => {
    const div = document.createElement("div");
    div.className = "item";
    div.innerHTML = `<div><b>${escapeHtml(b.title || "Notice")}</b><small>${escapeHtml(b.message)}</small></div>
      <span class="badge accent">${b.scope === "company" ? "ORG" : (b.teamId || "TEAM").toUpperCase()}</span>`;
    bBox.appendChild(div);
  });
  if (!bulletins.length) bBox.innerHTML = `<p class="muted">No active bulletins.</p>`;

  const lBox = $("overviewLogs");
  lBox.innerHTML = "";
  logs.slice(0, 3).forEach((l) => {
    const div = document.createElement("div");
    div.className = "item";
    div.innerHTML = `<div><b>${escapeHtml(l.category)}</b><small>${escapeHtml(l.details)}</small></div>
      <span class="badge good">${escapeHtml(l.status || "INFO")}</span>`;
    lBox.appendChild(div);
  });
  if (!logs.length) lBox.innerHTML = `<p class="muted">No activity recorded yet.</p>`;
}

// Profile display name update
$("profileUpdateForm").onsubmit = async (e) => {
  e.preventDefault();
  const newName = $("editDisplayName").value.trim();
  if (!newName) return;

  if (mode === "demo") {
    const state = getDemoDB();
    if (state.employees[profile.uid]) {
      state.employees[profile.uid].name = newName;
      saveDemoDB(state);
    }
  } else if (db && currentUser) {
    await db.collection("employees").doc(currentUser.uid).update({ name: newName });
    await currentUser.updateProfile({ displayName: newName });
  }

  profile.name = newName;
  $("sidebarUserName").textContent = newName;
  $("profileName").textContent = newName;
  await logEvent("Access Control", `Updated display name to "${newName}"`, "SUCCESS");
  toast("Profile name updated.");
};

/* ============================================================================
   7. VOLUNTARY ONE-TIME GPS CHECK-IN & PHOTO VERIFICATION ALTERNATIVE
   ============================================================================ */
$("captureLocation").onclick = () => {
  if (!$("gpsConsentCheck").checked) {
    toast("Please check the voluntary consent box before sharing GPS location.");
    return;
  }
  if (!navigator.geolocation) {
    $("locationOutput").textContent = "Geolocation API is not supported in this browser.";
    return;
  }
  if (!profile.teamId && !isSuperAdmin()) {
    toast("You must be assigned to a team before submitting a team check-in.");
    return;
  }

  $("locationOutput").textContent = "Requesting explicit browser location permission...";
  navigator.geolocation.getCurrentPosition(
    async (pos) => {
      const nowIso = new Date().toISOString();
      const record = {
        uid: profile.uid,
        name: profile.name,
        email: profile.email,
        teamId: profile.teamId || "org-hq",
        latitude: Number(pos.coords.latitude.toFixed(6)),
        longitude: Number(pos.coords.longitude.toFixed(6)),
        accuracyMeters: Math.round(pos.coords.accuracy),
        consentGranted: true,
        createdAtStr: new Date().toLocaleString()
      };

      $("locationOutput").textContent = JSON.stringify(
        {
          status: "SUBMITTED_WITH_CONSENT",
          latitude: record.latitude,
          longitude: record.longitude,
          accuracyMeters: record.accuracyMeters,
          timestamp: nowIso
        },
        null,
        2
      );

      if (mode === "demo") {
        const state = getDemoDB();
        state.locationCheckins.unshift({ id: "loc_" + Date.now(), ...record });
        saveDemoDB(state);
      } else if (db && currentUser) {
        await db.collection("locationCheckins").add({
          ...record,
          createdAt: firebase.firestore.FieldValue.serverTimestamp()
        });
      }

      await logEvent(
        "Location Verification",
        `Voluntary one-time GPS check-in (${record.latitude}, ${record.longitude})`,
        "SUCCESS"
      );
      toast("One-time GPS check-in submitted securely.");
      await refreshAllWorkspaceData();
    },
    (err) => {
      $("locationOutput").textContent = `Location permission denied or unavailable: ${err.message}\nYou may use Option B (Photo Verification) instead.`;
    },
    { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 }
  );
};

// Camera capture or file upload for Photo Verification
$("startCamera").onclick = async () => {
  try {
    photoCameraStream = await navigator.mediaDevices.getUserMedia({ video: true });
    $("cameraVideo").srcObject = photoCameraStream;
    $("cameraVideo").classList.remove("hidden");
    $("takeSnapshot").disabled = false;
    $("cameraMessage").textContent = "Camera active. Frame your verification photo and click Capture Frame.";
  } catch (err) {
    $("cameraMessage").textContent = `Camera unavailable (${err.message}). You can upload an image file instead.`;
  }
};

$("takeSnapshot").onclick = () => {
  const video = $("cameraVideo");
  const canvas = $("cameraCanvas");
  if (!video.videoWidth) return;
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  canvas.getContext("2d").drawImage(video, 0, 0);
  pendingPhotoDataUrl = canvas.toDataURL("image/jpeg", 0.8);
  $("facePreview").src = pendingPhotoDataUrl;
  $("facePreview").classList.remove("hidden");
  $("cameraMessage").textContent = "Frame captured. Verify claimed date/time below and submit.";
  stopPhotoCamera();
};

$("photoFileInput").onchange = (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  if (file.size > 7 * 1024 * 1024) {
    toast("Image exceeds 7 MB limit.");
    return;
  }
  const reader = new FileReader();
  reader.onload = () => {
    pendingPhotoDataUrl = reader.result;
    $("facePreview").src = pendingPhotoDataUrl;
    $("facePreview").classList.remove("hidden");
    $("cameraMessage").textContent = `Loaded image "${file.name}". Ready to submit.`;
    stopPhotoCamera();
  };
  reader.readAsDataURL(file);
};

function stopPhotoCamera() {
  if (photoCameraStream) {
    photoCameraStream.getTracks().forEach((t) => t.stop());
    photoCameraStream = null;
  }
  if ($("cameraVideo")) {
    $("cameraVideo").srcObject = null;
    $("cameraVideo").classList.add("hidden");
    $("takeSnapshot").disabled = true;
  }
}

$("photoVerifyForm").onsubmit = async (e) => {
  e.preventDefault();
  if (!pendingPhotoDataUrl) {
    toast("Please capture a camera frame or upload an image file first.");
    return;
  }
  if (!profile.teamId && !isSuperAdmin()) {
    toast("You must be assigned to a team before submitting photo evidence.");
    return;
  }

  const claimedTime = $("claimedPhotoTime").value;
  const note = $("photoNote").value.trim();
  const serverUploadTime = new Date().toLocaleString();
  const teamId = profile.teamId || "org-hq";

  try {
    $("submitPhotoEvidenceBtn").disabled = true;
    let imageUrl = pendingPhotoDataUrl;

    if (mode === "live" && storage && currentUser) {
      // Upload blob to Firebase Storage path validated by storage.rules
      const res = await fetch(pendingPhotoDataUrl);
      const blob = await res.blob();
      const fileRef = storage.ref(`verifications/${teamId}/${currentUser.uid}/photo_${Date.now()}.jpg`);
      await fileRef.put(blob, { contentType: "image/jpeg" });
      imageUrl = await fileRef.getDownloadURL();
    }

    const evidenceDoc = {
      uid: profile.uid,
      name: profile.name,
      email: profile.email,
      teamId,
      type: "photo",
      claimedTime,
      serverUploadTime,
      note,
      imageUrl,
      status: "pending",
      reviewedBy: ""
    };

    if (mode === "demo") {
      const state = getDemoDB();
      state.verifications.unshift({ id: "ver_" + Date.now(), ...evidenceDoc });
      saveDemoDB(state);
    } else if (db && currentUser) {
      await db.collection("verifications").add({
        ...evidenceDoc,
        uploadedAt: firebase.firestore.FieldValue.serverTimestamp()
      });
    }

    await logEvent(
      "Evidence Upload",
      `Submitted photo verification (User-Claimed: ${claimedTime} | Server Upload: ${serverUploadTime})`,
      "SUCCESS"
    );

    pendingPhotoDataUrl = null;
    $("facePreview").classList.add("hidden");
    $("photoNote").value = "";
    $("cameraMessage").textContent = "Photo verification submitted for Team Admin review.";
    toast("Photo verification uploaded.");
    await refreshAllWorkspaceData();
  } catch (err) {
    toast("Upload failed: " + err.message);
  } finally {
    $("submitPhotoEvidenceBtn").disabled = false;
  }
};

function renderMyVerifications(list) {
  const box = $("myVerificationsList");
  if (!box) return;
  box.innerHTML = "";
  const mine = list.filter((v) => v.uid === profile.uid);
  mine.forEach((v) => {
    const badgeClass = v.status === "approved" ? "good" : v.status === "rejected" ? "bad" : "warn";
    const div = document.createElement("div");
    div.className = "item";
    div.innerHTML = `
      <div>
        <b>Photo Verification ${v.note ? "— " + escapeHtml(v.note) : ""}</b>
        <small>User-Claimed Capture Time: <b>${escapeHtml(v.claimedTime)}</b> • Server Upload Time: <b>${escapeHtml(v.serverUploadTime)}</b></small>
      </div>
      <span class="badge ${badgeClass}">${escapeHtml(v.status.toUpperCase())}</span>
    `;
    box.appendChild(div);
  });
  if (!mine.length) box.innerHTML = `<p class="muted">No photo verifications submitted yet.</p>`;
}

/* ============================================================================
   8. RECORDED VIDEO MESSAGES & LIVE PEER-TO-PEER WEBRTC CALLS
   ============================================================================ */
$("recPrepareBtn").onclick = async () => {
  try {
    recMediaStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
    $("recLiveVideo").srcObject = recMediaStream;
    $("recLiveVideo").classList.remove("hidden");
    $("recPlaybackVideo").classList.add("hidden");
    $("recStartBtn").disabled = false;
    $("recStatusMsg").textContent = "Camera & Microphone ready. Click Start Recording.";
  } catch (err) {
    $("recStatusMsg").textContent = `Camera/Mic permission denied or unavailable: ${err.message}`;
  }
};

$("recStartBtn").onclick = () => {
  if (!recMediaStream) return;
  recordedChunks = [];
  recordedBlob = null;
  const mime = MediaRecorder.isTypeSupported("video/webm") ? "video/webm" : "";
  mediaRecorder = mime ? new MediaRecorder(recMediaStream, { mimeType: mime }) : new MediaRecorder(recMediaStream);

  mediaRecorder.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) recordedChunks.push(e.data);
  };
  mediaRecorder.onstop = () => {
    recordedBlob = new Blob(recordedChunks, { type: "video/webm" });
    const previewUrl = URL.createObjectURL(recordedBlob);
    $("recLiveVideo").classList.add("hidden");
    $("recPlaybackVideo").src = previewUrl;
    $("recPlaybackVideo").classList.remove("hidden");
    $("recSubmitBtn").disabled = false;
    $("recStatusMsg").textContent = `Recording complete (${(recordedBlob.size / 1024).toFixed(1)} KB). Preview above and submit.`;
    stopRecCamera();
  };

  mediaRecorder.start();
  $("recStartBtn").disabled = true;
  $("recStopBtn").disabled = false;
  $("recStatusMsg").textContent = "Recording in progress... Speak clearly into your microphone.";
};

$("recStopBtn").onclick = () => {
  if (mediaRecorder && mediaRecorder.state !== "inactive") {
    mediaRecorder.stop();
    $("recStopBtn").disabled = true;
  }
};

function stopRecCamera() {
  if (recMediaStream) {
    recMediaStream.getTracks().forEach((t) => t.stop());
    recMediaStream = null;
  }
}

$("videoMsgForm").onsubmit = async (e) => {
  e.preventDefault();
  if (!recordedBlob) {
    toast("Record a video message first.");
    return;
  }
  const title = $("videoMsgTitle").value.trim();
  const teamId = profile.teamId || "org-hq";

  try {
    $("recSubmitBtn").disabled = true;
    let videoUrl = "";

    if (mode === "live" && storage && currentUser) {
      const ref = storage.ref(`videoMessages/${teamId}/${currentUser.uid}/msg_${Date.now()}.webm`);
      await ref.put(recordedBlob, { contentType: "video/webm" });
      videoUrl = await ref.getDownloadURL();
    } else {
      // Demo mode: store metadata + session object URL (kept lightweight for localStorage)
      videoUrl = URL.createObjectURL(recordedBlob);
    }

    const msgDoc = {
      uid: profile.uid,
      senderName: profile.name,
      senderRole: getRole(),
      teamId,
      title,
      videoUrl,
      createdAtStr: new Date().toLocaleString()
    };

    if (mode === "demo") {
      const state = getDemoDB();
      state.videoMessages.unshift({ id: "vid_" + Date.now(), ...msgDoc });
      saveDemoDB(state);
    } else if (db && currentUser) {
      await db.collection("verifications").add({
        uid: profile.uid,
        name: profile.name,
        email: profile.email,
        teamId,
        type: "video",
        title,
        claimedTime: new Date().toISOString().slice(0, 16),
        serverUploadTime: new Date().toLocaleString(),
        videoUrl,
        status: "pending"
      });
    }

    await logEvent("Communications", `Uploaded recorded video message: "${title}"`, "SUCCESS");
    recordedBlob = null;
    $("videoMsgTitle").value = "";
    $("recPlaybackVideo").classList.add("hidden");
    $("recStatusMsg").textContent = "Video message uploaded to team channel.";
    toast("Recorded video message submitted.");
    await refreshAllWorkspaceData();
  } catch (err) {
    toast("Video upload failed: " + err.message);
  }
};

function renderVideoMessagesList(teams) {
  const box = $("videoMessagesList");
  if (!box) return;
  box.innerHTML = "";
  const items = mode === "demo"
    ? getDemoDB().videoMessages.filter((v) => isSuperAdmin() || v.teamId === profile.teamId || v.uid === profile.uid)
    : [];

  items.forEach((v) => {
    const div = document.createElement("div");
    div.className = "item";
    div.innerHTML = `
      <div>
        <b>${escapeHtml(v.title)}</b>
        <small>By ${escapeHtml(v.senderName)} (${escapeHtml(v.senderRole.toUpperCase())}) • Team ${escapeHtml(getTeamName(v.teamId, teams))} • ${escapeHtml(v.createdAtStr)}</small>
      </div>
      ${v.videoUrl ? `<a class="mini-btn good" href="${escapeHtml(v.videoUrl)}" target="_blank" rel="noopener">PLAY</a>` : ""}
    `;
    box.appendChild(div);
  });
  if (!items.length) {
    box.innerHTML = `<p class="muted">${mode === "demo" ? "No recorded video messages in this team channel yet." : "Live video messages appear in the Team Evidence Review queue."}</p>`;
  }
}

/* ---------- LIVE PEER-TO-PEER WEBRTC CALLS (FIRESTORE SIGNALLING) ---------- */
function renderCallPeerOptions(employees) {
  const sel = $("callPeerSelect");
  if (!sel) return;
  sel.innerHTML = `<option value="">-- Select Team Member / Lead to Call --</option>`;
  employees
    .filter((u) => u.uid !== profile.uid && u.approval === "approved")
    .forEach((u) => {
      const opt = document.createElement("option");
      opt.value = u.uid;
      opt.textContent = `${u.name} (${u.role.toUpperCase()} • ${u.teamId || "Org"})`;
      sel.appendChild(opt);
    });
}

async function setupLocalCallMedia() {
  localCallStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
  $("localCallVideo").srcObject = localCallStream;
  $("toggleMicBtn").disabled = false;
  $("toggleCamBtn").disabled = false;
  $("hangupCallBtn").disabled = false;
  micMuted = false;
  camDisabled = false;
  $("toggleMicBtn").textContent = "MUTE MIC";
  $("toggleCamBtn").textContent = "CAMERA OFF";
}

function createPeerConnection() {
  const pc = new RTCPeerConnection({
    iceServers: window.WEBRTC_ICE_SERVERS || [{ urls: "stun:stun.l.google.com:19302" }]
  });

  localCallStream.getTracks().forEach((track) => pc.addTrack(track, localCallStream));

  const remoteStream = new MediaStream();
  $("remoteCallVideo").srcObject = remoteStream;
  pc.ontrack = (event) => {
    event.streams[0].getTracks().forEach((track) => remoteStream.addTrack(track));
    $("remoteCallLabel").textContent = "REMOTE STREAM (CONNECTED)";
  };

  return pc;
}

$("startCallBtn").onclick = async () => {
  const calleeUid = $("callPeerSelect").value;
  if (!calleeUid) {
    toast("Select a teammate or Admin from the dropdown first.");
    return;
  }

  try {
    await setupLocalCallMedia();
    await logEvent("Communications", `Initiated live WebRTC call to ${calleeUid}`, "INFO");

    if (mode === "demo") {
      // Demo sandbox loopback preview so user can test camera, mic, mute, and dual-consent UI locally
      $("remoteCallVideo").srcObject = localCallStream;
      $("remoteCallLabel").textContent = "DEMO SANDBOX LOOPBACK (LOCAL PREVIEW)";
      $("callStatusMsg").textContent = "Demo mode: Local WebRTC media pipeline active. Switch to Live Firebase mode to connect two separate browser sessions.";
      return;
    }

    // Live Firebase Firestore Signalling
    rtcPeer = createPeerConnection();
    const callDocRef = db.collection("calls").doc();
    activeCallId = callDocRef.id;

    const callerCandidates = callDocRef.collection("callerCandidates");
    rtcPeer.onicecandidate = (e) => {
      if (e.candidate) callerCandidates.add(e.candidate.toJSON());
    };

    const offer = await rtcPeer.createOffer();
    await rtcPeer.setLocalDescription(offer);

    await callDocRef.set({
      callerUid: profile.uid,
      callerName: profile.name,
      calleeUid,
      teamId: profile.teamId || "",
      status: "ringing",
      callerRecConsent: $("localRecConsent").checked,
      calleeRecConsent: false,
      offer: { type: offer.type, sdp: offer.sdp },
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    });

    $("callStatusMsg").textContent = "Calling peer via Firestore signalling... Waiting for answer.";

    callDocUnsub = callDocRef.onSnapshot(async (snap) => {
      const data = snap.data();
      if (!data) return;
      if (!rtcPeer.currentRemoteDescription && data.answer) {
        await rtcPeer.setRemoteDescription(new RTCSessionDescription(data.answer));
        $("callStatusMsg").textContent = "Peer accepted call. Live WebRTC connection established.";
      }
      peerRecConsent = Boolean(data.calleeRecConsent);
      updateRecordingConsentUI();
      if (data.status === "ended") {
        endLiveCall(false);
        toast("Call ended by remote participant.");
      }
    });

    callDocRef.collection("calleeCandidates").onSnapshot((snap) => {
      snap.docChanges().forEach((change) => {
        if (change.type === "added") {
          rtcPeer.addIceCandidate(new RTCIceCandidate(change.doc.data())).catch(console.error);
        }
      });
    });
  } catch (err) {
    $("callStatusMsg").textContent = "Call setup error: " + err.message;
  }
};

function startIncomingCallListener() {
  if (incomingCallsUnsub) incomingCallsUnsub();
  if (mode !== "live" || !db || !currentUser) return;

  incomingCallsUnsub = db
    .collection("calls")
    .where("calleeUid", "==", currentUser.uid)
    .where("status", "==", "ringing")
    .onSnapshot((snap) => {
      if (snap.empty) {
        $("incomingCallBanner").classList.add("hidden");
        return;
      }
      const doc = snap.docs[0];
      const data = doc.data();
      activeCallId = doc.id;
      $("incomingCallerText").textContent = `Incoming WebRTC call from ${data.callerName || data.callerUid}`;
      $("incomingCallBanner").classList.remove("hidden");
      toast(`Incoming video call from ${data.callerName || "Teammate"}`);
    });
}

$("acceptBannerBtn").onclick = async () => {
  if (!activeCallId || mode !== "live" || !db) return;
  try {
    $("incomingCallBanner").classList.add("hidden");
    switchPanel("comms");
    await setupLocalCallMedia();

    const callDocRef = db.collection("calls").doc(activeCallId);
    const callSnap = await callDocRef.get();
    const callData = callSnap.data();
    if (!callData) return;

    rtcPeer = createPeerConnection();
    const calleeCandidates = callDocRef.collection("calleeCandidates");
    rtcPeer.onicecandidate = (e) => {
      if (e.candidate) calleeCandidates.add(e.candidate.toJSON());
    };

    await rtcPeer.setRemoteDescription(new RTCSessionDescription(callData.offer));
    const answer = await rtcPeer.createAnswer();
    await rtcPeer.setLocalDescription(answer);

    await callDocRef.update({
      status: "connected",
      calleeRecConsent: $("localRecConsent").checked,
      answer: { type: answer.type, sdp: answer.sdp }
    });

    peerRecConsent = Boolean(callData.callerRecConsent);
    updateRecordingConsentUI();
    $("callStatusMsg").textContent = "Connected to peer-to-peer WebRTC stream.";

    callDocRef.collection("callerCandidates").onSnapshot((snap) => {
      snap.docChanges().forEach((change) => {
        if (change.type === "added") {
          rtcPeer.addIceCandidate(new RTCIceCandidate(change.doc.data())).catch(console.error);
        }
      });
    });

    callDocUnsub = callDocRef.onSnapshot((snap) => {
      const d = snap.data();
      if (!d) return;
      peerRecConsent = Boolean(d.callerRecConsent);
      updateRecordingConsentUI();
      if (d.status === "ended") {
        endLiveCall(false);
        toast("Call ended by caller.");
      }
    });
  } catch (err) {
    $("callStatusMsg").textContent = "Failed to accept call: " + err.message;
  }
};

$("declineBannerBtn").onclick = async () => {
  $("incomingCallBanner").classList.add("hidden");
  if (activeCallId && mode === "live" && db) {
    await db.collection("calls").doc(activeCallId).update({ status: "ended" }).catch(() => {});
  }
  activeCallId = null;
};

$("toggleMicBtn").onclick = () => {
  if (!localCallStream) return;
  micMuted = !micMuted;
  localCallStream.getAudioTracks().forEach((t) => (t.enabled = !micMuted));
  $("toggleMicBtn").textContent = micMuted ? "UNMUTE MIC" : "MUTE MIC";
};

$("toggleCamBtn").onclick = () => {
  if (!localCallStream) return;
  camDisabled = !camDisabled;
  localCallStream.getVideoTracks().forEach((t) => (t.enabled = !camDisabled));
  $("toggleCamBtn").textContent = camDisabled ? "CAMERA ON" : "CAMERA OFF";
};

$("localRecConsent").onchange = async () => {
  const agreed = $("localRecConsent").checked;
  updateRecordingConsentUI();
  if (activeCallId && mode === "live" && db) {
    const snap = await db.collection("calls").doc(activeCallId).get();
    if (snap.exists) {
      const field = snap.data().callerUid === profile.uid ? "callerRecConsent" : "calleeRecConsent";
      await db.collection("calls").doc(activeCallId).update({ [field]: agreed });
    }
  }
};

function updateRecordingConsentUI() {
  const localOk = $("localRecConsent").checked;
  $("localConsentBadge").textContent = localOk ? "YES" : "NO";
  $("peerConsentBadge").textContent = peerRecConsent ? "YES" : "NO";
  const mutual = localOk && peerRecConsent;
  $("callRecStateBadge").textContent = mutual
    ? "MUTUAL CONSENT GRANTED (STILL UNRECORDED STREAM)"
    : "NOT RECORDED (CONSENT REQUIRED)";
}

$("hangupCallBtn").onclick = () => endLiveCall(true);

async function endLiveCall(notifyRemote = true) {
  if (notifyRemote && activeCallId && mode === "live" && db) {
    await db.collection("calls").doc(activeCallId).update({ status: "ended" }).catch(() => {});
  }
  if (callDocUnsub) {
    callDocUnsub();
    callDocUnsub = null;
  }
  if (rtcPeer) {
    rtcPeer.close();
    rtcPeer = null;
  }
  if (localCallStream) {
    localCallStream.getTracks().forEach((t) => t.stop());
    localCallStream = null;
  }
  $("localCallVideo").srcObject = null;
  $("remoteCallVideo").srcObject = null;
  $("remoteCallLabel").textContent = "REMOTE STREAM (WAITING)";
  $("toggleMicBtn").disabled = true;
  $("toggleCamBtn").disabled = true;
  $("hangupCallBtn").disabled = true;
  activeCallId = null;
  peerRecConsent = false;
  updateRecordingConsentUI();
  $("callStatusMsg").textContent = "Call ended.";
}

function cleanupAllMedia() {
  stopPhotoCamera();
  stopRecCamera();
  endLiveCall(true);
  if (incomingCallsUnsub) {
    incomingCallsUnsub();
    incomingCallsUnsub = null;
  }
}

/* ============================================================================
   9. BULLETINS & TASK MANAGEMENT (ROLE-SCOPED)
   ============================================================================ */
$("addBulletinBtn").onclick = () => {
  $("bulletinForm").classList.toggle("hidden");
  // Admins can ONLY publish to their own team; Super Admins can choose Company-Wide or Team
  const scopeSel = $("bulletinScopeSelect");
  if (isAdmin()) {
    scopeSel.value = "team";
    scopeSel.disabled = true;
  } else {
    scopeSel.disabled = false;
  }
};

$("bulletinForm").onsubmit = async (e) => {
  e.preventDefault();
  if (isEmployee()) return;

  const title = $("bulletinTitle").value.trim();
  const message = $("bulletinText").value.trim();
  const scope = isAdmin() ? "team" : $("bulletinScopeSelect").value;
  const teamId = scope === "team" ? (profile.teamId || "alpha") : "";

  const item = {
    title,
    message,
    scope,
    teamId,
    sender: profile.name,
    createdAtStr: new Date().toLocaleString()
  };

  if (mode === "demo") {
    const state = getDemoDB();
    state.bulletins.unshift({ id: "b_" + Date.now(), ...item });
    saveDemoDB(state);
  } else if (db) {
    await db.collection("bulletins").add({
      ...item,
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    });
  }

  await logEvent("Bulletin", `Published ${scope} bulletin: "${title}"`, "SUCCESS", teamId);
  $("bulletinTitle").value = "";
  $("bulletinText").value = "";
  $("bulletinForm").classList.add("hidden");
  toast("Bulletin published.");
  await refreshAllWorkspaceData();
};

function renderBulletins(bulletins, teams) {
  const box = $("bulletinList");
  box.innerHTML = "";
  bulletins.forEach((b) => {
    const scopeLabel = b.scope === "company" ? "COMPANY-WIDE" : `TEAM ${getTeamName(b.teamId, teams).toUpperCase()}`;
    const div = document.createElement("div");
    div.className = "item";
    div.innerHTML = `
      <div>
        <b>${escapeHtml(b.title || "Security Notice")}</b>
        <small>${escapeHtml(b.message)}</small>
        <small>Issued by <b>${escapeHtml(b.sender || "Admin")}</b> • ${escapeHtml(b.createdAtStr || "")}</small>
      </div>
      <span class="badge accent">${escapeHtml(scopeLabel)}</span>
    `;
    box.appendChild(div);
  });
  if (!bulletins.length) box.innerHTML = `<p class="muted">No bulletins published for your scope.</p>`;
}

$("addTaskBtn").onclick = async () => {
  $("taskForm").classList.toggle("hidden");
  const teams = await fetchTeams();
  const employees = await fetchEmployeesScoped();

  const teamSel = $("taskTeamSelect");
  teamSel.innerHTML = "";
  const allowedTeams = isAdmin() ? teams.filter((t) => t.id === profile.teamId) : teams;
  allowedTeams.forEach((t) => {
    const opt = document.createElement("option");
    opt.value = t.id;
    opt.textContent = t.name;
    teamSel.appendChild(opt);
  });
  teamSel.disabled = isAdmin();

  const populateAssignees = () => {
    const selectedTeam = teamSel.value;
    const assSel = $("taskAssigneeSelect");
    assSel.innerHTML = `<option value="TEAM">Entire Team (${getTeamName(selectedTeam, teams)})</option>`;
    employees
      .filter((u) => u.teamId === selectedTeam && u.approval === "approved")
      .forEach((u) => {
        const opt = document.createElement("option");
        opt.value = u.uid;
        opt.textContent = `${u.name} (${u.role})`;
        assSel.appendChild(opt);
      });
  };
  teamSel.onchange = populateAssignees;
  populateAssignees();
};

$("taskForm").onsubmit = async (e) => {
  e.preventDefault();
  if (isEmployee()) return;

  const title = $("taskTitle").value.trim();
  const teamId = isAdmin() ? profile.teamId : $("taskTeamSelect").value;
  const assignedTo = $("taskAssigneeSelect").value;
  const assigneeName = $("taskAssigneeSelect").selectedOptions[0]?.textContent || "Team";
  const priority = $("taskPriority").value;
  const dueDate = $("taskDueDate").value || "No deadline";

  const taskDoc = {
    title,
    teamId,
    assignedTo,
    assigneeName,
    priority,
    dueDate,
    status: "open",
    assignedBy: profile.name
  };

  if (mode === "demo") {
    const state = getDemoDB();
    state.tasks.unshift({ id: "t_" + Date.now(), ...taskDoc });
    saveDemoDB(state);
  } else if (db) {
    await db.collection("tasks").add({
      ...taskDoc,
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    });
  }

  await logEvent("Task", `Assigned task "${title}" to ${assigneeName}`, "SUCCESS", teamId);
  $("taskTitle").value = "";
  $("taskForm").classList.add("hidden");
  toast("Task created and assigned.");
  await refreshAllWorkspaceData();
};

let cachedTasks = [];
let cachedTeams = [];

function renderTasks(tasks, teams) {
  cachedTasks = tasks;
  cachedTeams = teams;
  applyTaskFilters();
}

function applyTaskFilters() {
  const box = $("taskList");
  if (!box) return;
  const term = ($("taskSearchInput")?.value || "").toLowerCase();
  const st = $("taskStatusFilter")?.value || "all";

  const filtered = cachedTasks.filter((t) => {
    const matchText =
      (t.title || "").toLowerCase().includes(term) ||
      (t.assigneeName || "").toLowerCase().includes(term);
    const matchStatus = st === "all" || t.status === st;
    return matchText && matchStatus;
  });

  box.innerHTML = "";
  filtered.forEach((t) => {
    const badgeClass = t.status === "done" ? "good" : t.status === "in_progress" ? "warn" : "accent";
    const div = document.createElement("div");
    div.className = "item";
    div.innerHTML = `
      <div>
        <b>${escapeHtml(t.title)}</b>
        <small>Team: <b>${escapeHtml(getTeamName(t.teamId, cachedTeams))}</b> • Assignee: <b>${escapeHtml(t.assigneeName || t.assignedTo)}</b> • Priority: ${escapeHtml((t.priority || "normal").toUpperCase())} • Due: ${escapeHtml(t.dueDate || "—")}</small>
      </div>
      <div class="item-actions">
        <span class="badge ${badgeClass}">${escapeHtml(t.status.replace("_", " ").toUpperCase())}</span>
      </div>
    `;

    const actionsDiv = div.querySelector(".item-actions");
    if (t.status !== "done") {
      if (t.status === "open") {
        const progBtn = document.createElement("button");
        progBtn.className = "mini-btn";
        progBtn.textContent = "START";
        progBtn.onclick = () => updateTaskStatus(t.id, "in_progress", t.teamId);
        actionsDiv.appendChild(progBtn);
      }
      const doneBtn = document.createElement("button");
      doneBtn.className = "mini-btn good";
      doneBtn.textContent = "COMPLETE";
      doneBtn.onclick = () => updateTaskStatus(t.id, "done", t.teamId);
      actionsDiv.appendChild(doneBtn);
    }
    box.appendChild(div);
  });

  if (!filtered.length) box.innerHTML = `<p class="muted">No tasks match the current filter.</p>`;
}

if ($("taskSearchInput")) $("taskSearchInput").oninput = applyTaskFilters;
if ($("taskStatusFilter")) $("taskStatusFilter").onchange = applyTaskFilters;

async function updateTaskStatus(taskId, newStatus, teamId) {
  if (mode === "demo") {
    const state = getDemoDB();
    const t = state.tasks.find((x) => x.id === taskId);
    if (t) t.status = newStatus;
    saveDemoDB(state);
  } else if (db) {
    await db.collection("tasks").doc(taskId).update({ status: newStatus });
  }
  await logEvent("Task", `Updated task ${taskId} status to ${newStatus.toUpperCase()}`, "SUCCESS", teamId);
  toast(`Task marked ${newStatus.replace("_", " ")}.`);
  await refreshAllWorkspaceData();
}

/* ============================================================================
   10. ADMIN PANEL (SINGLE-TEAM ISOLATED MANAGEMENT & EVIDENCE REVIEW)
   ============================================================================ */
let cachedAdminEmployees = [];
let cachedTeamsForAdmin = [];

function renderAdminTeamPanel(employees, verifications, teams) {
  cachedAdminEmployees = employees;
  cachedTeamsForAdmin = teams;

  const myTeamName = isSuperAdmin() ? "All Teams (Super Admin View)" : getTeamName(profile.teamId, teams);
  $("adminTeamHeader").textContent = `Team Roster & Approvals — ${myTeamName}`;

  renderAdminRosterTable();

  // Unassigned employees pool (Admin can onboard into their single team)
  const poolBox = $("unassignedPoolList");
  poolBox.innerHTML = "";
  const unassigned = employees.filter((e) => e.role === "employee" && !e.teamId);
  unassigned.forEach((u) => {
    const div = document.createElement("div");
    div.className = "item";
    div.innerHTML = `<div><b>${escapeHtml(u.name)}</b><small>${escapeHtml(u.email)} • Status: ${escapeHtml(u.approval.toUpperCase())}</small></div>`;
    if (isAdmin() && profile.teamId) {
      const btn = document.createElement("button");
      btn.className = "mini-btn good";
      btn.textContent = `ADD TO TEAM ${myTeamName.toUpperCase()}`;
      btn.onclick = () => adminAssignToOwnTeam(u.uid);
      div.appendChild(btn);
    }
    poolBox.appendChild(div);
  });
  if (!unassigned.length) poolBox.innerHTML = `<p class="muted">No unassigned employees waiting in the onboarding pool.</p>`;

  // Team Evidence Review Queue (Photo & Video)
  const evBox = $("adminEvidenceList");
  evBox.innerHTML = "";
  verifications.forEach((v) => {
    const badgeClass = v.status === "approved" ? "good" : v.status === "rejected" ? "bad" : "warn";
    const div = document.createElement("div");
    div.className = "item";
    div.innerHTML = `
      <div>
        <b>${escapeHtml(v.name)} (${escapeHtml((v.type || "photo").toUpperCase())})</b>
        <small>User-Claimed Capture Time: <b>${escapeHtml(v.claimedTime || "N/A")}</b> | Server Upload Time: <b>${escapeHtml(v.serverUploadTime || "N/A")}</b></small>
        <small>${v.note ? "Note: " + escapeHtml(v.note) : ""}</small>
      </div>
      <div class="item-actions">
        <span class="badge ${badgeClass}">${escapeHtml(v.status.toUpperCase())}</span>
      </div>
    `;
    const acts = div.querySelector(".item-actions");
    if (v.imageUrl) {
      const viewBtn = document.createElement("a");
      viewBtn.className = "mini-btn";
      viewBtn.href = v.imageUrl;
      viewBtn.target = "_blank";
      viewBtn.rel = "noopener";
      viewBtn.textContent = "INSPECT PHOTO";
      acts.appendChild(viewBtn);
    }
    if (v.status === "pending") {
      const appBtn = document.createElement("button");
      appBtn.className = "mini-btn good";
      appBtn.textContent = "APPROVE";
      appBtn.onclick = () => reviewVerificationEvidence(v.id, "approved", v.teamId);

      const rejBtn = document.createElement("button");
      rejBtn.className = "mini-btn bad";
      rejBtn.textContent = "REJECT";
      rejBtn.onclick = () => reviewVerificationEvidence(v.id, "rejected", v.teamId);

      acts.append(appBtn, rejBtn);
    }
    evBox.appendChild(div);
  });
  if (!verifications.length) evBox.innerHTML = `<p class="muted">No photo or video verification submissions for this team.</p>`;
}

function renderAdminRosterTable() {
  const tbody = $("adminTeamTableBody");
  if (!tbody) return;
  const search = ($("teamMemberSearch")?.value || "").toLowerCase();
  const statusF = $("teamMemberStatusFilter")?.value || "all";

  const roster = cachedAdminEmployees.filter((u) => {
    const inScope = isSuperAdmin() ? Boolean(u.teamId) : u.teamId === profile.teamId;
    if (!inScope) return false;
    const matchSearch = (u.name || "").toLowerCase().includes(search) || (u.email || "").toLowerCase().includes(search);
    const matchStatus = statusF === "all" || u.approval === statusF;
    return matchSearch && matchStatus;
  });

  tbody.innerHTML = "";
  roster.forEach((u) => {
    const tr = document.createElement("tr");
    const badgeClass = u.approval === "approved" ? "good" : u.approval === "rejected" ? "bad" : "warn";
    tr.innerHTML = `
      <td><b>${escapeHtml(u.name)}</b></td>
      <td>${escapeHtml(u.email)}</td>
      <td><span class="badge accent">${escapeHtml(u.role.toUpperCase())}</span></td>
      <td><span class="badge ${badgeClass}">${escapeHtml(u.approval.toUpperCase())}</span></td>
      <td class="item-actions"></td>
    `;
    const tdAct = tr.querySelector("td.item-actions");

    // Admin can only manage employees (not self, not other admins/superadmins)
    if (u.role === "employee" && u.uid !== profile.uid) {
      if (u.approval !== "approved") {
        const b1 = document.createElement("button");
        b1.className = "mini-btn good";
        b1.textContent = "APPROVE";
        b1.onclick = () => adminSetMemberApproval(u.uid, "approved");
        tdAct.appendChild(b1);
      }
      if (u.approval !== "rejected") {
        const b2 = document.createElement("button");
        b2.className = "mini-btn bad";
        b2.textContent = "REJECT";
        b2.onclick = () => adminSetMemberApproval(u.uid, "rejected");
        tdAct.appendChild(b2);
      }
      const bRem = document.createElement("button");
      bRem.className = "mini-btn";
      bRem.textContent = "REMOVE FROM TEAM";
      bRem.onclick = () => adminRemoveFromOwnTeam(u.uid);
      tdAct.appendChild(bRem);
    } else {
      tdAct.innerHTML = `<span class="muted">Protected / Self</span>`;
    }
    tbody.appendChild(tr);
  });

  if (!roster.length) {
    tbody.innerHTML = `<tr><td colspan="5" class="muted">No team members match the filter criteria.</td></tr>`;
  }
}

if ($("teamMemberSearch")) $("teamMemberSearch").oninput = renderAdminRosterTable;
if ($("teamMemberStatusFilter")) $("teamMemberStatusFilter").onchange = renderAdminRosterTable;

async function adminAssignToOwnTeam(targetUid) {
  if (!isAdmin() || !profile.teamId) return;
  if (mode === "demo") {
    const state = getDemoDB();
    if (state.employees[targetUid]) {
      state.employees[targetUid].teamId = profile.teamId;
      state.employees[targetUid].approval = "approved";
      saveDemoDB(state);
    }
  } else if (db) {
    await db.collection("employees").doc(targetUid).update({
      teamId: profile.teamId,
      approval: "approved"
    });
  }
  await logEvent("Team Management", `Added employee ${targetUid} to Team ${profile.teamId}`, "SUCCESS");
  toast("Employee onboarded to your team.");
  await refreshAllWorkspaceData();
}

async function adminSetMemberApproval(targetUid, status) {
  if (mode === "demo") {
    const state = getDemoDB();
    if (state.employees[targetUid]) {
      state.employees[targetUid].approval = status;
      saveDemoDB(state);
    }
  } else if (db) {
    await db.collection("employees").doc(targetUid).update({ approval: status });
  }
  await logEvent("Access Control", `Set employee ${targetUid} approval to ${status.toUpperCase()}`, "SUCCESS");
  toast(`Employee status updated to ${status.toUpperCase()}.`);
  await refreshAllWorkspaceData();
}

async function adminRemoveFromOwnTeam(targetUid) {
  if (mode === "demo") {
    const state = getDemoDB();
    if (state.employees[targetUid]) {
      state.employees[targetUid].teamId = "";
      saveDemoDB(state);
    }
  } else if (db) {
    await db.collection("employees").doc(targetUid).update({ teamId: "" });
  }
  await logEvent("Team Management", `Removed employee ${targetUid} from Team ${profile.teamId}`, "WARNING");
  toast("Employee removed from team.");
  await refreshAllWorkspaceData();
}

async function reviewVerificationEvidence(docId, decision, teamId) {
  if (mode === "demo") {
    const state = getDemoDB();
    const item = state.verifications.find((v) => v.id === docId);
    if (item) {
      item.status = decision;
      item.reviewedBy = profile.name;
    }
    saveDemoDB(state);
  } else if (db) {
    await db.collection("verifications").doc(docId).update({
      status: decision,
      reviewedBy: profile.name
    });
  }
  await logEvent("Evidence Upload", `Marked verification ${docId} as ${decision.toUpperCase()}`, "SUCCESS", teamId);
  toast(`Verification marked ${decision.toUpperCase()}.`);
  await refreshAllWorkspaceData();
}

/* ============================================================================
   11. SUPER ADMIN PANEL (ORGANISATION-WIDE TEAMS, ADMINS & EMPLOYEES)
   ============================================================================ */
let cachedOrgTeams = [];
let cachedOrgEmployees = [];

function renderSuperAdminPanel(teams, employees) {
  cachedOrgTeams = teams;
  cachedOrgEmployees = employees;

  // 1. Dynamic Teams Grid
  const tGrid = $("superTeamsGrid");
  tGrid.innerHTML = "";
  teams.forEach((t) => {
    const members = employees.filter((e) => e.teamId === t.id);
    const adminUser = employees.find((e) => e.role === "admin" && e.teamId === t.id);
    const card = document.createElement("div");
    card.className = "team-card";
    card.innerHTML = `
      <div class="team-card-head">
        <strong>Team ${escapeHtml(t.name)}</strong>
        <span class="badge accent">${members.length} Members</span>
      </div>
      <small class="muted">${escapeHtml(t.sector || "Operations")}</small>
      <div style="margin-top:8px;font-size:11px;">
        Lead Admin: <b>${escapeHtml(adminUser ? adminUser.name : "Unassigned")}</b>
      </div>
      <div class="button-row top-gap">
        <button type="button" class="mini-btn" data-filterteam="${escapeHtml(t.id)}">FILTER ROSTER</button>
        <button type="button" class="mini-btn bad" data-delteam="${escapeHtml(t.id)}">DELETE</button>
      </div>
    `;
    card.querySelector("[data-filterteam]").onclick = () => {
      $("orgTeamFilter").value = t.id;
      renderOrgDirectoryTable();
    };
    card.querySelector("[data-delteam]").onclick = () => superDeleteTeam(t.id, t.name);
    tGrid.appendChild(card);
  });

  // 2. Admin Promotion & Assignment Dropdowns (1 Admin = 1 Team)
  const candSel = $("adminCandidateSelect");
  candSel.innerHTML = "";
  employees
    .filter((u) => u.role !== "superadmin" && u.approval === "approved")
    .forEach((u) => {
      const opt = document.createElement("option");
      opt.value = u.uid;
      opt.textContent = `${u.name} (${u.role.toUpperCase()} • ${u.teamId || "Unassigned"})`;
      candSel.appendChild(opt);
    });

  const targetTeamSel = $("adminTargetTeamSelect");
  targetTeamSel.innerHTML = "";
  teams.forEach((t) => {
    const opt = document.createElement("option");
    opt.value = t.id;
    opt.textContent = `Team ${t.name}`;
    targetTeamSel.appendChild(opt);
  });

  // 3. Active Team Admins List (with Demote/Unassign controls)
  const admList = $("activeAdminsList");
  admList.innerHTML = "";
  const admins = employees.filter((u) => u.role === "admin");
  admins.forEach((a) => {
    const div = document.createElement("div");
    div.className = "item";
    div.innerHTML = `
      <div>
        <b>${escapeHtml(a.name)}</b>
        <small>${escapeHtml(a.email)} • Assigned Team: <b>${escapeHtml(getTeamName(a.teamId, teams))}</b></small>
      </div>
      <button type="button" class="mini-btn bad">DEMOTE TO EMPLOYEE</button>
    `;
    div.querySelector("button").onclick = () => superDemoteAdmin(a.uid, a.name);
    admList.appendChild(div);
  });
  if (!admins.length) admList.innerHTML = `<p class="muted">No Team Admins currently assigned.</p>`;

  // 4. Populate Org Directory Team Filter
  const orgTeamF = $("orgTeamFilter");
  const prevVal = orgTeamF.value;
  orgTeamF.innerHTML = `<option value="all">All Teams</option><option value="unassigned">Unassigned</option>`;
  teams.forEach((t) => {
    const opt = document.createElement("option");
    opt.value = t.id;
    opt.textContent = `Team ${t.name}`;
    orgTeamF.appendChild(opt);
  });
  if (prevVal) orgTeamF.value = prevVal;

  renderOrgDirectoryTable();
}

$("createTeamForm").onsubmit = async (e) => {
  e.preventDefault();
  if (!isSuperAdmin()) return;
  const name = $("newTeamName").value.trim();
  const sector = $("newTeamSector").value.trim();
  const id = name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  if (!id) return;

  if (mode === "demo") {
    const state = getDemoDB();
    if (state.teams.some((t) => t.id === id)) {
      toast("A team with that identifier already exists.");
      return;
    }
    state.teams.push({ id, name, sector, adminUid: "" });
    saveDemoDB(state);
  } else if (db) {
    await db.collection("teams").doc(id).set({ id, name, sector, adminUid: "" });
  }

  await logEvent("Team Management", `Super Admin created team "${name}" (${sector})`, "SUCCESS");
  $("newTeamName").value = "";
  $("newTeamSector").value = "";
  toast(`Team ${name} created.`);
  await refreshAllWorkspaceData();
};

async function superDeleteTeam(teamId, teamName) {
  if (!isSuperAdmin()) return;
  const assignedCount = cachedOrgEmployees.filter((u) => u.teamId === teamId).length;
  if (assignedCount > 0) {
    toast(`Cannot delete Team ${teamName}: ${assignedCount} user(s) are still assigned to it. Reassign them first.`);
    return;
  }
  if (mode === "demo") {
    const state = getDemoDB();
    state.teams = state.teams.filter((t) => t.id !== teamId);
    saveDemoDB(state);
  } else if (db) {
    await db.collection("teams").doc(teamId).delete();
  }
  await logEvent("Team Management", `Super Admin deleted empty team "${teamName}"`, "WARNING");
  toast(`Team ${teamName} removed.`);
  await refreshAllWorkspaceData();
}

$("assignAdminForm").onsubmit = async (e) => {
  e.preventDefault();
  if (!isSuperAdmin()) return;
  const uid = $("adminCandidateSelect").value;
  const teamId = $("adminTargetTeamSelect").value;
  if (!uid || !teamId) return;

  // Enforce 1 Admin per team: if another admin already leads target team, demote previous lead to employee
  const existingLead = cachedOrgEmployees.find((u) => u.role === "admin" && u.teamId === teamId && u.uid !== uid);

  if (mode === "demo") {
    const state = getDemoDB();
    if (existingLead && state.employees[existingLead.uid]) {
      state.employees[existingLead.uid].role = "employee";
    }
    if (state.employees[uid]) {
      state.employees[uid].role = "admin";
      state.employees[uid].teamId = teamId;
      state.employees[uid].approval = "approved";
    }
    const teamObj = state.teams.find((t) => t.id === teamId);
    if (teamObj) teamObj.adminUid = uid;
    saveDemoDB(state);
  } else if (db) {
    if (existingLead) {
      await db.collection("employees").doc(existingLead.uid).update({ role: "employee" });
    }
    await db.collection("employees").doc(uid).update({
      role: "admin",
      teamId,
      approval: "approved"
    });
    await db.collection("teams").doc(teamId).update({ adminUid: uid }).catch(() => {});
  }

  await logEvent("Access Control", `Super Admin assigned ${uid} as single Admin for Team ${teamId}`, "SUCCESS", teamId);
  toast("Admin role and single-team assignment updated.");
  await refreshAllWorkspaceData();
};

async function superDemoteAdmin(uid, name) {
  if (!isSuperAdmin()) return;
  if (mode === "demo") {
    const state = getDemoDB();
    if (state.employees[uid]) state.employees[uid].role = "employee";
    saveDemoDB(state);
  } else if (db) {
    await db.collection("employees").doc(uid).update({ role: "employee" });
  }
  await logEvent("Access Control", `Super Admin demoted ${name} from Admin to Employee`, "WARNING");
  toast(`${name} demoted to Employee.`);
  await refreshAllWorkspaceData();
}

function renderOrgDirectoryTable() {
  const tbody = $("orgEmployeesTableBody");
  if (!tbody) return;
  const search = ($("orgEmpSearch")?.value || "").toLowerCase();
  const teamF = $("orgTeamFilter")?.value || "all";
  const roleF = $("orgRoleFilter")?.value || "all";

  const filtered = cachedOrgEmployees.filter((u) => {
    const matchText =
      (u.name || "").toLowerCase().includes(search) ||
      (u.email || "").toLowerCase().includes(search) ||
      (u.role || "").toLowerCase().includes(search);
    const matchTeam =
      teamF === "all" || (teamF === "unassigned" ? !u.teamId : u.teamId === teamF);
    const matchRole = roleF === "all" || u.role === roleF;
    return matchText && matchTeam && matchRole;
  });

  tbody.innerHTML = "";
  filtered.forEach((u) => {
    const tr = document.createElement("tr");
    const badgeClass = u.approval === "approved" ? "good" : u.approval === "rejected" ? "bad" : "warn";
    tr.innerHTML = `
      <td><b>${escapeHtml(u.name)}</b></td>
      <td>${escapeHtml(u.email)}</td>
      <td><span class="badge accent">${escapeHtml(u.role.toUpperCase())}</span></td>
      <td></td>
      <td><span class="badge ${badgeClass}">${escapeHtml((u.approval || "pending").toUpperCase())}</span></td>
      <td class="item-actions"></td>
    `;

    // Team selector cell
    const teamTd = tr.children[3];
    if (u.role === "superadmin") {
      teamTd.innerHTML = `<span class="muted">Organisation-Wide</span>`;
    } else {
      const sel = document.createElement("select");
      sel.innerHTML = `<option value="">Unassigned</option>`;
      cachedOrgTeams.forEach((t) => {
        const opt = document.createElement("option");
        opt.value = t.id;
        opt.textContent = t.name;
        sel.appendChild(opt);
      });
      sel.value = u.teamId || "";
      sel.onchange = () => superReassignUserTeam(u.uid, sel.value);
      teamTd.appendChild(sel);
    }

    // Approval controls cell
    const actTd = tr.children[5];
    if (u.role !== "superadmin") {
      if (u.approval !== "approved") {
        const b1 = document.createElement("button");
        b1.className = "mini-btn good";
        b1.textContent = "APPROVE";
        b1.onclick = () => adminSetMemberApproval(u.uid, "approved");
        actTd.appendChild(b1);
      }
      if (u.approval !== "rejected") {
        const b2 = document.createElement("button");
        b2.className = "mini-btn bad";
        b2.textContent = "SUSPEND";
        b2.onclick = () => adminSetMemberApproval(u.uid, "rejected");
        actTd.appendChild(b2);
      }
    } else {
      actTd.innerHTML = `<span class="muted">Root Authority</span>`;
    }

    tbody.appendChild(tr);
  });
}

if ($("orgEmpSearch")) $("orgEmpSearch").oninput = renderOrgDirectoryTable;
if ($("orgTeamFilter")) $("orgTeamFilter").onchange = renderOrgDirectoryTable;
if ($("orgRoleFilter")) $("orgRoleFilter").onchange = renderOrgDirectoryTable;

async function superReassignUserTeam(uid, newTeamId) {
  if (!isSuperAdmin()) return;
  if (mode === "demo") {
    const state = getDemoDB();
    if (state.employees[uid]) {
      state.employees[uid].teamId = newTeamId;
      saveDemoDB(state);
    }
  } else if (db) {
    await db.collection("employees").doc(uid).update({ teamId: newTeamId });
  }
  await logEvent("Team Management", `Super Admin assigned user ${uid} to team "${newTeamId || "Unassigned"}"`, "SUCCESS", newTeamId);
  toast("Team assignment updated.");
  await refreshAllWorkspaceData();
}

/* ============================================================================
   12. GOOGLE MAPS & GEOLOCATION OVERSIGHT (ADMIN = 1 TEAM, SUPER ADMIN = ALL)
   ============================================================================ */
function loadGoogleMapsScript() {
  return new Promise((resolve) => {
    if (window.google && window.google.maps) {
      googleMapsLoaded = true;
      resolve(true);
      return;
    }
    const key = window.GOOGLE_MAPS_API_KEY;
    if (!key || key.startsWith("PASTE_")) {
      resolve(false);
      return;
    }
    if (document.getElementById("gmaps-sdk")) {
      resolve(false);
      return;
    }
    const script = document.createElement("script");
    script.id = "gmaps-sdk";
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(key)}`;
    script.async = true;
    script.onload = () => {
      googleMapsLoaded = true;
      resolve(true);
    };
    script.onerror = () => resolve(false);
    document.head.appendChild(script);
  });
}

async function renderLocationsAndMap() {
  if (isEmployee()) return;
  const [locations, teams] = await Promise.all([fetchLocationsScoped(), fetchTeams()]);

  if (isAdmin()) {
    $("mapScopeEyebrow").textContent = `TEAM ${getTeamName(profile.teamId, teams).toUpperCase()} GEOLOCATION`;
    $("mapScopeDesc").textContent = "Showing voluntary one-time GPS check-ins submitted strictly by members of your assigned team.";
  } else {
    $("mapScopeEyebrow").textContent = "ORGANISATION-WIDE GEOLOCATION OVERSIGHT";
    $("mapScopeDesc").textContent = "Showing voluntary one-time GPS check-ins across all teams. Filter by team or employee below.";

    const mapTeamSel = $("mapTeamFilter");
    const prev = mapTeamSel.value;
    mapTeamSel.innerHTML = `<option value="all">All Teams (Organisation-Wide)</option>`;
    teams.forEach((t) => {
      const opt = document.createElement("option");
      opt.value = t.id;
      opt.textContent = `Team ${t.name}`;
      mapTeamSel.appendChild(opt);
    });
    if (prev) mapTeamSel.value = prev;
  }

  const teamFilter = isSuperAdmin() ? ($("mapTeamFilter")?.value || "all") : profile.teamId;
  const empSearch = ($("mapEmployeeSearch")?.value || "").toLowerCase();

  const filtered = locations.filter((loc) => {
    const matchTeam = teamFilter === "all" || loc.teamId === teamFilter;
    const matchEmp =
      (loc.name || "").toLowerCase().includes(empSearch) ||
      (loc.email || "").toLowerCase().includes(empSearch);
    return matchTeam && matchEmp;
  });

  // Render list below map
  const listBox = $("locationList");
  listBox.innerHTML = "";
  filtered.forEach((loc) => {
    const div = document.createElement("div");
    div.className = "item";
    div.innerHTML = `
      <div>
        <b>${escapeHtml(loc.name || loc.email)}</b> <span class="badge accent">Team ${escapeHtml(getTeamName(loc.teamId, teams))}</span>
        <small>Coordinates: <b>${loc.latitude}, ${loc.longitude}</b> (±${loc.accuracyMeters || "?"}m) • Consent: Explicit • Submitted: ${escapeHtml(loc.createdAtStr || "")}</small>
      </div>
      <a class="mini-btn good" href="https://www.google.com/maps?q=${loc.latitude},${loc.longitude}" target="_blank" rel="noopener">OPEN IN GOOGLE MAPS ↗</a>
    `;
    listBox.appendChild(div);
  });
  if (!filtered.length) {
    listBox.innerHTML = `<p class="muted">No voluntary location check-ins match the selected filter.</p>`;
  }

  // Render interactive Google Map or Tactical Coordinate Grid Fallback
  const hasGoogleMaps = await loadGoogleMapsScript();
  if (hasGoogleMaps && window.google?.maps) {
    $("googleMapCanvas").classList.remove("hidden");
    $("fallbackTacticalMap").classList.add("hidden");
    $("mapProviderNote").textContent = "Google Maps JavaScript API active. Markers represent voluntary check-ins only.";

    if (!gMap) {
      gMap = new google.maps.Map($("googleMapCanvas"), {
        center: { lat: 28.6139, lng: 77.2090 },
        zoom: 5,
        styles: [
          { elementType: "geometry", stylers: [{ color: "#0d1520" }] },
          { elementType: "labels.text.stroke", stylers: [{ color: "#0d1520" }] },
          { elementType: "labels.text.fill", stylers: [{ color: "#8fa3b8" }] },
          { featureType: "water", elementType: "geometry", stylers: [{ color: "#060a10" }] }
        ]
      });
    }

    gMarkers.forEach((m) => m.setMap(null));
    gMarkers = [];
    const bounds = new google.maps.LatLngBounds();

    filtered.forEach((loc) => {
      const pos = { lat: Number(loc.latitude), lng: Number(loc.longitude) };
      const marker = new google.maps.Marker({
        position: pos,
        map: gMap,
        title: `${loc.name} (${getTeamName(loc.teamId, teams)})`
      });
      const info = new google.maps.InfoWindow({
        content: `<div style="color:#111;font-size:12px;"><strong>${escapeHtml(loc.name)}</strong><br>Team: ${escapeHtml(getTeamName(loc.teamId, teams))}<br>Lat/Lng: ${loc.latitude}, ${loc.longitude}<br>${escapeHtml(loc.createdAtStr || "")}</div>`
      });
      marker.addListener("click", () => info.open(gMap, marker));
      gMarkers.push(marker);
      bounds.extend(pos);
    });

    if (filtered.length) {
      gMap.fitBounds(bounds);
      if (filtered.length === 1) gMap.setZoom(14);
    }
  } else {
    $("googleMapCanvas").classList.add("hidden");
    const fb = $("fallbackTacticalMap");
    fb.classList.remove("hidden");
    $("mapProviderNote").textContent =
      "Google Maps API key not configured in firebase-config.js — displaying interactive Tactical Coordinate Grid with direct external Google Maps links.";

    fb.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <span class="eyebrow" style="margin:0;">TACTICAL COORDINATE TELEMETRY GRID</span>
        <span class="badge accent">${filtered.length} VOLUNTARY PIN(S)</span>
      </div>
      <div class="tactical-pins">
        ${
          filtered.length
            ? filtered
                .map(
                  (loc) => `
              <div class="pin-card">
                <strong>${escapeHtml(loc.name)}</strong> <span class="badge accent">${escapeHtml(getTeamName(loc.teamId, teams))}</span>
                <div class="muted" style="margin:6px 0;">Lat: ${loc.latitude} | Lng: ${loc.longitude}</div>
                <div class="muted" style="font-size:10px;">${escapeHtml(loc.createdAtStr || "")}</div>
                <a class="mini-btn good" style="margin-top:8px;display:inline-block;" href="https://www.google.com/maps?q=${loc.latitude},${loc.longitude}" target="_blank" rel="noopener">VIEW ON GOOGLE MAPS ↗</a>
              </div>`
                )
                .join("")
            : `<p class="muted">No voluntary GPS check-ins submitted yet.</p>`
        }
      </div>
    `;
  }
}

if ($("mapTeamFilter")) $("mapTeamFilter").onchange = renderLocationsAndMap;
if ($("mapEmployeeSearch")) $("mapEmployeeSearch").oninput = renderLocationsAndMap;
if ($("recenterMapBtn")) $("recenterMapBtn").onclick = renderLocationsAndMap;

/* ============================================================================
   13. SECURITY LOGS TABLE, FILTERING & CSV EXPORT
   ============================================================================ */
let cachedLogs = [];
let cachedLogTeams = [];

function renderLogsTable(logs, teams) {
  cachedLogs = logs;
  cachedLogTeams = teams;

  if (isSuperAdmin() && $("logTeamFilter")) {
    const sel = $("logTeamFilter");
    const prev = sel.value;
    sel.innerHTML = `<option value="all">All Teams</option>`;
    teams.forEach((t) => {
      const opt = document.createElement("option");
      opt.value = t.id;
      opt.textContent = `Team ${t.name}`;
      sel.appendChild(opt);
    });
    if (prev) sel.value = prev;
  }
  applyLogFilters();
}

function getFilteredLogs() {
  const term = ($("logSearchInput")?.value || "").toLowerCase();
  const cat = $("logCategoryFilter")?.value || "all";
  const teamF = isSuperAdmin() ? ($("logTeamFilter")?.value || "all") : "all";

  return cachedLogs.filter((l) => {
    const matchText =
      (l.actor || "").toLowerCase().includes(term) ||
      (l.details || "").toLowerCase().includes(term) ||
      (l.category || "").toLowerCase().includes(term);
    const matchCat = cat === "all" || l.category === cat;
    const matchTeam = teamF === "all" || l.teamId === teamF;
    return matchText && matchCat && matchTeam;
  });
}

function applyLogFilters() {
  const tbody = $("logTableBody");
  if (!tbody) return;
  const rows = getFilteredLogs();
  tbody.innerHTML = "";

  rows.forEach((l) => {
    const tr = document.createElement("tr");
    const badgeClass = l.status === "SUCCESS" ? "good" : l.status === "WARNING" ? "warn" : "accent";
    tr.innerHTML = `
      <td><code>${escapeHtml(l.time ? new Date(l.time).toLocaleString() : "")}</code></td>
      <td><b>${escapeHtml(l.category || "Event")}</b></td>
      <td>${escapeHtml(l.actor || "—")} <span class="badge">${escapeHtml((l.role || "").toUpperCase())}</span></td>
      <td>${escapeHtml(l.teamId ? getTeamName(l.teamId, cachedLogTeams) : "Org / Global")}</td>
      <td>${escapeHtml(l.details || "")}</td>
      <td><span class="badge ${badgeClass}">${escapeHtml(l.status || "INFO")}</span></td>
    `;
    tbody.appendChild(tr);
  });

  if (!rows.length) {
    tbody.innerHTML = `<tr><td colspan="6" class="muted">No security events match your filter criteria.</td></tr>`;
  }
}

if ($("logSearchInput")) $("logSearchInput").oninput = applyLogFilters;
if ($("logCategoryFilter")) $("logCategoryFilter").onchange = applyLogFilters;
if ($("logTeamFilter")) $("logTeamFilter").onchange = applyLogFilters;

$("exportLogs").onclick = () => {
  const rows = getFilteredLogs();
  const headers = ["Timestamp", "Category", "Actor", "Role", "Team", "Details", "Status"];
  const csvLines = [
    headers.join(","),
    ...rows.map((r) =>
      [r.time, r.category, r.actor, r.role, r.teamId || "org", r.details, r.status]
        .map((val) => `"${String(val ?? "").replaceAll('"', '""')}"`)
        .join(",")
    )
  ].join("\n");

  const blob = new Blob([csvLines], { type: "text/csv;charset=utf-8;" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `cyber-deck-2.0-audit-report-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(a.href);
  toast(`Exported ${rows.length} security log record(s) to CSV.`);
};

/* ============================================================================
   BOOT APPLICATION
   ============================================================================ */
initTheme();
initFirebase();
