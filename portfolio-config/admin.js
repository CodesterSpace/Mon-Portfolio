/**
 * Administration du portfolio.
 *
 * Connexion Firebase Auth (e-mail + mot de passe), puis lecture et écriture
 * Firestore. L'accès est doublement protégé :
 *   1. côté page : seul ADMIN_EMAIL peut ouvrir l'interface ;
 *   2. côté serveur : firestore.rules n'autorise les écritures qu'à ce compte.
 *
 * Aucune donnée n'est chargée avant la connexion.
 */
import { app, db } from "../js/firebase-init.js";
import {
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  writeBatch,
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";
import {
  clamp,
  escapeHtml,
  formatDate,
  safeUrl,
  slugify,
  toDate,
} from "../js/utils.js";

/* Adresse autorisée. Doit être identique à celle de firestore.rules. */
const ADMIN_EMAIL = "iboufreshboy@gmail.com";

/* Adresse publique de contact proposée par défaut lors de la création du profil. */
const CONTACT_EMAIL = "ibrahima.diallo1701@gmail.com";

const auth = getAuth(app);

const els = {
  loading: document.getElementById("loading"),
  login: document.getElementById("login-view"),
  loginForm: document.getElementById("login-form"),
  loginError: document.getElementById("login-error"),
  app: document.getElementById("app-view"),
  panel: document.getElementById("panel"),
  tabs: document.getElementById("tabs"),
  messagesCount: document.getElementById("messages-count"),
  sessionActions: document.getElementById("session-actions"),
  userEmail: document.querySelector("[data-user-email]"),
  logout: document.getElementById("logout-button"),
  dialog: document.getElementById("dialog"),
  dialogTitle: document.getElementById("dialog-title"),
  dialogBody: document.getElementById("dialog-body"),
  dialogClose: document.getElementById("dialog-close"),
  toast: document.getElementById("toast"),
};

let currentView = "profile";
let currentItems = [];
let loginMessage = "";
let toastTimer = null;

/* ------------------------------------------------------------------ */
/* Utilitaires                                                         */
/* ------------------------------------------------------------------ */

function toast(message, kind = "success") {
  els.toast.textContent = message;
  els.toast.dataset.kind = kind;
  els.toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    els.toast.hidden = true;
  }, 4500);
}

function failure(error, fallback) {
  const message = String(error?.message || "");
  console.error("[admin]", error);
  if (message.includes("permission") || message.includes("Permission")) {
    return "Permission refusée : vérifiez que les règles Firestore sont déployées.";
  }
  return fallback || "Opération impossible. Réessayez.";
}

function number(value, fallback = 0) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function dateValue(value) {
  const date = toDate(value);
  return date ? date.toISOString().slice(0, 10) : "";
}

function timeValue(value) {
  return toDate(value)?.getTime() || 0;
}

function parseLines(value) {
  return String(value || "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => line.split("|").map((part) => part.trim()));
}

async function loadCollection(name) {
  const snapshot = await getDocs(collection(db, name));
  return snapshot.docs.map((item) => ({ id: item.id, ...item.data() }));
}

/* ------------------------------------------------------------------ */
/* Authentification                                                    */
/* ------------------------------------------------------------------ */

function authErrorMessage(error) {
  const code = String(error?.code || "");
  if (
    code.includes("invalid-credential") ||
    code.includes("wrong-password") ||
    code.includes("user-not-found")
  ) {
    return "E-mail ou mot de passe incorrect.";
  }
  if (code.includes("invalid-email")) return "Adresse e-mail invalide.";
  if (code.includes("too-many-requests")) {
    return "Trop de tentatives. Réessayez dans quelques minutes.";
  }
  if (code.includes("operation-not-allowed")) {
    return "La connexion e-mail / mot de passe n'est pas activée dans Firebase.";
  }
  if (
    code.includes("configuration-not-found") ||
    String(error?.message || "").includes("CONFIGURATION_NOT_FOUND")
  ) {
    return "Firebase Authentication n'est pas encore configuré : activez « E-mail / mot de passe » dans la console Firebase.";
  }
  if (code.includes("network-request-failed")) {
    return "Connexion réseau impossible. Vérifiez votre connexion.";
  }
  return "Connexion impossible. Réessayez.";
}

function showLogin(message) {
  els.loading.hidden = true;
  els.app.hidden = true;
  els.login.hidden = false;
  els.sessionActions.hidden = true;
  els.loginError.textContent = message ?? loginMessage;
  loginMessage = "";

  /* Ne pas laisser de contenu privé dans le DOM après déconnexion. */
  if (els.dialog.open) els.dialog.close();
  els.panel.replaceChildren();
  currentItems = [];
  els.messagesCount.hidden = true;
}

function showApp(user) {
  els.loading.hidden = true;
  els.login.hidden = true;
  els.app.hidden = false;
  els.sessionActions.hidden = false;
  els.userEmail.textContent = user.email || "";
}

onAuthStateChanged(auth, async (user) => {
  if (!user) {
    showLogin();
    return;
  }

  if (String(user.email || "").toLowerCase() !== ADMIN_EMAIL) {
    loginMessage = "Ce compte n'a pas accès à l'administration.";
    await signOut(auth);
    return;
  }

  showApp(user);
  openView(currentView);
});

els.loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const data = new FormData(els.loginForm);
  const button = els.loginForm.querySelector('button[type="submit"]');
  els.loginError.textContent = "";
  button.disabled = true;
  button.textContent = "Connexion…";

  try {
    await signInWithEmailAndPassword(
      auth,
      String(data.get("email") || "").trim(),
      String(data.get("password") || "")
    );
  } catch (error) {
    els.loginError.textContent = authErrorMessage(error);
  } finally {
    button.disabled = false;
    button.textContent = "Se connecter";
  }
});

els.logout.addEventListener("click", () => {
  signOut(auth);
  els.loginForm.reset();
});

/* ------------------------------------------------------------------ */
/* Navigation                                                          */
/* ------------------------------------------------------------------ */

els.tabs.addEventListener("click", (event) => {
  const button = event.target.closest("[data-view]");
  if (!button) return;
  openView(button.dataset.view);
});

function setActiveTab(view) {
  els.tabs.querySelectorAll(".tab").forEach((tab) => {
    tab.classList.toggle("is-active", tab.dataset.view === view);
  });
}

async function openView(view) {
  currentView = view;
  setActiveTab(view);
  els.panel.innerHTML = '<p class="loading">Chargement…</p>';

  try {
    if (view === "profile") await renderProfile();
    else if (view === "messages") await renderMessages();
    else await renderCollection(view);
  } catch (error) {
    els.panel.innerHTML = `<p class="empty">${escapeHtml(failure(error))}</p>`;
  }
}

els.panel.addEventListener("click", (event) => {
  const target = event.target.closest(
    "[data-action], [data-edit], [data-delete], [data-read]"
  );
  if (!target) return;

  if (target.dataset.action === "new") openEditor(currentView);
  else if (target.dataset.action === "edit-profile") openProfileEditor();
  else if (target.dataset.edit) openEditor(currentView, target.dataset.edit);
  else if (target.dataset.delete) deleteEntry(currentView, target.dataset.delete);
  else if (target.dataset.read) openMessage(target.dataset.read);
});

/* ------------------------------------------------------------------ */
/* Profil                                                              */
/* ------------------------------------------------------------------ */

const PROFILE_FIELDS = [
  { name: "name", label: "Nom affiché", type: "text", required: true },
  { name: "role", label: "Rôle / titre", type: "text", required: true },
  { name: "tagline", label: "Accroche", type: "textarea", rows: 3 },
  {
    name: "availability",
    label: "Disponibilité",
    type: "text",
    placeholder: "Disponible pour de nouvelles missions",
  },
  { name: "location", label: "Localisation", type: "text" },
  { name: "email", label: "E-mail de contact", type: "email", required: true },
  {
    name: "avatar",
    label: "Avatar (chemin ou URL)",
    type: "text",
    placeholder: "assets/avatar.svg",
  },
  { name: "resumeUrl", label: "Lien du CV", type: "text" },
  { name: "bio", label: "Biographie", type: "textarea", rows: 8 },
  {
    name: "socials",
    label: "Réseaux — une ligne : Libellé | URL | icône",
    type: "textarea",
    rows: 3,
    help: "Icônes disponibles : github, linkedin, mail, link.",
  },
  {
    name: "stats",
    label: "Chiffres clés — une ligne : Valeur | Libellé",
    type: "textarea",
    rows: 3,
    help: "Exemple : 30+ | projets livrés",
  },
];

function emptyProfile() {
  return {
    name: "Ibrahima Diallo",
    role: "Développeur web full-stack",
    tagline: "",
    availability: "",
    location: "",
    email: CONTACT_EMAIL,
    avatar: "assets/avatar.svg",
    resumeUrl: "",
    bio: "",
    socials: [
      {
        label: "GitHub",
        url: "https://github.com/CodesterSpace/",
        icon: "github",
      },
    ],
    stats: [],
  };
}

function profileToForm(site) {
  return {
    ...site,
    socials: (site.socials || [])
      .map((social) => [social.label, social.url, social.icon].filter(Boolean).join(" | "))
      .join("\n"),
    stats: (site.stats || [])
      .map((stat) => [stat.value, stat.label].filter(Boolean).join(" | "))
      .join("\n"),
  };
}

function profileToData(values) {
  return {
    name: String(values.name || "").trim(),
    role: String(values.role || "").trim(),
    tagline: String(values.tagline || "").trim(),
    availability: String(values.availability || "").trim(),
    location: String(values.location || "").trim(),
    email: String(values.email || "").trim(),
    avatar: String(values.avatar || "").trim() || "assets/avatar.svg",
    resumeUrl: String(values.resumeUrl || "").trim(),
    bio: String(values.bio || "").trim(),
    socials: parseLines(values.socials)
      .map(([label, url, icon]) => ({
        label: label || "",
        url: url || "",
        icon: icon || "link",
      }))
      .filter((social) => social.url),
    stats: parseLines(values.stats)
      .map(([value, label]) => ({ value: value || "", label: label || "" }))
      .filter((stat) => stat.value),
  };
}

async function renderProfile() {
  const snapshot = await getDoc(doc(db, "site", "main"));
  const site = snapshot.exists() ? snapshot.data() : null;

  const head = `<div class="panel-head">
    <div>
      <h2>Profil</h2>
      <p class="muted">Nom, présentation, coordonnées et liens affichés sur tout le site.</p>
    </div>
    <button class="btn btn-primary" type="button" data-action="edit-profile">
      ${site ? "Modifier" : "Créer le profil"}
    </button>
  </div>`;

  if (!site) {
    els.panel.innerHTML =
      head +
      '<p class="empty">Aucun profil enregistré. Le site affiche le contenu de secours.</p>';
    return;
  }

  const socials = (site.socials || [])
    .filter((social) => social?.url)
    .map(
      (social) =>
        `<a href="${escapeHtml(safeUrl(social.url))}" target="_blank" rel="noopener noreferrer">${escapeHtml(
          social.label || social.url
        )}</a>`
    )
    .join(" · ");

  const stats = (site.stats || [])
    .filter((stat) => stat?.value)
    .map(
      (stat) =>
        `<div><strong>${escapeHtml(stat.value)}</strong> ${escapeHtml(
          stat.label || ""
        )}</div>`
    )
    .join("");

  els.panel.innerHTML =
    head +
    `<div class="profile-card">
      <div class="profile-top">
        ${
          site.avatar
            ? `<img class="profile-avatar" src="${escapeHtml(
                safeUrl(site.avatar)
              )}" alt="" width="64" height="64">`
            : ""
        }
        <div>
          <h3>${escapeHtml(site.name || "Sans nom")}</h3>
          <p class="muted">${escapeHtml(site.role || "")}</p>
        </div>
      </div>
      <dl class="profile-grid">
        <div><dt>E-mail</dt><dd>${escapeHtml(site.email || "—")}</dd></div>
        <div><dt>Localisation</dt><dd>${escapeHtml(site.location || "—")}</dd></div>
        <div><dt>Disponibilité</dt><dd>${escapeHtml(site.availability || "—")}</dd></div>
        <div><dt>Réseaux</dt><dd>${socials || "—"}</dd></div>
      </dl>
      ${stats ? `<div class="profile-grid" style="margin-top:18px">${stats}</div>` : ""}
      ${site.bio ? `<p class="profile-bio">${escapeHtml(site.bio)}</p>` : ""}
    </div>`;
}

async function openProfileEditor() {
  const snapshot = await getDoc(doc(db, "site", "main"));
  const site = snapshot.exists() ? snapshot.data() : emptyProfile();

  openForm({
    title: snapshot.exists() ? "Modifier le profil" : "Créer le profil",
    fields: PROFILE_FIELDS,
    values: profileToForm(site),
    submitLabel: "Enregistrer",
    onSubmit: async (values) => {
      await setDoc(doc(db, "site", "main"), profileToData(values), {
        merge: true,
      });
      toast("Profil enregistré.");
    },
  });
}

/* ------------------------------------------------------------------ */
/* Collections                                                         */
/* ------------------------------------------------------------------ */

const COLLECTIONS = {
  skills: {
    title: "Compétences",
    intro:
      "Chaque compétence apparaît dans la section « Compétences » du site, triée par ordre. Le bouton « Ajouter » permet d'en créer plusieurs d'un coup.",
    noun: "compétence",
    empty: "Aucune compétence enregistrée.",
    titleOf: (item) => item.name || "Sans nom",
    summary: (item) =>
      `${item.category || "Autres"} · niveau ${clamp(item.level, 0, 100)}`,
    sort: (a, b) =>
      number(a.order, 999) - number(b.order, 999) ||
      String(a.name || "").localeCompare(String(b.name || ""), "fr"),
    fields: [
      { name: "name", label: "Nom", type: "text", required: true },
      {
        name: "category",
        label: "Catégorie",
        type: "text",
        placeholder: "Frontend, Backend, Outils…",
      },
      { name: "level", label: "Niveau (0 à 100)", type: "number", min: 0, max: 100, step: 1 },
      { name: "order", label: "Ordre d'affichage", type: "number", min: 0, step: 1 },
    ],
    defaults: { name: "", category: "Frontend", level: 80, order: 100 },
    toForm: (item) => ({ ...item }),
    toData: (values) => ({
      name: String(values.name || "").trim(),
      category: String(values.category || "").trim() || "Autres",
      level: clamp(values.level, 0, 100),
      order: number(values.order, 100),
    }),
  },

  projects: {
    title: "Projets",
    intro:
      "Les projets « à la une » passent en premier, puis l'ordre d'affichage.",
    noun: "projet",
    empty: "Aucun projet enregistré.",
    titleOf: (item) => item.title || "Sans titre",
    summary: (item) =>
      [item.year, item.featured ? "à la une" : "", item.tags?.join(", ")]
        .filter(Boolean)
        .join(" · ") || "—",
    badge: (item) => (item.featured ? "À la une" : ""),
    sort: (a, b) =>
      number(Boolean(b.featured)) - number(Boolean(a.featured)) ||
      number(a.order, 999) - number(b.order, 999) ||
      String(b.year || "").localeCompare(String(a.year || "")),
    fields: [
      { name: "title", label: "Titre", type: "text", required: true },
      { name: "description", label: "Description", type: "textarea", rows: 4, required: true },
      { name: "image", label: "Image (chemin ou URL)", type: "text", placeholder: "assets/project-atlas.svg" },
      { name: "tags", label: "Technologies (séparées par des virgules)", type: "text" },
      { name: "demoUrl", label: "Lien de démonstration", type: "url" },
      { name: "repoUrl", label: "Lien du code (GitHub…)", type: "url" },
      { name: "year", label: "Année", type: "text", placeholder: "2026" },
      { name: "featured", label: "Mettre à la une", type: "checkbox" },
      { name: "order", label: "Ordre d'affichage", type: "number", min: 0, step: 1 },
    ],
    defaults: {
      title: "",
      description: "",
      image: "",
      tags: "",
      demoUrl: "",
      repoUrl: "",
      year: String(new Date().getFullYear()),
      featured: false,
      order: 100,
    },
    toForm: (item) => ({ ...item, tags: (item.tags || []).join(", ") }),
    toData: (values) => ({
      title: String(values.title || "").trim(),
      description: String(values.description || "").trim(),
      image: String(values.image || "").trim(),
      tags: String(values.tags || "")
        .split(",")
        .map((tag) => tag.trim())
        .filter(Boolean),
      demoUrl: String(values.demoUrl || "").trim(),
      repoUrl: String(values.repoUrl || "").trim(),
      year: String(values.year || "").trim(),
      featured: Boolean(values.featured),
      order: number(values.order, 100),
    }),
  },

  posts: {
    title: "Articles",
    intro:
      "Un article non publié reste en brouillon : il n'apparaît pas sur le site.",
    noun: "article",
    empty: "Aucun article enregistré.",
    titleOf: (item) => item.title || "Sans titre",
    summary: (item) =>
      `${formatDate(item.publishedAt) || "sans date"} · ${
        item.published === false ? "brouillon" : "publié"
      }`,
    badge: (item) => (item.published === false ? "Brouillon" : ""),
    badgeDraft: true,
    sort: (a, b) => timeValue(b.publishedAt) - timeValue(a.publishedAt),
    fields: [
      { name: "title", label: "Titre", type: "text", required: true },
      {
        name: "slug",
        label: "Identifiant d'URL",
        type: "text",
        help: "Laisser vide pour le générer depuis le titre.",
      },
      { name: "excerpt", label: "Accroche", type: "textarea", rows: 3 },
      {
        name: "content",
        label: "Contenu (Markdown)",
        type: "textarea",
        rows: 16,
        required: true,
        help: "Titres ##, listes -, liens [texte](url), citations >, blocs ```.",
      },
      { name: "cover", label: "Image de couverture", type: "text" },
      { name: "tags", label: "Mots-clés (séparés par des virgules)", type: "text" },
      { name: "publishedAt", label: "Date de publication", type: "date" },
      { name: "published", label: "Publié", type: "checkbox" },
    ],
    defaults: {
      title: "",
      slug: "",
      excerpt: "",
      content: "",
      cover: "",
      tags: "",
      publishedAt: dateValue(new Date()),
      published: true,
    },
    toForm: (item) => ({
      ...item,
      tags: (item.tags || []).join(", "),
      publishedAt: dateValue(item.publishedAt),
    }),
    toData: (values) => {
      const title = String(values.title || "").trim();
      return {
        title,
        slug:
          slugify(values.slug || title) ||
          `article-${Date.now().toString(36)}`,
        excerpt: String(values.excerpt || "").trim(),
        content: String(values.content || ""),
        cover: String(values.cover || "").trim(),
        tags: String(values.tags || "")
          .split(",")
          .map((tag) => tag.trim())
          .filter(Boolean),
        publishedAt:
          String(values.publishedAt || "").trim() || dateValue(new Date()),
        published: Boolean(values.published),
      };
    },
  },
};

function panelHead(cfg) {
  return `<div class="panel-head">
    <div>
      <h2>${escapeHtml(cfg.title)}</h2>
      <p class="muted">${escapeHtml(cfg.intro)}</p>
    </div>
    <button class="btn btn-primary" type="button" data-action="new">
      Ajouter
    </button>
  </div>`;
}

function entryRow(cfg, item) {
  const badge = cfg.badge?.(item);
  return `<article class="row">
    <div class="row-main">
      <h3>${escapeHtml(cfg.titleOf(item))}</h3>
      <p class="muted">${escapeHtml(cfg.summary(item))}</p>
    </div>
    ${
      badge
        ? `<span class="badge${cfg.badgeDraft ? " is-draft" : ""}">${escapeHtml(
            badge
          )}</span>`
        : ""
    }
    <div class="row-actions">
      <button class="btn btn-ghost" type="button" data-edit="${escapeHtml(
        item.id
      )}">Modifier</button>
      <button class="btn btn-danger" type="button" data-delete="${escapeHtml(
        item.id
      )}">Supprimer</button>
    </div>
  </article>`;
}

async function renderCollection(view) {
  const cfg = COLLECTIONS[view];
  if (!cfg) return;

  currentItems = (await loadCollection(view)).sort(cfg.sort);

  els.panel.innerHTML =
    panelHead(cfg) +
    (currentItems.length
      ? `<div class="list">${currentItems
          .map((item) => entryRow(cfg, item))
          .join("")}</div>`
      : `<p class="empty">${escapeHtml(cfg.empty)}</p>`);
}

function openEditor(view, id) {
  const cfg = COLLECTIONS[view];
  if (!cfg) return;

  const item = id ? currentItems.find((entry) => entry.id === id) : null;

  /* Les compétences se créent par cartes, pour en ajouter plusieurs d'un coup. */
  if (!item && view === "skills") {
    openSkillsCreator();
    return;
  }

  const values = item ? cfg.toForm(item) : { ...cfg.defaults };

  openForm({
    title: item ? `Modifier — ${cfg.titleOf(item)}` : `Nouvel élément : ${cfg.noun}`,
    fields: cfg.fields,
    values,
    submitLabel: "Enregistrer",
    onSubmit: async (formValues) => {
      const payload = cfg.toData(formValues);
      if (item) await updateDoc(doc(db, view, item.id), payload);
      else await addDoc(collection(db, view), payload);
      toast(item ? "Modifications enregistrées." : "Élément ajouté.");
    },
  });
}

/* ------------------------------------------------------------------ */
/* Création de plusieurs compétences (cartes)                          */
/* ------------------------------------------------------------------ */

function skillCardElement() {
  const card = document.createElement("div");
  card.className = "skill-card";
  card.dataset.skillCard = "";
  card.setAttribute("role", "group");
  card.innerHTML = `
    <div class="skill-card-head">
      <h3 class="skill-card-title" data-card-title></h3>
      <button class="btn btn-danger btn-small" type="button" data-remove-card>
        Supprimer
      </button>
    </div>
    <div class="skill-card-fields">
      <label class="field">
        <span>Nom</span>
        <input type="text" data-field="name" autocomplete="off" placeholder="React">
      </label>
      <label class="field">
        <span>Catégorie</span>
        <input type="text" data-field="category" autocomplete="off" placeholder="Frontend, Backend…">
      </label>
      <label class="field">
        <span>Niveau</span>
        <input type="number" data-field="level" min="0" max="100" step="1" value="80">
      </label>
      <label class="field">
        <span>Ordre</span>
        <input type="number" data-field="order" min="0" step="1" placeholder="Auto">
      </label>
    </div>`;
  return card;
}

function refreshSkillCards(container) {
  const cards = [...container.querySelectorAll("[data-skill-card]")];
  cards.forEach((card, index) => {
    card.setAttribute("aria-label", `Compétence ${index + 1}`);
    const title = card.querySelector("[data-card-title]");
    if (title) title.textContent = `Compétence ${index + 1}`;
    const remove = card.querySelector("[data-remove-card]");
    if (remove) {
      remove.setAttribute(
        "aria-label",
        `Supprimer la compétence ${index + 1}`
      );
    }
  });
  return cards;
}

function collectSkillCards(container) {
  const errors = [];
  const items = [];
  const seen = new Set(
    currentItems.map((item) => String(item?.name || "").trim().toLowerCase())
  );
  const maxOrder = currentItems.reduce(
    (max, item) => Math.max(max, number(item?.order, 0)),
    0
  );

  refreshSkillCards(container).forEach((card, index) => {
    const name = card.querySelector('[data-field="name"]').value.trim();
    const category = card
      .querySelector('[data-field="category"]')
      .value.trim();
    const levelRaw = card.querySelector('[data-field="level"]').value.trim();
    const orderRaw = card.querySelector('[data-field="order"]').value.trim();

    /* Une carte laissée entièrement vide est simplement ignorée. */
    if (!name && !category && !orderRaw) return;

    if (!name) {
      errors.push(`Carte ${index + 1} : le nom est obligatoire.`);
      return;
    }

    const key = name.toLowerCase();
    if (seen.has(key)) {
      errors.push(`Carte ${index + 1} : « ${name} » existe déjà.`);
      return;
    }
    seen.add(key);

    let level = 80;
    if (levelRaw) {
      const parsed = Number(levelRaw);
      if (!Number.isFinite(parsed)) {
        errors.push(`Carte ${index + 1} : niveau « ${levelRaw} » invalide.`);
        return;
      }
      level = clamp(parsed, 0, 100);
    }

    let order = maxOrder + items.length + 1;
    if (orderRaw) {
      const parsed = Number(orderRaw);
      if (!Number.isFinite(parsed)) {
        errors.push(`Carte ${index + 1} : ordre « ${orderRaw} » invalide.`);
        return;
      }
      order = parsed;
    }

    items.push({
      name,
      category: category || "Autres",
      level,
      order,
    });
  });

  return { items, errors };
}

function openSkillsCreator() {
  const form = document.createElement("form");
  form.className = "dialog-form";
  form.innerHTML = `
    <p class="hint">
      Une carte par compétence. Utilisez le bouton + pour en ajouter une autre.
    </p>
    <div class="skill-cards" data-skill-cards></div>
    <button class="add-card" type="button" data-add-card>
      <span aria-hidden="true">+</span> Ajouter une compétence
    </button>
    <p class="form-error" data-form-error role="alert"></p>
    <div class="dialog-actions">
      <button class="btn btn-ghost" type="button" data-cancel>Annuler</button>
      <button class="btn btn-primary" type="submit">Enregistrer</button>
    </div>`;

  const container = form.querySelector("[data-skill-cards]");

  function addCard(focus = true) {
    const card = skillCardElement();
    container.append(card);
    refreshSkillCards(container);
    if (focus) card.querySelector('[data-field="name"]')?.focus();
  }

  addCard(false);

  form
    .querySelector("[data-add-card]")
    .addEventListener("click", () => addCard(true));

  form
    .querySelector("[data-cancel]")
    .addEventListener("click", () => els.dialog.close());

  container.addEventListener("click", (event) => {
    const remove = event.target.closest("[data-remove-card]");
    if (!remove) return;
    remove.closest("[data-skill-card]")?.remove();
    refreshSkillCards(container);
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const button = form.querySelector('button[type="submit"]');
    const errorBox = form.querySelector("[data-form-error]");
    const { items, errors } = collectSkillCards(container);

    if (errors.length) {
      const visible = errors.slice(0, 6).join(" ");
      const rest =
        errors.length > 6
          ? ` … et ${errors.length - 6} autre${errors.length > 7 ? "s" : ""}.`
          : "";
      errorBox.textContent = visible + rest;
      return;
    }

    if (!items.length) {
      errorBox.textContent = "Ajoutez au moins une compétence.";
      return;
    }

    if (items.length > 450) {
      errorBox.textContent = "Maximum 450 compétences à la fois.";
      return;
    }

    button.disabled = true;
    button.textContent = "Enregistrement…";
    errorBox.textContent = "";

    try {
      const batch = writeBatch(db);
      for (const item of items) {
        batch.set(doc(collection(db, "skills")), item);
      }
      await batch.commit();

      els.dialog.close();
      toast(
        `${items.length} compétence${items.length > 1 ? "s" : ""} ajoutée${
          items.length > 1 ? "s" : ""
        }.`
      );
      await openView("skills");
    } catch (error) {
      errorBox.textContent = failure(
        error,
        "Enregistrement impossible. Réessayez."
      );
      button.disabled = false;
      button.textContent = "Enregistrer";
    }
  });

  openDialog("Ajouter des compétences", form, { wide: true });
}

async function deleteEntry(view, id) {
  const cfg = COLLECTIONS[view];
  const item = currentItems.find((entry) => entry.id === id);
  const label =
    view === "messages"
      ? item?.subject || "ce message"
      : cfg?.titleOf(item || {}) || "cet élément";

  if (!window.confirm(`Supprimer définitivement « ${label} » ?`)) return;

  try {
    await deleteDoc(doc(db, view, id));
    toast("Supprimé.");
    openView(view);
  } catch (error) {
    toast(failure(error, "Suppression impossible."), "error");
  }
}

/* ------------------------------------------------------------------ */
/* Messages                                                            */
/* ------------------------------------------------------------------ */

async function renderMessages() {
  currentItems = (await loadCollection("messages")).sort(
    (a, b) => timeValue(b.createdAt) - timeValue(a.createdAt)
  );

  els.messagesCount.textContent = String(currentItems.length);
  els.messagesCount.hidden = currentItems.length === 0;

  els.panel.innerHTML =
    `<div class="panel-head">
      <div>
        <h2>Messages</h2>
        <p class="muted">Messages envoyés depuis le formulaire de contact.</p>
      </div>
    </div>` +
    (currentItems.length
      ? `<div class="list">${currentItems
          .map(
            (message) => `<article class="row">
              <div class="row-main">
                <h3>${escapeHtml(message.subject || "(sans objet)")}</h3>
                <p class="muted">${escapeHtml(message.name || "—")} · ${escapeHtml(
              message.email || "—"
            )} · ${escapeHtml(formatDate(message.createdAt) || "date inconnue")}</p>
              </div>
              <div class="row-actions">
                <button class="btn btn-ghost" type="button" data-read="${escapeHtml(
                  message.id
                )}">Lire</button>
                <button class="btn btn-danger" type="button" data-delete="${escapeHtml(
                  message.id
                )}">Supprimer</button>
              </div>
            </article>`
          )
          .join("")}</div>`
      : '<p class="empty">Aucun message reçu.</p>');
}

function openMessage(id) {
  const message = currentItems.find((entry) => entry.id === id);
  if (!message) return;

  const content = document.createElement("div");
  content.className = "message-view";
  content.innerHTML = `
    <dl class="meta">
      <div><dt>De</dt><dd>${escapeHtml(message.name || "—")} &lt;${escapeHtml(
    message.email || "—"
  )}&gt;</dd></div>
      <div><dt>Objet</dt><dd>${escapeHtml(message.subject || "(sans objet)")}</dd></div>
      <div><dt>Date</dt><dd>${escapeHtml(
        formatDate(message.createdAt) || "date inconnue"
      )}</dd></div>
    </dl>
    <pre class="message-body"></pre>
    <div class="dialog-actions">
      <button class="btn btn-ghost" type="button" data-close>Fermer</button>
    </div>`;

  content.querySelector(".message-body").textContent = message.message || "";
  content
    .querySelector("[data-close]")
    .addEventListener("click", () => els.dialog.close());

  openDialog("Message", content);
}

/* ------------------------------------------------------------------ */
/* Formulaire générique                                                */
/* ------------------------------------------------------------------ */

function fieldHtml(field) {
  const id = `field-${field.name}`;
  const required = field.required ? " required" : "";
  const placeholder = field.placeholder
    ? ` placeholder="${escapeHtml(field.placeholder)}"`
    : "";
  const help = field.help
    ? `<small class="hint">${escapeHtml(field.help)}</small>`
    : "";

  if (field.type === "checkbox") {
    return `<label class="field checkbox" for="${id}">
      <input type="checkbox" id="${id}" name="${field.name}"${required}>
      <span>${escapeHtml(field.label)}</span>
    </label>${help}`;
  }

  if (field.type === "textarea") {
    return `<label class="field" for="${id}">
      <span>${escapeHtml(field.label)}</span>
      <textarea id="${id}" name="${field.name}" rows="${field.rows || 4}"${required}${placeholder}></textarea>
      ${help}
    </label>`;
  }

  const extra = [
    field.min !== undefined ? `min="${field.min}"` : "",
    field.max !== undefined ? `max="${field.max}"` : "",
    field.step !== undefined ? `step="${field.step}"` : "",
  ]
    .filter(Boolean)
    .join(" ");

  return `<label class="field" for="${id}">
    <span>${escapeHtml(field.label)}</span>
    <input type="${field.type || "text"}" id="${id}" name="${field.name}"${required}${placeholder} ${extra}>
    ${help}
  </label>`;
}

function openDialog(title, content, options = {}) {
  els.dialogTitle.textContent = title;
  els.dialogBody.replaceChildren(content);
  els.dialog.classList.toggle("is-wide", Boolean(options.wide));
  els.dialog.showModal();
}

function openForm({ title, fields, values, submitLabel, onSubmit }) {
  const form = document.createElement("form");
  form.className = "dialog-form";
  form.innerHTML =
    fields.map(fieldHtml).join("") +
    `<p class="form-error" data-form-error role="alert"></p>
    <div class="dialog-actions">
      <button class="btn btn-ghost" type="button" data-cancel>Annuler</button>
      <button class="btn btn-primary" type="submit">${escapeHtml(
        submitLabel
      )}</button>
    </div>`;

  for (const field of fields) {
    const control = form.elements.namedItem(field.name);
    if (!control) continue;
    const value = values[field.name];
    if (field.type === "checkbox") control.checked = Boolean(value);
    else control.value = value ?? "";
  }

  form.querySelector("[data-cancel]").addEventListener("click", () => {
    els.dialog.close();
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const button = form.querySelector('button[type="submit"]');
    const errorBox = form.querySelector("[data-form-error]");
    const formValues = {};

    for (const field of fields) {
      const control = form.elements.namedItem(field.name);
      if (!control) continue;
      if (field.type === "checkbox") formValues[field.name] = control.checked;
      else if (field.type === "number") {
        formValues[field.name] = control.value === "" ? "" : Number(control.value);
      } else formValues[field.name] = control.value;
    }

    button.disabled = true;
    button.textContent = "Enregistrement…";
    errorBox.textContent = "";

    try {
      await onSubmit(formValues);
      els.dialog.close();
      openView(currentView);
    } catch (error) {
      errorBox.textContent = failure(
        error,
        "Enregistrement impossible. Réessayez."
      );
      button.disabled = false;
      button.textContent = submitLabel;
    }
  });

  openDialog(title, form);
}

els.dialogClose.addEventListener("click", () => els.dialog.close());
els.dialog.addEventListener("click", (event) => {
  if (event.target === els.dialog) els.dialog.close();
});
els.dialog.addEventListener("close", () => {
  els.dialogBody.replaceChildren();
});
