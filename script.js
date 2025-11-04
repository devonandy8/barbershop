import { initializeApp } from "https://www.gstatic.com/firebasejs/12.4.0/firebase-app.js";
import {
  getFirestore,
  collection,
  addDoc,
  serverTimestamp,
} from "https://www.gstatic.com/firebasejs/12.4.0/firebase-firestore.js";

// Firebase config (already provided)
const firebaseConfig = {
  apiKey: "AIzaSyADb97arh9SofByo3Q0WWdQTMWw-G1ZAgs",
  authDomain: "cuts-f4580.firebaseapp.com",
  projectId: "cuts-f4580",
  storageBucket: "cuts-f4580.firebasestorage.app",
  messagingSenderId: "727997485873",
  appId: "1:727997485873:web:11f5c16c2a1892099e5610",
  measurementId: "G-B4770JP02E",
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

// --- Booking Form Logic ---
const bookingSection = document.querySelector("#booking");
const nextButton = document.querySelector("#next-button");
const backButton = document.querySelector("#back-button");
let currentStep = 1;

// safe element getters
function $id(id) { return document.getElementById(id); }

function showStep(step) {
  const steps = Array.from(document.querySelectorAll(".booking-step"));
  steps.forEach((el, i) => el.classList.toggle("hidden", i + 1 !== step));
  currentStep = step;

  // update progress indicators: active for current, completed for previous
  const indicators = Array.from(document.querySelectorAll(".progress-step"));
  indicators.forEach((ind, i) => {
    const idx = i + 1;
    ind.classList.toggle("active", idx === step);
    ind.classList.toggle("completed", idx < step);
  });

  if (backButton) backButton.classList.toggle("hidden", step === 1);
  if (nextButton) {
    nextButton.disabled = true; // require selection/time/email per step
    nextButton.textContent = step === 3 ? "Confirm" : "Next";
  }
}
showStep(currentStep);

// --- Selection logic ---
// only toggle selected state and enable Next — DO NOT auto-advance
document.querySelectorAll(".option-card").forEach((card) => {
  card.addEventListener("click", () => {
    const parentStep = card.closest(".booking-step");
    if (!parentStep) return;
    parentStep.querySelectorAll(".option-card").forEach((c) =>
      c.classList.remove("selected")
    );
    card.classList.add("selected");

    // enable next only if requirement for this step satisfied
    if (nextButton) nextButton.disabled = false;
  });
});

// --- Time selection ---
document.querySelectorAll(".time-slot").forEach((slot) => {
  slot.addEventListener("click", () => {
    document.querySelectorAll(".time-slot").forEach((s) =>
      s.classList.remove("selected")
    );
    slot.classList.add("selected");
    if (nextButton) nextButton.disabled = false;
  });
});

// --- Next / Back buttons ---
if (nextButton) {
  nextButton.addEventListener("click", async () => {
    if (currentStep < 3) {
      showStep(currentStep + 1);
    } else {
      await submitBooking();
    }
  });
}
if (backButton) {
  backButton.addEventListener("click", () => showStep(Math.max(1, currentStep - 1)));
}

// helper to clear booking UI
function clearBookingSelections() {
  document.querySelectorAll(".option-card.selected").forEach((el) =>
    el.classList.remove("selected")
  );
  document.querySelectorAll(".time-slot.selected").forEach((el) =>
    el.classList.remove("selected")
  );
  const emailEl = $id("appointment-email");
  const dateEl = $id("appointment-date");
  if (emailEl) emailEl.value = "";
  if (dateEl) dateEl.value = "";
  // reset progress indicators and UI
  showStep(1);
  if (nextButton) nextButton.disabled = true;
}

// --- Submit Booking ---
async function submitBooking() {
  const emailEl = $id("appointment-email");
  const dateEl = $id("appointment-date");
  const email = emailEl?.value?.trim();
  const date = dateEl?.value;
  const time = document.querySelector(".time-slot.selected")?.dataset?.time;
  const service =
    document.querySelector(".option-card.selected[data-service]")?.dataset
      ?.service;
  const barber =
    document.querySelector(".option-card.selected[data-barber]")?.dataset
      ?.barber;

  if (!email || !date || !time || !service || !barber) {
    alert("Please complete all fields!");
    return;
  }

  try {
    // Save booking to Firestore
    await addDoc(collection(db, "bookings"), {
      email,
      date,
      time,
      service,
      barber,
      createdAt: serverTimestamp(),
      status: "pending",
    });

    // Send email using Formspree (keeps existing flow)
    fetch("https://formspree.io/f/mblpdkgr", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email,
        service,
        barber,
        date,
        time,
        _subject: "Your Booking Confirmation",
      }),
    }).catch((err) => console.error("Formspree error:", err));

    alert("Booking confirmed! A confirmation email will be sent.");

    // reset UI and step
    clearBookingSelections();
  } catch (err) {
    console.error(err);
    alert("Failed to save booking. Please try again.");
  }
}
