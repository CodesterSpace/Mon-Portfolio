/**
 * Formulaire de contact : validation côté client puis écriture Firestore
 * dans la collection « messages » (création autorisée par firestore.rules).
 */
import {
  addDoc,
  collection,
  serverTimestamp,
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

import { db } from "./firebase-init.js";
import { renderSocials } from "./ui.js";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const COOLDOWN_MS = 30_000;
const STORAGE_KEY = "portfolio:last-message";

function setStatus(status, text, type = "") {
  if (!status) return;
  status.textContent = text;
  status.className = `form-status${type ? ` is-${type}` : ""}`;
}

function readCooldown() {
  try {
    return Number(localStorage.getItem(STORAGE_KEY)) || 0;
  } catch {
    return 0;
  }
}

function writeCooldown() {
  try {
    localStorage.setItem(STORAGE_KEY, String(Date.now()));
  } catch {
    /* mode privé : le délai anti-spam ne persiste pas */
  }
}

function clearError(input) {
  const field = input.closest(".field");
  field?.classList.remove("has-error");
  field?.querySelector(".field-error")?.remove();
}

function showError(input, message) {
  const field = input.closest(".field");
  if (!field) return;
  field.classList.add("has-error");
  const error = document.createElement("p");
  error.className = "field-error";
  error.textContent = message;
  field.append(error);
}

function validate(form) {
  const inputs = Array.from(form.querySelectorAll("input[required], textarea[required]"));
  let firstInvalid = null;

  inputs.forEach((input) => {
    clearError(input);

    const value = input.value.trim();
    let message = "";

    if (!value) {
      message = "Ce champ est obligatoire.";
    } else if (input.type === "email" && !EMAIL_PATTERN.test(value)) {
      message = "Veuillez saisir une adresse e-mail valide.";
    } else if (input.minLength > 0 && value.length < input.minLength) {
      message = `Au moins ${input.minLength} caractères.`;
    }

    if (message) {
      showError(input, message);
      if (!firstInvalid) firstInvalid = input;
    }
  });

  firstInvalid?.focus();
  return !firstInvalid;
}

export function initContact(site) {
  const form = document.getElementById("contact-form");
  if (!form) return;

  const status = document.getElementById("contact-status");
  const submit = form.querySelector('button[type="submit"]');
  const submitLabel = submit ? submit.innerHTML : "";

  const emailLink = document.getElementById("contact-email");
  if (emailLink) {
    if (site?.email) {
      emailLink.href = `mailto:${site.email}`;
      emailLink.textContent = site.email;
      emailLink.hidden = false;
    } else {
      emailLink.hidden = true;
    }
  }

  renderSocials(document.getElementById("contact-socials"), site?.socials);

  form.addEventListener("input", (event) => {
    if (event.target.matches("input, textarea")) clearError(event.target);
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    setStatus(status, "");

    if (!validate(form)) {
      setStatus(status, "Merci de vérifier les champs en rouge.", "error");
      return;
    }

    /* Champ piège invisible : rempli uniquement par les robots. */
    const honeypot = form.elements.namedItem("website");
    if (honeypot?.value) {
      form.reset();
      setStatus(status, "Message envoyé — merci !", "success");
      return;
    }

    if (Date.now() - readCooldown() < COOLDOWN_MS) {
      setStatus(
        status,
        "Merci de patienter quelques secondes avant un nouvel envoi.",
        "error"
      );
      return;
    }

    const payload = {
      name: form.elements.namedItem("name").value.trim(),
      email: form.elements.namedItem("email").value.trim(),
      subject: form.elements.namedItem("subject").value.trim(),
      message: form.elements.namedItem("message").value.trim(),
      createdAt: serverTimestamp(),
    };

    if (submit) {
      submit.disabled = true;
      submit.textContent = "Envoi en cours…";
    }
    setStatus(status, "Envoi du message…");

    try {
      await addDoc(collection(db, "messages"), payload);
      writeCooldown();
      form.reset();
      setStatus(
        status,
        "Message envoyé — merci ! Je vous réponds sous 48 h.",
        "success"
      );
    } catch (error) {
      console.error("[contact] Échec de l'envoi :", error);
      const fallback = site?.email
        ? ` Vous pouvez aussi écrire directement à ${site.email}.`
        : "";
      setStatus(
        status,
        `L'envoi a échoué.${fallback} Réessayez dans un instant.`,
        "error"
      );
    } finally {
      if (submit) {
        submit.disabled = false;
        submit.innerHTML = submitLabel;
      }
    }
  });
}
