/** Fragments HTML pour les cartes projets et articles. */
import { escapeHtml, formatDate, safeUrl } from "./utils.js";
import { icon } from "./ui.js";

export function articleUrl(post) {
  return `article.html?slug=${encodeURIComponent(post.slug || "")}`;
}

export function projectCard(project, index = 0) {
  const image = safeUrl(project.image);
  const tags = (project.tags || [])
    .map((tag) => `<li class="tag">${escapeHtml(tag)}</li>`)
    .join("");

  const links = [];
  const demo = safeUrl(project.demoUrl);
  const repo = safeUrl(project.repoUrl);

  if (demo) {
    links.push(
      `<a class="text-link" href="${escapeHtml(
        demo
      )}" target="_blank" rel="noopener noreferrer" aria-label="Voir la démo de ${escapeHtml(
        project.title
      )} (nouvel onglet)">Démo ${icon("external")}</a>`
    );
  }
  if (repo) {
    links.push(
      `<a class="text-link" href="${escapeHtml(
        repo
      )}" target="_blank" rel="noopener noreferrer" aria-label="Voir le code de ${escapeHtml(
        project.title
      )} sur GitHub (nouvel onglet)">Code ${icon("github")}</a>`
    );
  }

  return `<article class="project-card" data-reveal data-delay="${Math.min(
    index,
    3
  )}">
    ${
      image
        ? `<figure class="project-media">
            <img src="${escapeHtml(image)}" alt="Aperçu du projet ${escapeHtml(
            project.title
          )}" width="1200" height="750" loading="lazy" decoding="async">
            ${
              project.featured
                ? '<span class="project-badge">À la une</span>'
                : ""
            }
          </figure>`
        : ""
    }
    <div class="project-body">
      <div class="project-top">
        <h3 class="project-title">${escapeHtml(project.title)}</h3>
        ${
          project.year
            ? `<span class="project-year">${escapeHtml(project.year)}</span>`
            : ""
        }
      </div>
      ${
        project.description
          ? `<p class="project-desc">${escapeHtml(project.description)}</p>`
          : ""
      }
      ${tags ? `<ul class="tag-list">${tags}</ul>` : ""}
      ${links.length ? `<div class="project-links">${links.join("")}</div>` : ""}
    </div>
  </article>`;
}

export function postCard(post, index = 0) {
  const href = articleUrl(post);
  return `<article class="post-card" data-reveal data-delay="${Math.min(
    index,
    3
  )}">
    <span class="post-date">${escapeHtml(formatDate(post.date))}</span>
    <h3 class="post-card-title">${escapeHtml(post.title)}</h3>
    <p class="post-excerpt">${escapeHtml(post.excerpt)}</p>
    <div class="post-foot">
      <span>${post.readMinutes} min de lecture</span>
      <span class="read-more">Lire l'article →</span>
    </div>
    <a class="post-card-link" href="${escapeHtml(href)}" aria-label="Lire : ${escapeHtml(
    post.title
  )}"></a>
  </article>`;
}

export function postRow(post) {
  const href = articleUrl(post);
  const tags = (post.tags || [])
    .map((tag) => `<li class="tag">${escapeHtml(tag)}</li>`)
    .join("");

  return `<article class="post-row" data-reveal>
    <div>
      <p class="post-row-meta">
        <span>${escapeHtml(formatDate(post.date))}</span>
        <span class="dot" aria-hidden="true"></span>
        <span>${post.readMinutes} min de lecture</span>
      </p>
      <h2><a href="${escapeHtml(href)}">${escapeHtml(post.title)}</a></h2>
      <p>${escapeHtml(post.excerpt)}</p>
      ${tags ? `<div class="post-row-foot"><ul class="tag-list">${tags}</ul></div>` : ""}
    </div>
    <div class="post-row-cta" aria-hidden="true">${icon("arrowRight")}</div>
  </article>`;
}
