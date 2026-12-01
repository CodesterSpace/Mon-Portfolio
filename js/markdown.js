/**
 * Mini-rendu Markdown (sans dépendance, ~100 lignes).
 *
 * Prise en charge : titres, paragraphes, listes, citations, blocs de code,
 * séparateurs, gras, italique, code inline, liens et images.
 * Le HTML saisi est échappé : seules les balises générées ici sont produites.
 */
import { escapeHtml, safeUrl } from "./utils.js";

function inline(text) {
  let html = escapeHtml(text);

  html = html.replace(/`([^`]+)`/g, "<code>$1</code>");

  /* Les URL peuvent contenir des parenthèses : `javascript:alert(1)`. */
  const destination = String.raw`((?:[^()\s]|\([^()\s]*\))+)`;

  html = html.replace(
    new RegExp(String.raw`!\[([^\]]*)\]\(${destination}\)`, "g"),
    (_match, alt, url) =>
      `<img src="${safeUrl(url)}" alt="${alt}" loading="lazy" decoding="async">`
  );

  html = html.replace(
    new RegExp(String.raw`\[([^\]]+)\]\(${destination}\)`, "g"),
    (_match, label, url) => {
      const href = safeUrl(url, "#");
      const external = /^https?:/i.test(href);
      const attrs = external
        ? ' target="_blank" rel="noopener noreferrer"'
        : "";
      return `<a href="${href}"${attrs}>${label}</a>`;
    }
  );

  html = html.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  html = html.replace(/(^|[\s(])\*([^*\n]+)\*/g, "$1<em>$2</em>");
  html = html.replace(/(^|[\s(])_([^_\n]+)_/g, "$1<em>$2</em>");

  return html;
}

function isBlockStart(line) {
  return (
    /^#{1,6}\s+/.test(line) ||
    /^```/.test(line) ||
    /^>\s?/.test(line) ||
    /^[-*+]\s+/.test(line) ||
    /^\d+[.)]\s+/.test(line) ||
    /^(-{3,}|\*{3,}|_{3,})$/.test(line)
  );
}

export function renderMarkdown(markdown) {
  const lines = String(markdown ?? "").replace(/\r\n?/g, "\n").split("\n");
  const output = [];
  let index = 0;

  while (index < lines.length) {
    const line = lines[index];
    const trimmed = line.trim();

    if (!trimmed) {
      index += 1;
      continue;
    }

    /* Bloc de code */
    if (/^```/.test(trimmed)) {
      const language = trimmed.slice(3).trim();
      const code = [];
      index += 1;
      while (index < lines.length && !/^```/.test(lines[index].trim())) {
        code.push(lines[index]);
        index += 1;
      }
      index += 1;
      const cls = language ? ` class="language-${escapeHtml(language)}"` : "";
      output.push(
        `<pre><code${cls}>${escapeHtml(code.join("\n"))}</code></pre>`
      );
      continue;
    }

    /* Séparateur */
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      output.push("<hr>");
      index += 1;
      continue;
    }

    /* Titres : # et ## = niveau 2, ### = 3, ####+ = 4 */
    const heading = /^(#{1,6})\s+(.*)$/.exec(trimmed);
    if (heading) {
      const length = heading[1].length;
      const level = length <= 2 ? 2 : length === 3 ? 3 : 4;
      output.push(`<h${level}>${inline(heading[2])}</h${level}>`);
      index += 1;
      continue;
    }

    /* Liste à puces */
    if (/^[-*+]\s+/.test(trimmed)) {
      const items = [];
      while (index < lines.length && /^[-*+]\s+/.test(lines[index].trim())) {
        items.push(
          `<li>${inline(lines[index].trim().replace(/^[-*+]\s+/, ""))}</li>`
        );
        index += 1;
      }
      output.push(`<ul>${items.join("")}</ul>`);
      continue;
    }

    /* Liste numérotée */
    if (/^\d+[.)]\s+/.test(trimmed)) {
      const items = [];
      while (index < lines.length && /^\d+[.)]\s+/.test(lines[index].trim())) {
        items.push(
          `<li>${inline(lines[index].trim().replace(/^\d+[.)]\s+/, ""))}</li>`
        );
        index += 1;
      }
      output.push(`<ol>${items.join("")}</ol>`);
      continue;
    }

    /* Citation */
    if (/^>\s?/.test(trimmed)) {
      const quote = [];
      while (index < lines.length && /^>\s?/.test(lines[index].trim())) {
        quote.push(lines[index].replace(/^\s*>\s?/, ""));
        index += 1;
      }
      output.push(`<blockquote><p>${inline(quote.join(" "))}</p></blockquote>`);
      continue;
    }

    /* Paragraphe */
    const paragraph = [trimmed];
    index += 1;
    while (
      index < lines.length &&
      lines[index].trim() &&
      !isBlockStart(lines[index].trim())
    ) {
      paragraph.push(lines[index].trim());
      index += 1;
    }
    output.push(`<p>${inline(paragraph.join(" "))}</p>`);
  }

  return output.join("\n");
}
