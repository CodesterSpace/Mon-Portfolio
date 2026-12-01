/** Page d'accueil : assemble les sections à partir de Firestore. */
import { loadPosts, loadProjects, loadSite, loadSkills } from "./data.js";
import { initContact } from "./contact.js";
import {
  applySite,
  icon,
  initChrome,
  initReveals,
  initScrollSpy,
  renderSocials,
} from "./ui.js";
import { escapeHtml, safeUrl } from "./utils.js";
import { postCard, projectCard } from "./views.js";

const byId = (id) => document.getElementById(id);

function setText(id, value) {
  const element = byId(id);
  if (element && value != null) element.textContent = value;
}

function renderHero(site) {
  document.title = `${site.name} — ${site.role}`;

  const description = document.querySelector('meta[name="description"]');
  if (description && site.tagline) description.setAttribute("content", site.tagline);
  const ogTitle = document.querySelector('meta[property="og:title"]');
  if (ogTitle) ogTitle.setAttribute("content", `${site.name} — ${site.role}`);
  const ogDescription = document.querySelector('meta[property="og:description"]');
  if (ogDescription && site.tagline) ogDescription.setAttribute("content", site.tagline);

  setText("hero-name", site.name);
  setText("hero-role", site.role);
  setText("hero-tagline", site.tagline);

  const availability = byId("hero-availability");
  if (availability) {
    if (site.availability) availability.textContent = site.availability;
    else availability.hidden = true;
  }

  const avatar = byId("hero-avatar");
  if (avatar) {
    avatar.src = safeUrl(site.avatar, "assets/avatar.svg");
    avatar.alt = `Portrait : ${site.name}`;
  }

  renderSocials(byId("hero-socials"), site.socials);

  const resume = byId("resume-link");
  if (resume) {
    const url = safeUrl(site.resumeUrl);
    if (url) resume.href = url;
    else resume.hidden = true;
  }
}

function renderAbout(site) {
  const bio = byId("about-bio");
  if (bio) {
    bio.replaceChildren();
    String(site.bio || "")
      .split(/\n{2,}/)
      .map((paragraph) => paragraph.trim())
      .filter(Boolean)
      .forEach((paragraph) => {
        const element = document.createElement("p");
        element.textContent = paragraph;
        bio.append(element);
      });
  }

  const factsList = byId("about-facts");
  if (factsList) {
    const facts = [
      { icon: "mapPin", label: "Localisation", value: site.location },
      { icon: "briefcase", label: "Disponibilité", value: site.availability },
      { icon: "mail", label: "Email", value: site.email, email: true },
    ].filter((fact) => fact.value);

    factsList.replaceChildren();

    facts.forEach((fact) => {
      const item = document.createElement("li");
      item.className = "fact";

      const iconWrap = document.createElement("span");
      iconWrap.className = "fact-icon";
      iconWrap.innerHTML = icon(fact.icon);

      const content = document.createElement("span");
      const label = document.createElement("span");
      label.className = "fact-label";
      label.textContent = fact.label;

      const value = document.createElement(fact.email ? "a" : "span");
      value.className = "fact-value";
      value.textContent = fact.value;
      if (fact.email) value.href = `mailto:${fact.value}`;

      content.append(label, value);
      item.append(iconWrap, content);
      factsList.append(item);
    });

    if (!facts.length) factsList.parentElement?.remove();
  }

  const stats = byId("about-stats");
  if (stats) {
    stats.innerHTML = (site.stats || [])
      .map(
        (stat) => `<div class="stat" data-reveal="1">
          <span class="stat-value">${escapeHtml(stat.value)}</span>
          <span class="stat-label">${escapeHtml(stat.label || "")}</span>
        </div>`
      )
      .join("");
    if (!site.stats?.length) stats.remove();
  }
}

function renderSkills(skills) {
  const grid = byId("skills-grid");
  if (!grid) return;
  grid.removeAttribute("aria-busy");

  const groups = new Map();
  skills.forEach((skill) => {
    const category = skill.category || "Autres";
    if (!groups.has(category)) groups.set(category, []);
    groups.get(category).push(skill);
  });

  if (!groups.size) {
    grid.innerHTML =
      '<p class="empty-state">Les compétences seront bientôt publiées.</p>';
    return;
  }

  grid.replaceChildren();

  Array.from(groups.entries()).forEach(([category, items], index) => {
    const card = document.createElement("article");
    card.className = "skill-card";
    card.dataset.reveal = "1";
    card.dataset.delay = String(Math.min(index, 3));

    const rows = items
      .map((skill) => {
        const level = Math.round(Number(skill.level) || 0);
        return `<div class="skill-row">
          <div class="skill-row-top">
            <span class="skill-name">${escapeHtml(skill.name)}</span>
            <span class="skill-level">${level}%</span>
          </div>
          <div class="skill-bar"><span style="--level: ${level}%"></span></div>
        </div>`;
      })
      .join("");

    card.innerHTML = `<div class="skill-card-head">
        <h3>${escapeHtml(category)}</h3>
        <span class="skill-count">${items.length} compétence${
      items.length > 1 ? "s" : ""
    }</span>
      </div>
      <div class="skill-list">${rows}</div>`;

    grid.append(card);
  });
}

function renderProjects(projects) {
  const grid = byId("projects-grid");
  if (!grid) return;
  grid.removeAttribute("aria-busy");

  if (!projects.length) {
    grid.innerHTML =
      '<p class="empty-state">Les projets arrivent très bientôt.</p>';
    return;
  }

  grid.innerHTML = projects.map(projectCard).join("");

  const count = byId("projects-count");
  if (count) {
    count.textContent = `${projects.length} projet${projects.length > 1 ? "s" : ""}`;
  }
}

function renderPosts(posts) {
  const grid = byId("posts-grid");
  if (!grid) return;
  grid.removeAttribute("aria-busy");

  if (!posts.length) {
    grid.innerHTML =
      '<p class="empty-state">Aucun article publié pour le moment.</p>';
    return;
  }

  grid.innerHTML = posts.map(postCard).join("");
}

async function loadContent() {
  const [site, skills, projects, posts] = await Promise.all([
    loadSite(),
    loadSkills(),
    loadProjects(),
    loadPosts(),
  ]);

  applySite(site);
  renderHero(site);
  renderAbout(site);
  renderSkills(skills);
  renderProjects(projects);
  renderPosts(posts.slice(0, 3));
  initContact(site);
  initReveals();
}

initChrome();
initReveals();
initScrollSpy();
loadContent();
