/* ============================================================================
   CYBER DECK 2.0 PRO — Core Application Engine
   - Live Firebase Auth + Gmail Verification + Gmail Password Reset + oobCode Handler
   - 3-Tier Role Slider (Employee | Admin | Super Admin with Roll Code 11242504)
   - Real Street Map Engine (Leaflet + OpenStreetMap / Dark / Satellite) + Google Maps API support
   ============================================================================ */

const $ = (id) => document.getElementById(id);
const views = ["homeView", "authView", "dashboardView"];

// Runtime state
let mode = "live"; // "live" | "demo"
let selectedAuthRole = "employee"; // "employee" | "admin" | "superadmin"
const SUPER_ADMIN_ROLL_CODE = "11242504";
let currentUser = null;
let profile = null;
let auth = null;
let db = null;
let storage = null;
let liveReady = false;
let activePasswordResetCode = null;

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

// Map state
let leafletMap = null;
let leafletTileLayer = null;
let leafletMarkersGroup = null;
let selfLeafletMap = null;
let gMap = null;
let gMarkers = [];
let googleMapsLoaded = false;

const STREET_TILE_SOURCES = {
  street: {
    url: "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
    attr: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
  },
  dark: {
    url: "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png",
    attr: '&copy; OpenStreetMap contributors &copy; CARTO'
  },
  satellite: {
    url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
    attr: 'Tiles &copy; Esri &mdash; Source: Esri, Maxar, Earthstar Geographics'
  }
};

// Demo Sandbox seed state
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
      name: "Vinayak Sharma",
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
      sender: "Vinayak Sharma",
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
      accuracyMeters: 16,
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
      accuracyMeters: 22,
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
  window._toastTimer = setTimeout(() => t.classList.remove("show"), 3600);
}

function showAuthStatus(htmlMsg) {
  const box = $("authStatusBox");
  box.innerHTML = htmlMsg;
  box.classList.remove("hidden");
}

function clearAuthStatus() {
  const box = $("authStatusBox");
  box.innerHTML = "";
  box.classList.add("hidden");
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
function isApprovedAccount() {
  return mode === "demo" || profile?.approval === "approved";
}

function getTeamName(teamId, teamsList = []) {
  if (!teamId) return "Unassigned";
  const found = teamsList.find((t) => t.id === teamId);
  return found ? found.name : teamId.toUpperCase();
}

/* ============================================================================
   1. PERSISTENT 5-THEME SYSTEM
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
   2. FIREBASE INITIALIZATION & LIVE GMAIL AUTH + PASSWORD RESET LINK HANDLER
   ============================================================================ */
function initFirebase() {
  try {
    const cfg = window.FIREBASE_CONFIG;
    if (!cfg || !cfg.apiKey || cfg.apiKey.startsWith("PASTE_") || typeof firebase === "undefined") {
      $("envStatusText").textContent = "OFFLINE / DEMO";
      return false;
    }
    if (!firebase.apps.length) {
      firebase.initializeApp(cfg);
    }
    auth = firebase.auth();
    db = firebase.firestore();
    storage = firebase.storage ? firebase.storage() : null;
    liveReady = true;
    $("envStatusText").textContent = "FIREBASE LIVE";

    // Handle returning Firebase email action links (resetPassword or verifyEmail)
    handleIncomingFirebaseEmailAction();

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
        if (!user.emailVerified) return;
        const snap = await db.collection("employees").doc(user.uid).get();
        if (!snap.exists) return;
        profile = {
          uid: user.uid,
          ...snap.data(),
          email: user.email,
          emailVerified: user.emailVerified
        };
        await enterDashboard();
      } catch (err) {
        console.error("Firebase session restore error:", err);
      }
    });
    return true;
  } catch (err) {
    console.error("Firebase initialization error:", err);
    $("envStatusText").textContent = "FIREBASE ERROR";
    return false;
  }
}

async function handleIncomingFirebaseEmailAction() {
  if (!liveReady || !auth) return;
  const params = new URLSearchParams(window.location.search);
  const actionMode = params.get("mode");
  const oobCode = params.get("oobCode");
  if (!actionMode || !oobCode) return;

  if (actionMode === "resetPassword") {
    try {
      const email = await auth.verifyPasswordResetCode(oobCode);
      activePasswordResetCode = oobCode;
      openAuthPortal("live", "confirm-reset");
      $("resetTargetEmailLabel").textContent = email;
      showAuthStatus(`<strong>Verified Gmail Link:</strong> Enter and confirm your new password for <b>${escapeHtml(email)}</b>.`);
    } catch (err) {
      openAuthPortal("live", "reset");
      showAuthStatus(`<strong>Reset Link Expired or Invalid:</strong> ${escapeHtml(err.message)}. Please request a fresh Gmail reset link below.`);
    }
  } else if (actionMode === "verifyEmail") {
    try {
      await auth.applyActionCode(oobCode);
      openAuthPortal("live", "signin");
      showAuthStatus("<strong>Gmail Verified Successfully!</strong> Your email address is now verified. Sign in below to open your dashboard.");
      toast("Gmail verified! You can now sign in.");
    } catch (err) {
      openAuthPortal("live", "signin");
      showAuthStatus(`<strong>Verification Notice:</strong> ${escapeHtml(err.message)}`);
    }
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
    state.securityLogs = state.securityLogs.slice(0, 300);
    saveDemoDB(state);
  } else if (db && currentUser) {
    try {
      await db.collection("securityLogs").add({
        ...entry,
        uid: currentUser.uid,
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
      });
    } catch (e) {
      console.warn("Audit log write skipped:", e.message);
    }
  }
}

/* ============================================================================
   4. ROLE SLIDER, LIVE GMAIL SIGNUP, SIGN IN & FORGOT PASSWORD
   ============================================================================ */
function setAuthSliderRole(roleVal) {
  selectedAuthRole = roleVal;
  const order = ["employee", "admin", "superadmin"];
  const idx = Math.max(0, order.indexOf(roleVal));
  const thumb = $("roleSliderThumb");
  if (thumb) {
    thumb.style.transform = `translateX(${idx * 100}%)`;
  }
  document.querySelectorAll(".role-slide-opt").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.authrole === roleVal);
  });

  const isSuper = roleVal === "superadmin";
  if ($("signupSuperCodeWrap")) $("signupSuperCodeWrap").classList.toggle("hidden", !isSuper);
  if ($("loginSuperCodeWrap")) $("loginSuperCodeWrap").classList.toggle("hidden", !isSuper || mode === "demo");
  if ($("signupTeamWrap")) $("signupTeamWrap").classList.toggle("hidden", isSuper);

  if ($("signupRoleNotice")) {
    if (roleVal === "superadmin") {
      $("signupRoleNotice").innerHTML =
        `<strong>Super Admin Authorization:</strong> Enter Admin Code to register as <b>Vinayak Sharma (Super Admin)</b> with organisation-wide control.`;
    } else if (roleVal === "admin") {
      $("signupRoleNotice").innerHTML =
        `<strong>Team Admin Registration:</strong> Creates a single-team <b>Admin</b> account for the selected team after Gmail verification.`;
    } else {
      $("signupRoleNotice").innerHTML =
        `<strong>Employee Registration:</strong> Creates an <b>Employee</b> account assigned to your selected team after Gmail verification.`;
    }
  }

  if (mode === "demo") {
    $("loginEmail").value = roleVal;
    $("loginPassword").value = "demo1234";
  }
}

document.querySelectorAll(".role-slide-opt").forEach((btn) => {
  btn.onclick = () => setAuthSliderRole(btn.dataset.authrole);
});

function openAuthPortal(targetMode, defaultTab = "signin") {
  mode = targetMode;
  clearAuthStatus();
  $("resendVerify").classList.add("hidden");
  $("checkVerifyNow").classList.add("hidden");
  setAuthSliderRole(selectedAuthRole || "employee");

  if (mode === "demo") {
    $("authModeLabel").textContent = "ENVIRONMENT 02 • INTERACTIVE DEMO SANDBOX";
    $("authHeading").innerHTML = "Demo<br><span class='gradient-text'>Command Deck.</span>";
    $("authDesc").textContent = "Slide between Employee, Single-Team Admin, and Super Admin roles to explore all three dashboards locally.";
    $("signUpTab").classList.add("hidden");
    $("resetTab").classList.add("hidden");
    $("demoQuickPills").classList.remove("hidden");
    $("forgotPasswordBtn").classList.add("hidden");
    $("loginSuperCodeWrap").classList.add("hidden");
    switchAuthTab("signin");
  } else {
    $("authModeLabel").textContent = "ENVIRONMENT 01 • LIVE FIREBASE & GMAIL AUTH";
    $("authHeading").innerHTML = "Identity<br><span class='gradient-text'>Verification.</span>";
    $("authDesc").textContent = "Sign in, create a new account with role selection, or reset a forgotten password via live Gmail verification.";
    $("signUpTab").classList.remove("hidden");
    $("resetTab").classList.remove("hidden");
    $("demoQuickPills").classList.add("hidden");
    $("forgotPasswordBtn").classList.remove("hidden");
    switchAuthTab(defaultTab);
    if (!liveReady) {
      showAuthStatus("<strong>Notice:</strong> Firebase SDK could not connect. Check your internet connection.");
    }
  }
  showView("authView");
}

function switchAuthTab(tab) {
  const isSignIn = tab === "signin";
  const isSignUp = tab === "signup";
  const isReset = tab === "reset";
  const isConfirmReset = tab === "confirm-reset";

  $("signInForm").classList.toggle("hidden", !isSignIn);
  $("signUpForm").classList.toggle("hidden", !isSignUp);
  $("forgotPasswordForm").classList.toggle("hidden", !isReset);
  $("confirmNewPasswordForm").classList.toggle("hidden", !isConfirmReset);

  $("signInTab").classList.toggle("active", isSignIn);
  $("signUpTab").classList.toggle("active", isSignUp);
  $("resetTab").classList.toggle("active", isReset || isConfirmReset);

  // Hide role slider during password reset screens
  $("authRoleSliderWrap").classList.toggle("hidden", isReset || isConfirmReset);

  clearAuthStatus();
  if (isSignIn || isSignUp) {
    setAuthSliderRole(selectedAuthRole);
  }
}

$("liveSignInBtn").onclick = () => openAuthPortal("live", "signin");
$("liveSignUpBtn").onclick = () => openAuthPortal("live", "signup");
$("demoEnter").onclick = () => openAuthPortal("demo", "signin");
$("signInTab").onclick = () => switchAuthTab("signin");
$("signUpTab").onclick = () => switchAuthTab("signup");
$("resetTab").onclick = () => {
  const typedEmail = $("loginEmail").value.trim();
  if (typedEmail.includes("@")) $("resetEmailInput").value = typedEmail;
  switchAuthTab("reset");
};

$("forgotPasswordBtn").onclick = () => {
  const typedEmail = $("loginEmail").value.trim();
  if (typedEmail.includes("@")) $("resetEmailInput").value = typedEmail;
  switchAuthTab("reset");
};

$("backToSignInFromReset").onclick = () => switchAuthTab("signin");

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
    setAuthSliderRole(btn.dataset.demofill);
    $("loginEmail").value = btn.dataset.demofill;
    $("loginPassword").value = "demo1234";
  };
});

// FORGOT PASSWORD — STEP 1: SEND LIVE GMAIL RESET LINK
$("forgotPasswordForm").onsubmit = async (e) => {
  e.preventDefault();
  if (!liveReady || !auth) {
    showAuthStatus("Firebase is not connected. Check your internet connection.");
    return;
  }
  const email = $("resetEmailInput").value.trim();
  if (!email) return;

  try {
    $("sendResetLinkBtn").disabled = true;
    showAuthStatus("Dispatching password reset verification link to Gmail...");

    await auth.sendPasswordResetEmail(email, {
      url: window.location.href.split("?")[0].split("#")[0]
    });

    showAuthStatus(
      `<strong>Password Reset Link Sent to ${escapeHtml(email)}!</strong><br>` +
      `1. Open your Gmail inbox (check Primary and Spam/Promotions).<br>` +
      `2. Click the Firebase password reset link in the email.<br>` +
      `3. Enter your new password, then return here to Sign In.`
    );
    toast("Password reset link sent to your Gmail!");
  } catch (err) {
    showAuthStatus(`<strong>Reset Error:</strong> ${escapeHtml(err.message)}`);
  } finally {
    $("sendResetLinkBtn").disabled = false;
  }
};

// FORGOT PASSWORD — STEP 2: CONFIRM NEW PASSWORD FROM oobCode LINK
$("confirmNewPasswordForm").onsubmit = async (e) => {
  e.preventDefault();
  if (!liveReady || !auth || !activePasswordResetCode) {
    showAuthStatus("Invalid or missing reset token. Request a new reset link.");
    return;
  }
  const p1 = $("newResetPassword").value;
  const p2 = $("confirmResetPassword").value;
  if (p1 !== p2) {
    showAuthStatus("<strong>Password Mismatch:</strong> Both password fields must match.");
    return;
  }

  try {
    $("saveNewPasswordBtn").disabled = true;
    await auth.confirmPasswordReset(activePasswordResetCode, p1);
    activePasswordResetCode = null;
    window.history.replaceState({}, document.title, window.location.pathname);
    switchAuthTab("signin");
    showAuthStatus("<strong>New Password Saved!</strong> Your Gmail account password has been updated. Sign in below with your new password.");
    toast("Password updated successfully!");
  } catch (err) {
    showAuthStatus(`<strong>Could Not Update Password:</strong> ${escapeHtml(err.message)}`);
  } finally {
    $("saveNewPasswordBtn").disabled = false;
  }
};

// LIVE CREATE ACCOUNT WITH SLIDER ROLE + SUPER ADMIN CODE (11242504)
$("signUpForm").onsubmit = async (e) => {
  e.preventDefault();
  if (!liveReady) {
    showAuthStatus("Firebase is not connected. Verify your internet connection.");
    return;
  }
  let name = $("signupName").value.trim();
  const email = $("signupEmail").value.trim();
  const password = $("signupPassword").value;
  const chosenRole = selectedAuthRole;
  const chosenTeam = chosenRole === "superadmin" ? "" : ($("signupTeamSelect")?.value || "alpha");
  const enteredCode = ($("signupSuperCode")?.value || "").trim();

  if (chosenRole === "superadmin") {
    if (enteredCode !== SUPER_ADMIN_ROLL_CODE) {
      showAuthStatus("<strong>Access Denied:</strong> Invalid Admin Code. Only the authorized Super Admin roll code can unlock Super Admin registration.");
      return;
    }
    name = "Vinayak Sharma";
  }

  try {
    $("signUpSubmitBtn").disabled = true;
    showAuthStatus(`Creating ${chosenRole.toUpperCase()} account and dispatching Gmail verification link...`);

    const cred = await auth.createUserWithEmailAndPassword(email, password);
    currentUser = cred.user;
    await cred.user.updateProfile({ displayName: name });

    const userPayload = {
      uid: cred.user.uid,
      name,
      email,
      role: chosenRole,
      approval: "approved",
      teamId: chosenTeam,
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    };
    if (chosenRole === "superadmin") {
      userPayload.superAdminCode = enteredCode;
    }

    await db.collection("employees").doc(cred.user.uid).set(userPayload);

    await cred.user.sendEmailVerification({
      url: window.location.href.split("?")[0].split("#")[0]
    });

    await db.collection("securityLogs").add({
      uid: cred.user.uid,
      time: new Date().toISOString(),
      category: "Authentication",
      actor: email,
      role: chosenRole,
      teamId: chosenTeam,
      details: `Registered ${chosenRole.toUpperCase()} account & sent Gmail verification link`,
      status: "SUCCESS",
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    });

    showAuthStatus(
      `<strong>Verification Link Sent to ${escapeHtml(email)}!</strong><br>` +
      `Role Provisioned: <b>${chosenRole.toUpperCase()}</b>${chosenTeam ? ` (Team ${chosenTeam.toUpperCase()})` : " (Organisation-Wide)"}<br>` +
      `1. Open your Gmail inbox (check Primary &amp; Spam) and click the Firebase verification link.<br>` +
      `2. Click <b>"I Verified My Gmail — Continue"</b> below to open your ${chosenRole.toUpperCase()} dashboard.`
    );
    $("resendVerify").classList.remove("hidden");
    $("checkVerifyNow").classList.remove("hidden");
    toast("Verification link sent to Gmail!");
  } catch (err) {
    showAuthStatus(`<strong>Registration Error:</strong> ${escapeHtml(err.message)}`);
  } finally {
    $("signUpSubmitBtn").disabled = false;
  }
};

// RESEND GMAIL VERIFICATION EMAIL
$("resendVerify").onclick = async () => {
  try {
    if (auth && auth.currentUser) {
      await auth.currentUser.sendEmailVerification({
        url: window.location.href.split("?")[0].split("#")[0]
      });
      showAuthStatus(`<strong>Fresh Verification Link Sent!</strong> Check ${escapeHtml(auth.currentUser.email)} (including Spam folder).`);
      toast("Verification email re-sent.");
    } else {
      showAuthStatus("Enter your Gmail and password in Sign In first so Firebase can resend the verification link.");
    }
  } catch (err) {
    showAuthStatus(`<strong>Could not resend:</strong> ${escapeHtml(err.message)}`);
  }
};

// CHECK GMAIL VERIFICATION STATUS IMMEDIATELY
$("checkVerifyNow").onclick = async () => {
  if (!auth || !auth.currentUser) {
    switchAuthTab("signin");
    return;
  }
  try {
    await auth.currentUser.reload();
    if (!auth.currentUser.emailVerified) {
      showAuthStatus("<strong>Not Verified Yet:</strong> Please click the link inside your Gmail message first, then click again.");
      return;
    }
    const snap = await db.collection("employees").doc(auth.currentUser.uid).get();
    if (!snap.exists) {
      showAuthStatus("Profile document not found in Firestore.");
      return;
    }
    profile = {
      uid: auth.currentUser.uid,
      ...snap.data(),
      email: auth.currentUser.email,
      emailVerified: true
    };
    await logEvent("Authentication", `Gmail verified & opened ${profile.role.toUpperCase()} dashboard`, "SUCCESS");
    await enterDashboard();
  } catch (err) {
    showAuthStatus(`<strong>Error:</strong> ${escapeHtml(err.message)}`);
  }
};

// SIGN IN HANDLER (LIVE FIREBASE WITH ROLE SLIDER + DEMO SANDBOX)
$("signInForm").onsubmit = async (e) => {
  e.preventDefault();
  const identifier = $("loginEmail").value.trim();
  const password = $("loginPassword").value;

  if (mode === "demo") {
    const key = identifier.toLowerCase();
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
    const uid = demoKeyMap[key];
    if (password !== "demo1234" || !uid || !state.employees[uid]) {
      showAuthStatus("<strong>Invalid Demo Credentials:</strong> Use <code>employee</code>, <code>admin</code>, or <code>superadmin</code> with password <code>demo1234</code>.");
      return;
    }
    profile = { ...state.employees[uid] };
    currentUser = { uid: profile.uid, email: profile.email };
    await logEvent("Authentication", `Signed in to Demo Sandbox as ${profile.role.toUpperCase()}`, "SUCCESS");
    await enterDashboard();
    return;
  }

  if (!liveReady) {
    showAuthStatus("Firebase is not connected.");
    return;
  }

  const chosenRole = selectedAuthRole;
  const loginSuperCode = ($("loginSuperCode")?.value || "").trim();

  if (chosenRole === "superadmin" && loginSuperCode !== SUPER_ADMIN_ROLL_CODE) {
    showAuthStatus("<strong>Super Admin Verification Failed:</strong> Please enter the valid Admin Code to sign in as Super Admin.");
    return;
  }

  try {
    $("signInSubmitBtn").disabled = true;
    showAuthStatus("Authenticating with Firebase...");

    const cred = await auth.signInWithEmailAndPassword(identifier, password);
    currentUser = cred.user;
    await currentUser.reload();

    if (!currentUser.emailVerified) {
      showAuthStatus(
        `<strong>Gmail Verification Required:</strong> Your account <b>${escapeHtml(currentUser.email)}</b> is not verified yet.<br>` +
        `Please open Gmail and click the verification link sent by Firebase.`
      );
      $("resendVerify").classList.remove("hidden");
      $("checkVerifyNow").classList.remove("hidden");
      return;
    }

    const docRef = db.collection("employees").doc(currentUser.uid);
    let snap = await docRef.get();

    if (!snap.exists) {
      const newDoc = {
        uid: currentUser.uid,
        name: chosenRole === "superadmin" ? "Vinayak Sharma" : (currentUser.displayName || identifier.split("@")[0]),
        email: currentUser.email,
        role: chosenRole,
        approval: "approved",
        teamId: chosenRole === "superadmin" ? "" : "alpha",
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
      };
      if (chosenRole === "superadmin") newDoc.superAdminCode = loginSuperCode;
      await docRef.set(newDoc);
      snap = await docRef.get();
    } else if (chosenRole === "superadmin" && loginSuperCode === SUPER_ADMIN_ROLL_CODE) {
      await docRef.update({
        role: "superadmin",
        name: "Vinayak Sharma",
        approval: "approved",
        teamId: "",
        superAdminCode: loginSuperCode
      });
      snap = await docRef.get();
    } else if (snap.data().role !== chosenRole) {
      const updateObj = {
        role: chosenRole,
        approval: "approved"
      };
      if (chosenRole === "admin" && !snap.data().teamId) {
        updateObj.teamId = "alpha";
      }
      await docRef.update(updateObj);
      snap = await docRef.get();
    }

    profile = {
      uid: currentUser.uid,
      ...snap.data(),
      email: currentUser.email,
      emailVerified: currentUser.emailVerified
    };

    await logEvent("Authentication", `Live Firebase sign-in (${profile.role.toUpperCase()})`, "SUCCESS");
    await enterDashboard();
  } catch (err) {
    showAuthStatus(`<strong>Sign-In Failed:</strong> ${escapeHtml(err.message)}`);
  } finally {
    $("signInSubmitBtn").disabled = false;
  }
};

$("logoutBtn").onclick = async () => {
  await logEvent("Authentication", `Signed out (${getRole().toUpperCase()})`, "INFO");
  cleanupAllMedia();
  if (mode === "live" && auth) {
    await auth.signOut();
  }
  currentUser = null;
  profile = null;
  showView("homeView");
  toast("Signed out securely.");
};

/* ============================================================================
   5. DATA LAYER (UNIFIED LIVE FIRESTORE + DEMO SANDBOX QUERIES)
   ============================================================================ */
async function fetchTeams() {
  if (mode === "demo") {
    return getDemoDB().teams;
  }
  if (!isApprovedAccount()) return [];
  const snap = await db.collection("teams").get().catch(() => null);
  if (!snap) return [];
  if (snap.empty && isSuperAdmin()) {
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
      return all.filter((u) => u.teamId === profile.teamId || (!u.teamId && u.role === "employee"));
    }
    return all.filter((u) => u.uid === profile.uid || (u.teamId && u.teamId === profile.teamId && u.approval === "approved"));
  }

  if (!isApprovedAccount()) return [profile];

  if (isSuperAdmin()) {
    const snap = await db.collection("employees").get().catch(() => null);
    return snap ? snap.docs.map((d) => ({ uid: d.id, ...d.data() })) : [profile];
  }
  if (isAdmin()) {
    if (!profile.teamId) return [profile];
    const [teamSnap, unassignedSnap] = await Promise.all([
      db.collection("employees").where("teamId", "==", profile.teamId).get().catch(() => null),
      db.collection("employees").where("teamId", "==", "").get().catch(() => null)
    ]);
    const map = new Map();
    if (teamSnap) teamSnap.docs.forEach((d) => map.set(d.id, { uid: d.id, ...d.data() }));
    if (unassignedSnap) unassignedSnap.docs.forEach((d) => map.set(d.id, { uid: d.id, ...d.data() }));
    return Array.from(map.values());
  }
  if (!profile.teamId) return [profile];
  const snap = await db.collection("employees").where("teamId", "==", profile.teamId).get().catch(() => null);
  return snap ? snap.docs.map((d) => ({ uid: d.id, ...d.data() })) : [profile];
}

async function fetchBulletinsScoped() {
  if (mode === "demo") {
    const all = getDemoDB().bulletins;
    if (isSuperAdmin()) return all;
    return all.filter((b) => b.scope === "company" || (profile.teamId && b.teamId === profile.teamId));
  }
  if (!isApprovedAccount()) return [];
  const snap = await db.collection("bulletins").get().catch(() => null);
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
  if (!isApprovedAccount()) return [];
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
  if (mode === "demo") {
    const all = getDemoDB().locationCheckins;
    if (isSuperAdmin()) return all;
    if (isAdmin()) return all.filter((c) => c.teamId === profile.teamId);
    return all.filter((c) => c.uid === profile.uid);
  }
  if (!isApprovedAccount()) return [];
  let q = db.collection("locationCheckins");
  if (isEmployee()) {
    q = q.where("uid", "==", profile.uid);
  } else if (isAdmin()) {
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
  if (!isApprovedAccount()) return [];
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
  if (!isApprovedAccount()) return [];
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
   6. ROLE-ISOLATED DASHBOARD INITIALIZATION
   ============================================================================ */
const ROLE_NAV_CONFIG = {
  employee: [
    { id: "overview", label: "My Operator Overview" },
    { id: "verify", label: "Live GPS & Photo Verification" },
    { id: "comms", label: "Video Messages & Live Call" },
    { id: "bulletins", label: "Company & Team Bulletins" },
    { id: "tasks", label: "My Assigned Tasks" },
    { id: "logs", label: "My Activity History" }
  ],
  admin: [
    { id: "overview", label: "Team Lead Overview" },
    { id: "team-admin", label: "My Team & Evidence Reviews" },
    { id: "locations", label: "Team Street & Google Map" },
    { id: "comms", label: "Team Video & Live Calls" },
    { id: "bulletins", label: "Team Bulletins" },
    { id: "tasks", label: "Team Task Management" },
    { id: "logs", label: "Team Security Logs" }
  ],
  superadmin: [
    { id: "overview", label: "Organisation Overview" },
    { id: "org-control", label: "Teams, Admins & Employees" },
    { id: "locations", label: "Global Street & Google Map" },
    { id: "bulletins", label: "Company-Wide Bulletins" },
    { id: "tasks", label: "Cross-Team Tasks" },
    { id: "comms", label: "Executive Video & Calls" },
    { id: "logs", label: "Organisation SIEM Logs" }
  ]
};

async function enterDashboard() {
  showView("dashboardView");
  $("sessionModeBadge").textContent = mode === "demo" ? "DEMO SANDBOX" : "LIVE FIREBASE";

  const pending = mode === "live" && profile.approval !== "approved";
  $("pendingApprovalBanner").classList.toggle("hidden", !pending);

  const teams = await fetchTeams();
  const teamLabel = isSuperAdmin()
    ? "Organisation-Wide"
    : getTeamName(profile.teamId, teams);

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

  const navItems = pending
    ? [{ id: "overview", label: "My Account & Approval Status" }]
    : (ROLE_NAV_CONFIG[getRole()] || ROLE_NAV_CONFIG.employee);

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

  if (isEmployee()) {
    $("navScopeLabel").textContent = "EMPLOYEE CLEARANCE";
    $("dashRoleEyebrow").textContent = "EMPLOYEE SECURITY PORTAL";
    $("dashHeading").innerHTML = `Operator <span class="gradient-text">Deck.</span>`;
    $("dashSubtitle").textContent = "Submit live one-time GPS check-ins, photo verification, and collaborate with your assigned team.";
  } else if (isAdmin()) {
    $("navScopeLabel").textContent = `ADMIN • TEAM ${teamLabel.toUpperCase()}`;
    $("dashRoleEyebrow").textContent = `SINGLE-TEAM COMMAND • TEAM ${teamLabel.toUpperCase()}`;
    $("dashHeading").innerHTML = `Team <span class="gradient-text">Command.</span>`;
    $("dashSubtitle").textContent = `Isolated governance for Team ${teamLabel}. Approve members, review evidence, and inspect live street GPS pins.`;
  } else {
    $("navScopeLabel").textContent = "SUPER ADMIN • ORG CONTROL";
    $("dashRoleEyebrow").textContent = "ORGANISATION SECURITY COMMAND";
    $("dashHeading").innerHTML = `Global <span class="gradient-text">Control.</span>`;
    $("dashSubtitle").textContent = "Full organisation architecture, dynamic team management, Admin promotion, and global street-level GPS oversight.";
  }

  document.querySelectorAll(".admin-or-super").forEach((el) => {
    el.classList.toggle("hidden", isEmployee() || pending);
  });
  document.querySelectorAll(".super-only").forEach((el) => {
    el.classList.toggle("hidden", !isSuperAdmin() || pending);
  });

  $("profileName").textContent = profile.name || "—";
  $("profileEmail").textContent = profile.email || "—";
  $("profileRole").textContent = getRole().toUpperCase();
  $("profileTeam").textContent = teamLabel;
  $("profileVerified").textContent = profile.emailVerified ? "Verified (Gmail)" : "Unverified";
  $("profileApproval").textContent = (profile.approval || "pending").toUpperCase();
  $("editDisplayName").value = profile.name || "";

  const nowLocal = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  if ($("claimedPhotoTime") && !$("claimedPhotoTime").value) {
    $("claimedPhotoTime").value = nowLocal;
  }

  switchPanel("overview");
  await refreshAllWorkspaceData();
  if (!pending) startIncomingCallListener();
}

function switchPanel(panelId) {
  if (panelId === "locations" && isEmployee()) {
    toast("Access Denied: Organisation/Team GPS Map is restricted to Admin and Super Admin.");
    return;
  }
  if (panelId === "team-admin" && !isAdmin() && !isSuperAdmin()) {
    toast("Access Denied: Team management requires Admin clearance.");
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
  if (mode === "live" && auth?.currentUser && db) {
    const snap = await db.collection("employees").doc(auth.currentUser.uid).get();
    if (snap.exists) {
      profile = { uid: auth.currentUser.uid, ...snap.data(), email: auth.currentUser.email, emailVerified: auth.currentUser.emailVerified };
      await enterDashboard();
      toast("Profile & workspace synchronized from Firebase.");
      return;
    }
  }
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

  renderRoleKPIs({ teams, employees, tasks, locations, verifications, logs });
  renderQuickActions();
  renderOverviewPreviews(bulletins, logs);
  renderBulletins(bulletins, teams);
  renderTasks(tasks, teams);
  renderMyVerifications(verifications, locations);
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
    addCard("GMAIL & CLEARANCE", (profile.approval || "pending").toUpperCase(), "Firebase Auth verified");
    addCard("ASSIGNED TEAM", getTeamName(profile.teamId, teams).toUpperCase(), "Isolated team workspace");
    addCard("ACTIVE TASKS", String(openTasks), `${tasks.length} total assigned`);
    addCard("MY SUBMISSIONS", String(locations.length + verifications.length), `${locations.length} GPS • ${verifications.length} Photo`);
  } else if (isAdmin()) {
    const teamMembers = employees.filter((e) => e.teamId === profile.teamId);
    const pendingApprovals = teamMembers.filter((e) => e.approval === "pending").length;
    addCard("MANAGED TEAM", getTeamName(profile.teamId, teams).toUpperCase(), "Single-team authority");
    addCard("TEAM ROSTER", String(teamMembers.length), `${pendingApprovals} pending approval`);
    addCard("TEAM GPS CHECK-INS", String(locations.length), "Live street map pins");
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
  if (mode === "live" && profile.approval !== "approved") {
    box.innerHTML = `<div class="notice">Awaiting Admin or Super Admin approval. Click <b>Sync Data</b> in the top right after your administrator approves your account.</div>`;
    return;
  }

  const actions = isEmployee()
    ? [
        { label: "SUBMIT LIVE GPS / PHOTO CHECK-IN", panel: "verify", primary: true },
        { label: "OPEN VIDEO MESSAGES & WEBRTC CALL", panel: "comms", primary: false },
        { label: "VIEW MY ASSIGNED TASKS", panel: "tasks", primary: false }
      ]
    : isAdmin()
    ? [
        { label: "MANAGE MY TEAM & REVIEW EVIDENCE", panel: "team-admin", primary: true },
        { label: "OPEN TEAM STREET & GOOGLE MAP", panel: "locations", primary: false },
        { label: "PUBLISH TEAM BULLETIN OR TASK", panel: "bulletins", primary: false }
      ]
    : [
        { label: "MANAGE TEAMS, ADMINS & ROLES", panel: "org-control", primary: true },
        { label: "GLOBAL STREET & GOOGLE MAP OVERSIGHT", panel: "locations", primary: false },
        { label: "EXPORT ORGANISATION SIEM CSV", panel: "logs", primary: false }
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
   7. LIVE GPS CAPTURE + INSTANT STREET MAP PREVIEW + PHOTO VERIFICATION
   ============================================================================ */
function renderEmployeeSelfStreetMap(lat, lng, accuracyMeters) {
  const box = $("employeeSelfMapBox");
  box.classList.remove("hidden");

  if (typeof L !== "undefined") {
    if (!selfLeafletMap) {
      selfLeafletMap = L.map("employeeSelfMap").setView([lat, lng], 16);
      L.tileLayer(STREET_TILE_SOURCES.street.url, {
        maxZoom: 19,
        attribution: STREET_TILE_SOURCES.street.attr
      }).addTo(selfLeafletMap);
    } else {
      selfLeafletMap.setView([lat, lng], 16);
    }
    setTimeout(() => selfLeafletMap.invalidateSize(), 120);

    L.marker([lat, lng])
      .addTo(selfLeafletMap)
      .bindPopup(`<b>Your Verified Check-In</b><br>Lat: ${lat}, Lng: ${lng}<br>Accuracy: ±${accuracyMeters}m`)
      .openPopup();
    L.circle([lat, lng], { radius: accuracyMeters, color: "#ff6b35", fillOpacity: 0.15 }).addTo(selfLeafletMap);
  }
}

$("captureLocation").onclick = () => {
  if (!$("gpsConsentCheck").checked) {
    toast("Please check the voluntary consent box before capturing GPS.");
    return;
  }
  if (!navigator.geolocation) {
    $("locationOutput").textContent = "Geolocation API is not supported by this browser.";
    return;
  }
  if (!profile.teamId && !isSuperAdmin()) {
    toast("You must be assigned to a team before submitting a team GPS check-in.");
    return;
  }

  $("locationOutput").textContent = "Acquiring high-accuracy GPS fix from browser/device...";
  navigator.geolocation.getCurrentPosition(
    async (pos) => {
      const lat = Number(pos.coords.latitude.toFixed(6));
      const lng = Number(pos.coords.longitude.toFixed(6));
      const acc = Math.round(pos.coords.accuracy);
      const nowIso = new Date().toISOString();

      const record = {
        uid: profile.uid,
        name: profile.name,
        email: profile.email,
        teamId: profile.teamId || "org-hq",
        latitude: lat,
        longitude: lng,
        accuracyMeters: acc,
        consentGranted: true,
        createdAtStr: new Date().toLocaleString()
      };

      renderEmployeeSelfStreetMap(lat, lng, acc);

      $("locationOutput").innerHTML =
        `STATUS: LIVE GPS CHECK-IN RECORDED\n` +
        `LATITUDE : ${lat}\n` +
        `LONGITUDE: ${lng}\n` +
        `ACCURACY : ±${acc} meters\n` +
        `TIMESTAMP: ${nowIso}\n` +
        `GOOGLE MAPS LINK: <a href="https://www.google.com/maps?q=${lat},${lng}" target="_blank" rel="noopener" style="color:var(--accent2);">Open Exact Street Pin in Google Maps ↗</a>`;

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
        `Live voluntary GPS check-in (${lat}, ${lng}, ±${acc}m)`,
        "SUCCESS"
      );
      toast("Live GPS check-in captured & plotted on street map!");
      await refreshAllWorkspaceData();
    },
    (err) => {
      $("locationOutput").textContent =
        `GPS Error (${err.code}): ${err.message}\n` +
        `Tip: Ensure Location Services are enabled and you opened the site over http://localhost or https://.\n` +
        `You can use Option B (Photo Verification) if GPS is unavailable.`;
    },
    { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
  );
};

$("startCamera").onclick = async () => {
  try {
    photoCameraStream = await navigator.mediaDevices.getUserMedia({ video: true });
    $("cameraVideo").srcObject = photoCameraStream;
    $("cameraVideo").classList.remove("hidden");
    $("takeSnapshot").disabled = false;
    $("cameraMessage").textContent = "Camera active. Click Capture Frame when ready.";
  } catch (err) {
    $("cameraMessage").textContent = `Camera unavailable (${err.message}). Use "Upload Photo File" instead.`;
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
  $("cameraMessage").textContent = "Frame captured. Verify claimed date/time and submit.";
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
    $("cameraMessage").textContent = `Loaded "${file.name}". Ready to submit.`;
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
    toast("Capture a camera frame or select a photo file first.");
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
      `Submitted photo evidence (User-Claimed: ${claimedTime} | Server Upload: ${serverUploadTime})`,
      "SUCCESS"
    );

    pendingPhotoDataUrl = null;
    $("facePreview").classList.add("hidden");
    $("photoNote").value = "";
    $("cameraMessage").textContent = "Photo verification submitted for Team Admin review.";
    toast("Photo verification submitted.");
    await refreshAllWorkspaceData();
  } catch (err) {
    toast("Upload failed: " + err.message);
  } finally {
    $("submitPhotoEvidenceBtn").disabled = false;
  }
};

function renderMyVerifications(verifications, locations = []) {
  const box = $("myVerificationsList");
  if (!box) return;
  box.innerHTML = "";

  const myLocs = locations.filter((l) => l.uid === profile.uid);
  myLocs.forEach((l) => {
    const div = document.createElement("div");
    div.className = "item";
    div.innerHTML = `
      <div>
        <b>Live GPS Check-In (${l.latitude}, ${l.longitude})</b>
        <small>Accuracy: ±${l.accuracyMeters || "?"}m • Submitted: ${escapeHtml(l.createdAtStr || "")}</small>
      </div>
      <div class="item-actions">
        <a class="mini-btn" href="https://www.google.com/maps?q=${l.latitude},${l.longitude}" target="_blank" rel="noopener">GOOGLE MAPS ↗</a>
        <span class="badge good">RECORDED</span>
      </div>
    `;
    box.appendChild(div);
  });

  const mine = verifications.filter((v) => v.uid === profile.uid);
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

  if (!myLocs.length && !mine.length) {
    box.innerHTML = `<p class="muted">No GPS check-ins or photo verifications submitted yet.</p>`;
  }
}

/* ============================================================================
   8. RECORDED VIDEO MESSAGES & PEER-TO-PEER WEBRTC CALLS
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
    $("recStatusMsg").textContent = `Recording complete (${(recordedBlob.size / 1024).toFixed(1)} KB). Preview above and upload.`;
    stopRecCamera();
  };

  mediaRecorder.start();
  $("recStartBtn").disabled = true;
  $("recStopBtn").disabled = false;
  $("recStatusMsg").textContent = "Recording in progress...";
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
    $("recStatusMsg").textContent = "Video message uploaded.";
    toast("Video message submitted.");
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
    box.innerHTML = `<p class="muted">${mode === "demo" ? "No recorded video messages in this team channel yet." : "Live video submissions appear in the Team Evidence Audit Queue."}</p>`;
  }
}

/* ---------- WEBRTC LIVE CALLS ---------- */
function renderCallPeerOptions(employees) {
  const sel = $("callPeerSelect");
  if (!sel) return;
  sel.innerHTML = `<option value="">-- Select Team Member / Lead --</option>`;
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
    $("remoteCallLabel").textContent = "REMOTE (CONNECTED)";
  };
  return pc;
}

$("startCallBtn").onclick = async () => {
  const calleeUid = $("callPeerSelect").value;
  if (!calleeUid) {
    toast("Select a recipient from the dropdown first.");
    return;
  }

  try {
    await setupLocalCallMedia();
    await logEvent("Communications", `Initiated live WebRTC call to ${calleeUid}`, "INFO");

    if (mode === "demo") {
      $("remoteCallVideo").srcObject = localCallStream;
      $("remoteCallLabel").textContent = "DEMO LOOPBACK PREVIEW";
      $("callStatusMsg").textContent = "Demo mode: Local WebRTC camera/mic pipeline active. Use Live Firebase mode across two browser tabs/devices for real P2P calls.";
      return;
    }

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
    ? "MUTUAL CONSENT GRANTED (LIVE STREAM ONLY)"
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
  $("remoteCallLabel").textContent = "REMOTE (WAITING)";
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
   9. BULLETINS & TASKS (ROLE-SCOPED)
   ============================================================================ */
$("addBulletinBtn").onclick = () => {
  $("bulletinForm").classList.toggle("hidden");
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
  toast("Task assigned.");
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
  await logEvent("Task", `Updated task ${taskId} to ${newStatus.toUpperCase()}`, "SUCCESS", teamId);
  toast(`Task marked ${newStatus.replace("_", " ")}.`);
  await refreshAllWorkspaceData();
}

/* ============================================================================
   10. ADMIN PANEL (SINGLE-TEAM ISOLATED MANAGEMENT)
   ============================================================================ */
let cachedAdminEmployees = [];

function renderAdminTeamPanel(employees, verifications, teams) {
  cachedAdminEmployees = employees;
  const myTeamName = isSuperAdmin() ? "All Teams (Super Admin View)" : getTeamName(profile.teamId, teams);
  $("adminTeamHeader").textContent = `Team Roster & Approvals — ${myTeamName}`;

  renderAdminRosterTable();

  const poolBox = $("unassignedPoolList");
  poolBox.innerHTML = "";
  const unassigned = employees.filter((e) => e.role === "employee" && !e.teamId);
  unassigned.forEach((u) => {
    const div = document.createElement("div");
    div.className = "item";
    div.innerHTML = `<div><b>${escapeHtml(u.name)}</b><small>${escapeHtml(u.email)} • Status: ${escapeHtml((u.approval || "pending").toUpperCase())}</small></div>`;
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

  const evBox = $("adminEvidenceList");
  evBox.innerHTML = "";
  verifications.forEach((v) => {
    const badgeClass = v.status === "approved" ? "good" : v.status === "rejected" ? "bad" : "warn";
    const div = document.createElement("div");
    div.className = "item";
    div.innerHTML = `
      <div>
        <b>${escapeHtml(v.name)} (${escapeHtml((v.type || "photo").toUpperCase())})</b>
        <small>User-Claimed Time: <b>${escapeHtml(v.claimedTime || "N/A")}</b> | Server Upload Time: <b>${escapeHtml(v.serverUploadTime || "N/A")}</b></small>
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
    if (v.videoUrl) {
      const vidBtn = document.createElement("a");
      vidBtn.className = "mini-btn";
      vidBtn.href = v.videoUrl;
      vidBtn.target = "_blank";
      vidBtn.rel = "noopener";
      vidBtn.textContent = "PLAY VIDEO";
      acts.appendChild(vidBtn);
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
      <td><span class="badge ${badgeClass}">${escapeHtml((u.approval || "pending").toUpperCase())}</span></td>
      <td class="item-actions"></td>
    `;
    const tdAct = tr.querySelector("td.item-actions");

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
  toast(`Employee status set to ${status.toUpperCase()}.`);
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
   11. SUPER ADMIN PANEL (ORGANISATION-WIDE CONTROL)
   ============================================================================ */
let cachedOrgTeams = [];
let cachedOrgEmployees = [];

function renderSuperAdminPanel(teams, employees) {
  cachedOrgTeams = teams;
  cachedOrgEmployees = employees;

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
      toast("Team already exists.");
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
    toast(`Cannot delete Team ${teamName}: ${assignedCount} user(s) still assigned.`);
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
  await logEvent("Access Control", `Super Admin demoted ${name} to Employee`, "WARNING");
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
   12. REAL INTERACTIVE STREET MAP & GOOGLE MAPS OVERSIGHT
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
    $("mapScopeEyebrow").textContent = `TEAM ${getTeamName(profile.teamId, teams).toUpperCase()} STREET MAP OVERSIGHT`;
    $("mapScopeDesc").textContent = "Real street-level GPS pins for voluntary check-ins submitted strictly by your assigned team.";
  } else {
    $("mapScopeEyebrow").textContent = "ORGANISATION-WIDE STREET & GOOGLE MAP OVERSIGHT";
    $("mapScopeDesc").textContent = "Real street-level GPS pins across all teams. Filter by team, employee, or switch map tile layers.";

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

  const listBox = $("locationList");
  listBox.innerHTML = "";
  filtered.forEach((loc) => {
    const div = document.createElement("div");
    div.className = "item";
    div.innerHTML = `
      <div>
        <b>${escapeHtml(loc.name || loc.email)}</b> <span class="badge accent">Team ${escapeHtml(getTeamName(loc.teamId, teams))}</span>
        <small>GPS Coordinates: <b>${loc.latitude}, ${loc.longitude}</b> (±${loc.accuracyMeters || "?"}m) • Consent: Explicit • Submitted: ${escapeHtml(loc.createdAtStr || "")}</small>
      </div>
      <div class="item-actions">
        <button type="button" class="mini-btn" data-zoomlat="${loc.latitude}" data-zoomlng="${loc.longitude}">ZOOM ON MAP</button>
        <a class="mini-btn good" href="https://www.google.com/maps?q=${loc.latitude},${loc.longitude}" target="_blank" rel="noopener">OPEN GOOGLE MAPS ↗</a>
      </div>
    `;
    div.querySelector("[data-zoomlat]").onclick = () => {
      if (leafletMap) leafletMap.setView([Number(loc.latitude), Number(loc.longitude)], 16);
      if (gMap) {
        gMap.setCenter({ lat: Number(loc.latitude), lng: Number(loc.longitude) });
        gMap.setZoom(16);
      }
    };
    listBox.appendChild(div);
  });
  if (!filtered.length) {
    listBox.innerHTML = `<p class="muted">No voluntary location check-ins match the selected filter.</p>`;
  }

  const hasGoogleMaps = await loadGoogleMapsScript();
  if (hasGoogleMaps && window.google?.maps) {
    $("streetMapCanvas").classList.add("hidden");
    $("googleMapCanvas").classList.remove("hidden");
    $("mapProviderNote").textContent = "Google Maps JavaScript API active. Showing real street-level pins for voluntary check-ins.";

    if (!gMap) {
      gMap = new google.maps.Map($("googleMapCanvas"), {
        center: { lat: 28.6139, lng: 77.2090 },
        zoom: 6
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
      if (filtered.length === 1) gMap.setZoom(15);
    }
  } else if (typeof L !== "undefined") {
    $("googleMapCanvas").classList.add("hidden");
    $("streetMapCanvas").classList.remove("hidden");

    const layerKey = $("mapLayerSelect")?.value || "street";
    const tileSpec = STREET_TILE_SOURCES[layerKey] || STREET_TILE_SOURCES.street;

    if (!leafletMap) {
      leafletMap = L.map("streetMapCanvas").setView([28.6139, 77.2090], 6);
      leafletMarkersGroup = L.layerGroup().addTo(leafletMap);
    }

    if (leafletTileLayer) {
      leafletMap.removeLayer(leafletTileLayer);
    }
    leafletTileLayer = L.tileLayer(tileSpec.url, {
      maxZoom: 19,
      attribution: tileSpec.attr
    }).addTo(leafletMap);

    setTimeout(() => leafletMap.invalidateSize(), 120);
    leafletMarkersGroup.clearLayers();

    const latLngs = [];
    filtered.forEach((loc) => {
      const lat = Number(loc.latitude);
      const lng = Number(loc.longitude);
      latLngs.push([lat, lng]);

      const marker = L.marker([lat, lng]).addTo(leafletMarkersGroup);
      marker.bindPopup(
        `<div style="font-family:Inter,sans-serif;font-size:12px;line-height:1.5;">` +
        `<strong>${escapeHtml(loc.name)}</strong><br>` +
        `Team: <b>${escapeHtml(getTeamName(loc.teamId, teams))}</b><br>` +
        `Coords: ${lat}, ${lng} (±${loc.accuracyMeters || "?"}m)<br>` +
        `Time: ${escapeHtml(loc.createdAtStr || "")}<br>` +
        `<a href="https://www.google.com/maps?q=${lat},${lng}" target="_blank" rel="noopener">Open in Google Maps ↗</a>` +
        `</div>`
      );
      if (loc.accuracyMeters) {
        L.circle([lat, lng], {
          radius: Number(loc.accuracyMeters),
          color: "#ff6b35",
          fillOpacity: 0.14
        }).addTo(leafletMarkersGroup);
      }
    });

    if (latLngs.length === 1) {
      leafletMap.setView(latLngs[0], 15);
    } else if (latLngs.length > 1) {
      leafletMap.fitBounds(latLngs, { padding: [40, 40] });
    }

    $("mapProviderNote").textContent =
      "Interactive Street Map active (zoomable roads, landmarks & satellite layers + direct Google Maps links).";
  }
}

if ($("mapTeamFilter")) $("mapTeamFilter").onchange = renderLocationsAndMap;
if ($("mapEmployeeSearch")) $("mapEmployeeSearch").oninput = renderLocationsAndMap;
if ($("mapLayerSelect")) $("mapLayerSelect").onchange = renderLocationsAndMap;
if ($("recenterMapBtn")) $("recenterMapBtn").onclick = renderLocationsAndMap;

/* ============================================================================
   13. SECURITY LOGS & CSV EXPORT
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
  a.download = `cyber-deck-2.0-pro-audit-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(a.href);
  toast(`Exported ${rows.length} security log record(s).`);
};

/* ============================================================================
   BOOT APPLICATION
   ============================================================================ */
initTheme();
initFirebase();
