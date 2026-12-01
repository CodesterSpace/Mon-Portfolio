/**
 * Interface partagée : icônes, navigation, thème, animations d'apparition.
 */
import { escapeHtml, initials, safeUrl } from "./utils.js";

const ICONS = {
  github: {
    fill: true,
    body: '<path d="M12 .5C5.73.5.99 5.24.99 11.5c0 4.86 3.15 8.98 7.52 10.44.55.1.75-.24.75-.53v-1.86c-3.06.67-3.71-1.48-3.71-1.48-.5-1.27-1.22-1.6-1.22-1.6-1-.68.08-.67.08-.67 1.1.08 1.68 1.13 1.68 1.13.98 1.68 2.57 1.19 3.2.91.1-.71.38-1.19.7-1.46-2.45-.28-5.02-1.22-5.02-5.44 0-1.2.43-2.18 1.13-2.95-.11-.28-.49-1.4.11-2.92 0 0 .92-.3 3.02 1.13a10.5 10.5 0 0 1 5.5 0c2.1-1.43 3.02-1.13 3.02-1.13.6 1.52.22 2.64.11 2.92.7.77 1.13 1.75 1.13 2.95 0 4.23-2.58 5.16-5.04 5.43.4.35.75 1.02.75 2.06v3.05c0 .3.2.64.76.53a11.01 11.01 0 0 0 7.51-10.44C23.01 5.24 18.27.5 12 .5Z"/>',
  },
  linkedin: {
    fill: true,
    body: '<path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5ZM3 9h4v12H3V9Zm6 0h3.8v1.7h.05c.53-1 1.83-2.05 3.77-2.05C20.8 8.65 22 10.6 22 14.1V21h-4v-6.1c0-1.46-.03-3.34-2.04-3.34-2.04 0-2.35 1.6-2.35 3.25V21H9V9Z"/>',
  },
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
  external:
    '<path d="M14 3h7v7"/><path d="M21 3 11 13"/><path d="M18 14v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h5"/>',
  arrowRight: '<path d="M4 12h16"/><path d="m13 5 7 7-7 7"/>',
  arrowLeft: '<path d="M20 12H4"/><path d="m11 5-7 7 7 7"/>',
  mapPin:
    '<path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
  briefcase:
    '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><path d="M3 12h18"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  link: '<path d="M10 13a5 5 0 0 0 7.07 0l2.83-2.83a5 5 0 0 0-7.07-7.07L11 5"/><path d="M14 11a5 5 0 0 0-7.07 0L4.1 13.83a5 5 0 0 0 7.07 7.07L13 19"/>',
  code: '<path d="m8 9-3 3 3 3"/><path d="m16 9 3 3-3 3"/>',
};

export function icon(name, className = "") {
  const definition = ICONS[name] || ICONS.link;
  const isObject = typeof definition === "object" && definition !== null;
  const fill = isObject && definition.fill ? " icon--fill" : "";
  const body = isObject ? definition.body : definition;
  return `<svg class="icon${fill}${className ? ` ${className}` : ""}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${body}</svg>`;
}

/* ------------------------------------------------------------------ */
/* Navigation, thème, année                                            */
/* ------------------------------------------------------------------ */

export function initChrome() {
  const root = document.documentElement;
  const header = document.getElementById("site-header");
  const toggle = document.getElementById("nav-toggle");
  const themeButton = document.getElementById("theme-toggle");

  /* Année du footer */
  document.querySelectorAll("[data-year]").forEach((element) => {
    element.textContent = String(new Date().getFullYear());
  });

  /* Couleur de la barre du navigateur selon le thème */
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  const syncThemeMeta = () => {
    if (themeMeta) {
      themeMeta.setAttribute(
        "content",
        root.dataset.theme === "light" ? "#f6f7fb" : "#070a10"
      );
    }
  };
  syncThemeMeta();

  themeButton?.addEventListener("click", () => {
    const next = root.dataset.theme === "light" ? "dark" : "light";
    root.dataset.theme = next;
    try {
      localStorage.setItem("theme", next);
    } catch {
      /* stockage indisponible : le choix ne sera pas mémorisé */
    }
    syncThemeMeta();
  });

  /* Menu mobile */
  const closeMenu = () => {
    header?.classList.remove("is-open");
    toggle?.setAttribute("aria-expanded", "false");
    toggle?.setAttribute("aria-label", "Ouvrir le menu");
  };

  toggle?.addEventListener("click", () => {
    const isOpen = header?.classList.toggle("is-open");
    toggle.setAttribute("aria-expanded", String(Boolean(isOpen)));
    toggle.setAttribute(
      "aria-label",
      isOpen ? "Fermer le menu" : "Ouvrir le menu"
    );
  });

  document.querySelectorAll(".nav-menu a").forEach((link) => {
    link.addEventListener("click", closeMenu);
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeMenu();
  });

  document.addEventListener("click", (event) => {
    if (!header?.classList.contains("is-open")) return;
    if (!header.contains(event.target)) closeMenu();
  });

  window.addEventListener("resize", () => {
    if (window.innerWidth > 860) closeMenu();
  });

  /* Ombre du header au défilement */
  const onScroll = () => {
    header?.classList.toggle("is-scrolled", window.scrollY > 8);
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
}

/* ------------------------------------------------------------------ */
/* Données du site                                                     */
/* ------------------------------------------------------------------ */

export function applySite(site) {
  if (!site) return;

  document.querySelectorAll("[data-site-name]").forEach((element) => {
    element.textContent = site.name || "";
  });

  document.querySelectorAll("[data-initials]").forEach((element) => {
    element.textContent = initials(site.name) || "•";
  });

  document.querySelectorAll("[data-site-role]").forEach((element) => {
    element.textContent = site.role || "";
  });

  document.querySelectorAll("[data-site-avatar]").forEach((image) => {
    if (site.avatar) image.src = safeUrl(site.avatar, "assets/avatar.svg");
    image.alt = site.name ? `Portrait : ${site.name}` : "";
  });

  document.querySelectorAll("[data-site-email]").forEach((element) => {
    if (!site.email) {
      element.hidden = true;
      return;
    }
    element.hidden = false;
    element.setAttribute("href", `mailto:${site.email}`);
    if (element.dataset.siteEmail === "text") {
      element.textContent = site.email;
    }
  });
}

/* ------------------------------------------------------------------ */
/* Réseaux sociaux                                                     */
/* ------------------------------------------------------------------ */

export function renderSocials(container, socials, options = {}) {
  if (!container) return;
  container.replaceChildren();

  (socials || []).forEach((social) => {
    if (!social?.url) return;

    const item = document.createElement("li");
    const link = document.createElement("a");
    link.className = "social-link";
    link.href = safeUrl(social.url, "#");
    link.setAttribute("aria-label", social.label || "Lien");
    link.title = social.label || "";
    if (/^https?:/i.test(link.href)) {
      link.target = "_blank";
      link.rel = "noopener noreferrer";
    }
    link.innerHTML =
      icon(social.icon || "link") +
      (options.labels
        ? `<span>${escapeHtml(social.label || "")}</span>`
        : "");

    item.append(link);
    container.append(item);
  });
}

/* ------------------------------------------------------------------ */
/* Animations & navigation active                                      */
/* ------------------------------------------------------------------ */

const reduceMotion = window.matchMedia?.(
  "(prefers-reduced-motion: reduce)"
)?.matches;

let revealObserver = null;

export function initReveals() {
  const elements = document.querySelectorAll("[data-reveal]:not(.is-visible)");
  if (!elements.length) return;

  if (reduceMotion || !("IntersectionObserver" in window)) {
    elements.forEach((element) => element.classList.add("is-visible"));
    return;
  }

  revealObserver ??= new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        revealObserver.unobserve(entry.target);
      });
    },
    { rootMargin: "0px 0px -8% 0px", threshold: 0.12 }
  );

  elements.forEach((element) => revealObserver.observe(element));
}

export function initScrollSpy() {
  const links = Array.from(
    document.querySelectorAll(".nav-links a[data-navlink]")
  );
  const sections = links.map((link) => {
    const href = link.getAttribute("href") || "";
    return href.startsWith("#") ? document.querySelector(href) : null;
  });
  if (!sections.some(Boolean)) return;

  let ticking = false;

  const update = () => {
    const probe = window.scrollY + 160;
    let active = 0;
    sections.forEach((section, position) => {
      if (section && section.offsetTop <= probe) active = position;
    });

    if (
      window.innerHeight + window.scrollY >=
      document.documentElement.scrollHeight - 8
    ) {
      active = links.length - 1;
    }

    links.forEach((link, position) => {
      if (position === active) link.setAttribute("aria-current", "true");
      else link.removeAttribute("aria-current");
    });

    ticking = false;
  };

  window.addEventListener(
    "scroll",
    () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(update);
    },
    { passive: true }
  );

  update();
}
