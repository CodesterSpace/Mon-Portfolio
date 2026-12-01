/**
 * Initialisation Firebase.
 *
 * La configuration Web n'est pas un secret : elle est faite pour être publique.
 * La sécurité repose sur les règles Firestore (voir firestore.rules).
 *
 * Analytics est chargé à la demande, et uniquement en production, pour ne pas
 * alourdir les visites locales pendant le développement.
 */
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyBcgb1VoKJ6REDmETPbfrru18EKwyHhyVo",
  authDomain: "mon-portfolio-6add3.firebaseapp.com",
  projectId: "mon-portfolio-6add3",
  storageBucket: "mon-portfolio-6add3.firebasestorage.app",
  messagingSenderId: "515775192526",
  appId: "1:515775192526:web:9205ab50f7bca42ffc1f9f",
  measurementId: "G-WNB007P14D",
};

export const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);

async function initAnalytics() {
  const isProductionHost =
    location.protocol.startsWith("http") &&
    !["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);

  if (!isProductionHost) return null;

  try {
    const { getAnalytics, isSupported } = await import(
      "https://www.gstatic.com/firebasejs/13.4.0/firebase-analytics.js"
    );
    if (!(await isSupported())) return null;
    return getAnalytics(app);
  } catch (error) {
    console.warn("[firebase] Analytics indisponible.", error);
    return null;
  }
}

/* Démarre en arrière-plan, sans bloquer le rendu. */
export const analyticsReady = initAnalytics();
