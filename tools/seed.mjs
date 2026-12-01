/**
 * Remplit Firestore avec le contenu de démonstration de js/content.js.
 *
 * Prérequis :
 *   1. npm install -D firebase-admin
 *   2. Télécharger une clé de compte de service depuis la console Firebase
 *      (Paramètres du projet > Comptes de service > Générer une nouvelle clé privée)
 *   3. $env:GOOGLE_APPLICATION_CREDENTIALS = "C:\chemin\service-account.json"
 *
 * Usage : npm run seed
 */
import {
  fallbackPosts,
  fallbackProjects,
  fallbackSite,
  fallbackSkills,
} from "../js/content.js";
import { slugify } from "../js/utils.js";

const projectId =
  process.env.GCLOUD_PROJECT ||
  process.env.FIREBASE_PROJECT_ID ||
  "mon-portfolio-6add3";

let adminApp;
let adminFirestore;

try {
  adminApp = await import("firebase-admin/app");
  adminFirestore = await import("firebase-admin/firestore");
} catch {
  console.error(
    "\nfirebase-admin est absent. Installez-le d'abord :\n  npm install -D firebase-admin\n"
  );
  process.exit(1);
}

let app;
try {
  app = adminApp.initializeApp({
    credential: adminApp.applicationDefault(),
    projectId,
  });
} catch (error) {
  console.error(
    "\nImpossible d'initialiser firebase-admin.\n" +
      "Définissez GOOGLE_APPLICATION_CREDENTIALS vers un fichier de compte de service.\n"
  );
  console.error(error.message);
  process.exit(1);
}

const db = adminFirestore.getFirestore(app);

const batch = db.batch();

batch.set(db.doc("site/main"), fallbackSite);

fallbackSkills.forEach((skill) => {
  const id = slugify(skill.name) || `skill-${Math.random().toString(36).slice(2, 8)}`;
  batch.set(db.collection("skills").doc(id), skill);
});

fallbackProjects.forEach((project) => {
  const id =
    slugify(project.title) || `project-${Math.random().toString(36).slice(2, 8)}`;
  batch.set(db.collection("projects").doc(id), project);
});

fallbackPosts.forEach((post) => {
  const id = post.slug || slugify(post.title);
  batch.set(db.collection("posts").doc(id), {
    ...post,
    publishedAt: new Date(`${post.publishedAt}T09:00:00Z`),
  });
});

try {
  await batch.commit();
  console.log(
    `\n✓ Contenu importé dans « ${projectId} » :\n` +
      `  • 1 document site/main\n` +
      `  • ${fallbackSkills.length} compétences\n` +
      `  • ${fallbackProjects.length} projets\n` +
      `  • ${fallbackPosts.length} articles\n\n` +
      `Les messages de contact restent vides : ils arriveront via le formulaire.\n`
  );
} catch (error) {
  console.error("\nÉchec de l'import :", error.message);
  process.exitCode = 1;
}
