/**
 * Contenu de secours.
 *
 * Le site affiche ces données tant que Firestore est vide ou injoignable.
 * Elles servent aussi de modèle : il suffit de recopier ces documents dans
 * la console Firebase pour rendre le site "dynamique".
 *
 * Aucune dépendance au DOM ici : ce fichier est également importé par le
 * script de seed (tools/seed.mjs).
 */

export const fallbackSite = {
  name: "Ibrahima Diallo",
  role: "Développeur web full-stack",
  tagline:
    "Je conçois des sites et des applications web rapides, accessibles et soignés — du premier prototype à la mise en production.",
  availability: "Disponible pour de nouvelles missions",
  location: "Lyon, France",
  email: "hello@ibrahima.diallo.dev",
  avatar: "assets/avatar.svg",
  resumeUrl: "",
  bio: `Développeur web depuis plus de six ans, je passe mes journées à transformer des idées en interfaces claires et en architectures simples à maintenir.

J'ai accompagné des startups, des agences et des indépendants : refontes de sites vitrines, applications métier, tableaux de bord temps réel. Ce que j'aime par-dessus tout, c'est trouver la solution la plus simple qui rende un produit vraiment utile.

Côté technique, je travaille principalement avec JavaScript et TypeScript, React ou Vue côté front, Node.js et Firebase côté back. Je soigne aussi la performance et l'accessibilité, parce qu'un beau site doit d'abord être un site utilisable.`,
  socials: [
    { label: "GitHub", url: "https://github.com/ibrahima.diallo", icon: "github" },
    { label: "LinkedIn", url: "https://www.linkedin.com/in/ibrahima.diallo", icon: "linkedin" },
    { label: "Email", url: "mailto:hello@ibrahima.diallo.dev", icon: "mail" },
  ],
  stats: [
    { value: "6+", label: "années d'expérience" },
    { value: "30+", label: "projets livrés" },
    { value: "12", label: "clients accompagnés" },
  ],
};

export const fallbackSkills = [
  { name: "HTML & CSS", category: "Frontend", level: 95, order: 1 },
  { name: "JavaScript / TypeScript", category: "Frontend", level: 90, order: 2 },
  { name: "React", category: "Frontend", level: 85, order: 3 },
  { name: "Vue.js", category: "Frontend", level: 75, order: 4 },
  { name: "Accessibilité (a11y)", category: "Frontend", level: 80, order: 5 },
  { name: "Node.js", category: "Backend", level: 85, order: 6 },
  { name: "Firebase", category: "Backend", level: 82, order: 7 },
  { name: "API REST & GraphQL", category: "Backend", level: 84, order: 8 },
  { name: "PostgreSQL", category: "Backend", level: 70, order: 9 },
  { name: "Python", category: "Backend", level: 65, order: 10 },
  { name: "Git & GitHub", category: "Outils & DevOps", level: 90, order: 11 },
  { name: "Vite", category: "Outils & DevOps", level: 82, order: 12 },
  { name: "Figma", category: "Outils & DevOps", level: 75, order: 13 },
  { name: "Docker", category: "Outils & DevOps", level: 62, order: 14 },
  { name: "CI / CD", category: "Outils & DevOps", level: 68, order: 15 },
];

export const fallbackProjects = [
  {
    title: "Atlas — tableau de bord analytique",
    description:
      "Application de pilotage pour une équipe marketing : indicateurs temps réel, segmentation d'audience et exports automatisés. Interface React, données Firestore et alertes par e-mail.",
    image: "assets/project-atlas.svg",
    tags: ["React", "TypeScript", "Firebase"],
    demoUrl: "https://example.com/atlas",
    repoUrl: "https://github.com/ibrahima.diallo/atlas",
    year: "2025",
    featured: true,
    order: 1,
  },
  {
    title: "Marché Local — e-commerce",
    description:
      "Boutique en ligne pour un réseau de producteurs régionaux : catalogue, panier, paiement Stripe et espace vendeur. Optimisée pour les connexions mobiles lentes.",
    image: "assets/project-marche.svg",
    tags: ["Vue.js", "Node.js", "Stripe"],
    demoUrl: "https://example.com/marche-local",
    repoUrl: "",
    year: "2024",
    featured: true,
    order: 2,
  },
  {
    title: "Studio Nova — site vitrine",
    description:
      "Site vitrine d'un studio de création avec animations au scroll, blog et formulaire de contact. Score Lighthouse de 100 en performance et accessibilité.",
    image: "assets/project-nova.svg",
    tags: ["HTML", "CSS", "JavaScript"],
    demoUrl: "https://example.com/studio-nova",
    repoUrl: "https://github.com/ibrahima.diallo/studio-nova",
    year: "2024",
    featured: false,
    order: 3,
  },
  {
    title: "DevNotes — notes Markdown",
    description:
      "Éditeur de notes minimaliste avec recherche instantanée, dossiers et synchronisation hors-ligne. Une PWA installable, pensée pour le clavier.",
    image: "assets/project-devnotes.svg",
    tags: ["PWA", "TypeScript", "IndexedDB"],
    demoUrl: "https://example.com/devnotes",
    repoUrl: "https://github.com/ibrahima.diallo/devnotes",
    year: "2023",
    featured: false,
    order: 4,
  },
];

const postPerformance = `## La performance est une fonctionnalité

Un site rapide n'est pas un luxe : c'est ce qui fait la différence entre un visiteur qui explore et un visiteur qui repart. Sur un portfolio, chaque seconde compte.

Voici les leviers que j'applique systématiquement, dans l'ordre.

## 1. Ne charger que ce dont on a besoin

Le SDK Firebase est puissant, mais rien ne justifie de payer son coût au premier rendu. Les modules ES permettent d'importer à la demande :

\`\`\`js
const { initializeApp } = await import(
  "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js"
);
const { getFirestore } = await import(
  "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js"
);
\`\`\`

Dans ce portfolio, Analytics n'est chargé que sur le site en production, jamais en local.

## 2. Lire Firestore une seule fois

Pour du contenu qui change rarement (projets, compétences, articles), inutile d'ouvrir un listener temps réel. Un \`getDocs()\` suivi d'un tri côté client suffit et coûte beaucoup moins cher :

\`\`\`js
const snapshot = await getDocs(collection(db, "projects"));
const projects = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
\`\`\`

> Règle simple : temps réel pour les données collaboratives, lecture unique pour le contenu éditorial.

## 3. Traiter les images

- formats modernes (WebP, AVIF) et dimensions adaptées ;
- \`loading="lazy"\` en dessous de la ligne de flottaison ;
- \`width\` et \`height\` pour éviter les sauts de mise en page.

## 4. Mesurer avant d'optimiser

Un audit Lighthouse sur mobile, en mode "Slow 4G", révèle vite les vrais problèmes. On corrige une chose à la fois, puis on mesure à nouveau. C'est moins spectaculaire qu'une réécriture complète, mais infiniment plus efficace.

## En résumé

La performance se joue dans les détails : moins de JavaScript, des requêtes ciblées et des images maîtrisées. Le reste, c'est du confort.`;

const postCss = `## Le CSS jetable ne l'est jamais

On croit souvent écrire du style "temporaire" pour une maquette. Six mois plus tard, ce même CSS est en production, avec trois variantes de la même couleur et deux façons d'arrondir un bouton.

Quelques habitudes simples suffisent pour éviter ça.

## Commencer par les tokens

Tout part d'un petit jeu de variables : couleurs, rayons, espacements, ombres.

\`\`\`css
:root {
  --bg: #070a10;
  --surface: #0f1622;
  --accent: #5eead4;
  --radius: 16px;
  --space: 24px;
}
\`\`\`

Le thème clair devient alors un simple remplacement de variables sur la racine, sans dupliquer une seule règle de composant.

## Un composant, une responsabilité

Une classe doit décrire ce qu'un élément est, pas où il se trouve. \`.card\` se réutilise ; \`.sidebar > div:nth-child(2) .box\` est une dette technique instantanée.

- éviter les sélecteurs trop profonds ;
- préférer les classes utilitaires courtes pour l'espacement ;
- garder une seule source de vérité par composant.

## Organiser le fichier comme le site

Même sans framework, un fichier CSS peut rester lisible :

1. tokens et thèmes ;
2. reset et base ;
3. utilitaires ;
4. composants ;
5. pages et responsive.

Numéroter les sections avec des commentaires coûte dix secondes et fait gagner des heures.

## Tester le pire cas

Le vrai test, ce n'est pas la maquette parfaite : c'est un titre deux fois plus long, un texte traduit, un écran de 320 px, ou un utilisateur qui zoome à 200 %. Un CSS robuste encaisse tout ça sans casser.

> Un design system n'est pas un luxe de grande équipe : c'est ce qui permet à une petite équipe de rester rapide.`;

const postHosting = `## Un déploiement simple, sans serveur

Netlify est l'un des moyens les plus rapides de mettre un site statique en ligne : CDN mondial, HTTPS automatique et prévisualisations par branche, le tout sans gérer de machine.

Voici le chemin complet.

## 1. Préparer ce qui sera publié

Le site n'a besoin d'aucune compilation : le HTML, le CSS, le JS et les images sont publiés tels quels.

## 2. Déployer depuis Git

Importez le dépôt sur Netlify, laissez la commande de build vide et indiquez la racine du projet comme dossier de publication. Chaque \`git push\` redéploie le site.

## 3. En ligne de commande

\`\`\`bash
npx netlify-cli login
npx netlify-cli deploy --prod --dir=.
\`\`\`

Le site est en ligne en quelques secondes, sur une URL du type \`mon-site.netlify.app\`.

## 4. Ajouter un domaine personnalisé

Dans **Site configuration → Domain management**, ajoutez votre domaine. Un enregistrement DNS de type \`A\` ou \`CNAME\` suffit : le certificat HTTPS est généré automatiquement.

## Et Firestore ?

Les données restent hébergées par Firebase. Les règles de sécurité se déploient séparément :

\`\`\`bash
firebase deploy --only firestore:rules
\`\`\`

Pensez à verrouiller les écritures : sur un portfolio en lecture seule, seuls les messages de contact doivent pouvoir être créés.

> Un déploiement réussi n'est pas la fin du travail : c'est le début du suivi.`;

const postA11y = `## L'accessibilité profite à tout le monde

Un site accessible n'est pas un site "pour quelques personnes". C'est un site qui reste utilisable avec un clavier, un lecteur d'écran, un écran en plein soleil ou une connexion capricieuse.

Voici les bases que j'applique sur chaque projet.

## Commencer par la sémantique

Un \`<button>\` pour une action, un \`<a>\` pour une navigation. Les titres suivent une hiérarchie logique, de \`<h1>\` à \`<h2>\`, sans sauter d'étape pour des raisons esthétiques.

\`\`\`html
<nav aria-label="Navigation principale">
  <a href="#projets">Projets</a>
</nav>
\`\`\`

## Le clavier d'abord

Tabulation, Entrée, Échap : tout doit fonctionner sans souris. Un lien d'évitement en haut de page permet d'aller directement au contenu. Et l'indicateur de focus doit rester visible — jamais \`outline: none\` sans alternative.

## Des contrastes suffisants

Un texte courant doit atteindre un ratio de 4,5:1 minimum. Les outils de développement du navigateur calculent ce ratio directement. Pour le texte décoratif, on peut descendre, mais jamais pour une information utile.

## Respecter les préférences

\`\`\`css
@media (prefers-reduced-motion: reduce) {
  * {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
  }
}
\`\`\`

Les animations ne doivent jamais être une condition d'accès au contenu.

## Tester, encore

- navigation complète au clavier ;
- zoom à 200 % sans perte de contenu ;
- lecteur d'écran sur les parcours clés ;
- audit automatique (Lighthouse, axe) pour les oublis évidents.

L'accessibilité n'est pas une case à cocher : c'est une façon de construire, qui améliore l'expérience de tous.`;

export const fallbackPosts = [
  {
    title: "Optimiser les performances d'un site Firebase",
    slug: "optimiser-performances-site-firebase",
    excerpt:
      "Chargement à la demande, lectures ciblées, images maîtrisées : les leviers simples qui font vraiment gagner des secondes.",
    content: postPerformance,
    cover: "",
    tags: ["Performance", "Firebase", "Web"],
    publishedAt: "2026-05-12",
    published: true,
  },
  {
    title: "Écrire du CSS qui dure",
    slug: "ecrire-du-css-qui-dure",
    excerpt:
      "Tokens, composants et organisation : comment garder une feuille de style lisible même après deux ans d'évolutions.",
    content: postCss,
    cover: "",
    tags: ["CSS", "Design system"],
    publishedAt: "2026-02-03",
    published: true,
  },
  {
    title: "Déployer un portfolio statique avec Netlify",
    slug: "deployer-portfolio-statique-netlify",
    excerpt:
      "Du dossier dist au domaine personnalisé : le déploiement complet, étape par étape.",
    content: postHosting,
    cover: "",
    tags: ["Netlify", "Déploiement"],
    publishedAt: "2025-11-20",
    published: true,
  },
  {
    title: "Accessibilité : les bases qui changent tout",
    slug: "accessibilite-les-bases-qui-changent-tout",
    excerpt:
      "Sémantique, clavier, contrastes et préférences de mouvement : les fondations d'un site utilisable par tous.",
    content: postA11y,
    cover: "",
    tags: ["Accessibilité", "HTML"],
    publishedAt: "2025-09-14",
    published: true,
  },
];
