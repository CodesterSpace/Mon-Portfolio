/** Page journal : liste de tous les articles publiés. */
import { loadPosts, loadSite } from "./data.js";
import { applySite, initChrome, initReveals, initScrollSpy } from "./ui.js";
import { postRow } from "./views.js";

const list = document.getElementById("post-list");
const count = document.getElementById("posts-count");

function render(posts) {
  if (!list) return;

  list.removeAttribute("aria-busy");

  if (!posts.length) {
    list.innerHTML =
      '<p class="empty-state">Aucun article publié pour le moment. Revenez bientôt !</p>';
    if (count) count.textContent = "";
    return;
  }

  list.innerHTML = posts.map(postRow).join("");
  if (count) {
    count.textContent = `${posts.length} article${posts.length > 1 ? "s" : ""}`;
  }
}

async function loadContent() {
  const [site, posts] = await Promise.all([loadSite(), loadPosts()]);

  applySite(site);
  document.title = `Journal — ${site.name}`;
  const description = document.querySelector('meta[name="description"]');
  if (description) {
    description.setAttribute(
      "content",
      `Notes, retours d'expérience et tutoriels par ${site.name}.`
    );
  }

  render(posts);
  initReveals();
}

initChrome();
initReveals();
initScrollSpy();
loadContent();
