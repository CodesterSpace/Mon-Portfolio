/**
 * Couche de données : lit Firestore et retombe proprement sur le contenu
 * local (js/content.js) si la base est vide, mal configurée ou injoignable.
 *
 * Les lectures sont uniques (getDocs) : le contenu éditorial n'a pas besoin
 * de temps réel, c'est plus rapide et moins coûteux.
 */
import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  where,
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

import { db } from "./firebase-init.js";
import {
  fallbackPosts,
  fallbackProjects,
  fallbackSite,
  fallbackSkills,
} from "./content.js";
import {
  clamp,
  readingTime,
  slugify,
  stripMarkdown,
  toDate,
} from "./utils.js";

const TIMEOUT_MS = 8000;

function withTimeout(promise, ms = TIMEOUT_MS) {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error("Délai Firestore dépassé")), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

function warn(error) {
  console.warn(
    "[data] Firestore indisponible ou vide — le contenu local est utilisé.",
    error
  );
}

/* ------------------------------------------------------------------ */
/* Site                                                                */
/* ------------------------------------------------------------------ */

function normalizeSite(raw) {
  const site = { ...fallbackSite, ...(raw || {}) };
  return {
    ...site,
    socials: Array.isArray(site.socials) ? site.socials.filter((s) => s?.url) : [],
    stats: Array.isArray(site.stats) ? site.stats.filter((s) => s?.value) : [],
  };
}

export async function loadSite() {
  try {
    const snapshot = await withTimeout(getDoc(doc(db, "site", "main")));
    if (snapshot.exists()) {
      return normalizeSite(snapshot.data());
    }
  } catch (error) {
    warn(error);
  }
  return normalizeSite(fallbackSite);
}

/* ------------------------------------------------------------------ */
/* Collections génériques                                              */
/* ------------------------------------------------------------------ */

async function fetchCollection(name, ...constraints) {
  try {
    const snapshot = await withTimeout(
      getDocs(query(collection(db, name), ...constraints))
    );
    return snapshot.docs.map((item) => ({ id: item.id, ...item.data() }));
  } catch (error) {
    warn(error);
    return null;
  }
}

/* ------------------------------------------------------------------ */
/* Compétences                                                         */
/* ------------------------------------------------------------------ */

function sortSkills(skills) {
  return [...skills].sort((a, b) => {
    const orderA = Number.isFinite(Number(a.order)) ? Number(a.order) : 999;
    const orderB = Number.isFinite(Number(b.order)) ? Number(b.order) : 999;
    return orderA - orderB || String(a.name).localeCompare(String(b.name), "fr");
  });
}

export async function loadSkills() {
  const skills = (await fetchCollection("skills") || [])
    .filter((skill) => skill?.name)
    .map((skill) => ({
      ...skill,
      level: clamp(skill.level, 0, 100),
      category: String(skill.category || "Autres"),
    }));

  return sortSkills(skills.length ? skills : fallbackSkills);
}

/* ------------------------------------------------------------------ */
/* Projets                                                             */
/* ------------------------------------------------------------------ */

function sortProjects(projects) {
  return [...projects].sort((a, b) => {
    const featured = Number(Boolean(b.featured)) - Number(Boolean(a.featured));
    if (featured) return featured;
    const orderA = Number.isFinite(Number(a.order)) ? Number(a.order) : 999;
    const orderB = Number.isFinite(Number(b.order)) ? Number(b.order) : 999;
    if (orderA !== orderB) return orderA - orderB;
    return String(b.year || "").localeCompare(String(a.year || ""));
  });
}

export async function loadProjects() {
  const projects = (await fetchCollection("projects") || [])
    .filter((project) => project?.title)
    .map((project) => ({
      ...project,
      tags: Array.isArray(project.tags) ? project.tags.filter(Boolean) : [],
      featured: Boolean(project.featured),
    }));

  return sortProjects(projects.length ? projects : fallbackProjects);
}

/* ------------------------------------------------------------------ */
/* Articles                                                            */
/* ------------------------------------------------------------------ */

function normalizePost(raw) {
  const content = typeof raw.content === "string" ? raw.content : "";
  const excerpt =
    (typeof raw.excerpt === "string" && raw.excerpt.trim()) ||
    stripMarkdown(content).slice(0, 170);

  return {
    ...raw,
    content,
    excerpt,
    title: raw.title || "Sans titre",
    slug: raw.slug || slugify(raw.title),
    tags: Array.isArray(raw.tags) ? raw.tags.filter(Boolean) : [],
    date: toDate(raw.publishedAt),
    readMinutes: readingTime(content),
    published: raw.published !== false,
  };
}

export async function loadPosts() {
  /* Les brouillons ne sont pas lisibles publiquement (voir firestore.rules). */
  const raw = await fetchCollection("posts", where("published", "==", true));
  const posts = (raw || [])
    .filter((post) => post?.title)
    .map(normalizePost)
    .filter((post) => post.published);

  /*
   * Repli sur les articles de démonstration uniquement si Firestore est
   * injoignable ou si la collection n'existe pas encore. Une collection qui
   * contient uniquement des brouillons affiche un état vide, pas la démo.
   */
  const source =
    raw === null || raw.length === 0 ? fallbackPosts.map(normalizePost) : posts;

  return source.sort((a, b) => {
    const dateA = a.date ? a.date.getTime() : 0;
    const dateB = b.date ? b.date.getTime() : 0;
    return dateB - dateA;
  });
}
