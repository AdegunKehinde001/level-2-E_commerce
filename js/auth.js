// Authentication Functions
let currentUser = null;
let database = null;

// Initialize database when Firebase is ready
function getDatabase() {
  if (!database) {
    database = firebase.database();
  }
  return database;
}

// Get user role from sessionStorage
function getUserRole() {
  return sessionStorage.getItem("userRole") || "customer";
}

// Check if user is already logged in
function checkAuthState() {
  firebase.auth().onAuthStateChanged((user) => {
    currentUser = user;
    if (user) {
      // User is signed in
      redirectBasedOnRole();
    }
  });
}

// Sign Up Function
async function signUp(email, password, fullName) {
  try {
    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      showAlert("Please enter a valid email address", "error");
      throw new Error("Invalid email format");
    }

    // Create user in Firebase Authentication
    const userCredential = await firebase
      .auth()
      .createUserWithEmailAndPassword(email, password);
    const user = userCredential.user;

    const db = getDatabase();
    // Save additional user info in Realtime Database
    await db.ref("users/" + user.uid).set({
      uid: user.uid,
      email: email,
      fullName: fullName,
      role: getUserRole(),
      createdAt: new Date().getTime(),
      cart: [],
    });

    showAlert("Account created successfully!", "success");
    redirectBasedOnRole();
    return user;
  } catch (error) {
    console.error("Signup error:", error);

    // Provide user-friendly error messages
    let errorMessage = error.message;
    if (error.code === "auth/email-already-in-use") {
      errorMessage =
        "This email is already registered. Please sign in instead.";
    } else if (error.code === "auth/invalid-email") {
      errorMessage = "Please enter a valid email address.";
    } else if (error.code === "auth/weak-password") {
      errorMessage =
        "Password is too weak. Use at least 6 characters with numbers/symbols.";
    } else if (error.code === "auth/operation-not-allowed") {
      errorMessage = "Email/password signup is not enabled. Contact admin.";
    }

    showAlert(errorMessage, "error");
    throw error;
  }
}

// Sign In Function
async function signIn(email, password) {
  try {
    const userCredential = await firebase
      .auth()
      .signInWithEmailAndPassword(email, password);
    const user = userCredential.user;

    const db = getDatabase();
    // Get user role from database
    const snapshot = await db.ref("users/" + user.uid).once("value");
    const userData = snapshot.val();

    if (userData && userData.role) {
      // Set role in sessionStorage based on actual stored role
      console.log("User role from Firebase:", userData.role);
      sessionStorage.setItem("userRole", userData.role);
      console.log(
        "Redirecting to:",
        userData.role === "client"
          ? "admin-panel.html"
          : "customer-dashboard.html",
      );
      showAlert("Signed in successfully!", "success");
      redirectBasedOnRole();
      return user;
    } else {
      await firebase.auth().signOut();
      showAlert("User account not found. Please sign up.", "error");
      throw new Error("User data not found");
    }
  } catch (error) {
    console.error("Signin error:", error);

    // Provide user-friendly error messages
    let errorMessage = error.message;
    if (error.code === "auth/user-not-found") {
      errorMessage = "No account found with this email. Please sign up.";
    } else if (error.code === "auth/wrong-password") {
      errorMessage = "Incorrect password. Please try again.";
    } else if (error.code === "auth/invalid-email") {
      errorMessage = "Please enter a valid email address.";
    } else if (error.code === "auth/user-disabled") {
      errorMessage = "This account has been disabled.";
    } else if (error.message === "Role mismatch") {
      errorMessage =
        "This email is registered for a different role. Please sign in with the correct role.";
    }

    showAlert(errorMessage, "error");
    throw error;
  }
}

// Sign Out Function
async function signOut() {
  try {
    await firebase.auth().signOut();
    sessionStorage.removeItem("userRole");
    currentUser = null;
    window.location.href = "../index.html";
  } catch (error) {
    showAlert(error.message, "error");
  }
}

// Redirect based on role
function redirectBasedOnRole() {
  if (getUserRole() === "client") {
    window.location.href = "admin-panel.html";
  } else {
    window.location.href = "customer-dashboard.html";
  }
}

// Get current user data
async function getCurrentUserData() {
  if (!currentUser) return null;

  try {
    const db = getDatabase();
    const snapshot = await db.ref("users/" + currentUser.uid).once("value");
    return snapshot.val();
  } catch (error) {
    console.error("Error getting user data:", error);
    return null;
  }
}

// Update user data
async function updateUserData(updates) {
  if (!currentUser) return;

  try {
    const db = getDatabase();
    await db.ref("users/" + currentUser.uid).update(updates);
    return true;
  } catch (error) {
    console.error("Error updating user data:", error);
    return false;
  }
}

// Show Alert Helper
function showAlert(message, type = "info") {
  const alertDiv = document.getElementById("alert");
  if (!alertDiv) {
    const newAlertDiv = document.createElement("div");
    newAlertDiv.id = "alert";
    newAlertDiv.className = `alert alert-${type} show`;
    newAlertDiv.textContent = message;
    document.body.insertBefore(newAlertDiv, document.body.firstChild);

    setTimeout(() => {
      newAlertDiv.remove();
    }, 4000);
  }
}
