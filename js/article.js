/** Lecture d'un article : /article.html?slug=mon-article */
import { loadPosts, loadSite } from "./data.js";
import { renderMarkdown } from "./markdown.js";
import { applySite, initChrome, initReveals, initScrollSpy } from "./ui.js";
import { escapeHtml, formatDate } from "./utils.js";
import { postCard } from "./views.js";

const slug = new URLSearchParams(window.location.search).get("slug");

function showNotFound(site) {
  document.title = `Article introuvable — ${site.name}`;

  const title = document.getElementById("article-title");
  if (title) title.textContent = "Article introuvable";

  const meta = document.getElementById("article-meta");
  if (meta) meta.remove();

  const tags = document.getElementById("article-tags");
  if (tags) tags.remove();

  const body = document.getElementById("article-body");
  if (body) {
    body.innerHTML = `<p>Cet article n'existe pas ou n'est plus publié.</p>
      <p><a class="text-link" href="blog.html">← Retour au journal</a></p>`;
  }

  document.getElementById("article-author")?.remove();
  document.getElementById("more-posts")?.remove();
}

function renderArticle(post, site, posts) {
  document.title = `${post.title} — ${site.name}`;

  const description = document.querySelector('meta[name="description"]');
  if (description) description.setAttribute("content", post.excerpt);
  const ogTitle = document.querySelector('meta[property="og:title"]');
  if (ogTitle) ogTitle.setAttribute("content", post.title);
  const ogDescription = document.querySelector('meta[property="og:description"]');
  if (ogDescription) ogDescription.setAttribute("content", post.excerpt);

  const title = document.getElementById("article-title");
  if (title) title.textContent = post.title;

  const meta = document.getElementById("article-meta");
  if (meta) {
    meta.innerHTML = `<span>${escapeHtml(formatDate(post.date))}</span>
      <span class="dot" aria-hidden="true"></span>
      <span>${post.readMinutes} min de lecture</span>
      <span class="dot" aria-hidden="true"></span>
      <span>Par ${escapeHtml(site.name)}</span>`;
  }

  const tags = document.getElementById("article-tags");
  if (tags) {
    tags.innerHTML = (post.tags || [])
      .map((tag) => `<li class="tag">${escapeHtml(tag)}</li>`)
      .join("");
    if (!post.tags?.length) tags.remove();
  }

  const body = document.getElementById("article-body");
  if (body) {
    body.innerHTML = renderMarkdown(post.content);
  }

  const author = document.getElementById("article-author");
  if (author) author.hidden = false;

  const others = posts.filter((item) => item.slug !== post.slug).slice(0, 3);
  const more = document.getElementById("more-posts");
  const moreGrid = document.getElementById("more-posts-grid");

  if (more && moreGrid && others.length) {
    moreGrid.innerHTML = others.map(postCard).join("");
    more.hidden = false;
  }
}

async function loadContent() {
  const [site, posts] = await Promise.all([loadSite(), loadPosts()]);

  applySite(site);

  const post = slug ? posts.find((item) => item.slug === slug) : null;

  if (!post) {
    showNotFound(site);
    return;
  }

  renderArticle(post, site, posts);
  initReveals();
}

initChrome();
initScrollSpy();
loadContent();
