# Mon Portfolio

Portfolio personnel **dynamique et léger** : HTML, CSS et JavaScript natifs, données servies par **Cloud Firestore** et hébergement **Netlify**.

- Aucun framework, aucun bundler : le navigateur charge directement les modules ES.
- Contenu dynamique (profil, compétences, projets, articles) lu depuis Firestore.
- Contenu de secours intégré : le site reste complet même si Firestore est vide ou indisponible.
- Thème clair / sombre, responsive, animations respectant `prefers-reduced-motion`.
- Blog avec un mini-rendu Markdown sécurisé (pas de HTML injecté).
- Formulaire de contact enregistré dans Firestore, validé côté client **et** par les règles de sécurité.
- Analytics chargé uniquement en production, à la demande.

## Structure

```
Mon Portfolio/
├── index.html               # accueil (hero, à propos, compétences, projets, blog, contact)
├── blog.html                # liste des articles
├── article.html             # lecture d'un article (?slug=...)
├── 404.html
├── css/style.css            # design system complet (thèmes, composants, responsive)
├── js/
│   ├── firebase-init.js     # config + initialisation (Firebase v13.4.0 via CDN)
│   ├── data.js              # lectures Firestore + repli local
│   ├── content.js           # contenu de secours / modèle de données
│   ├── home.js              # rendu de l'accueil
│   ├── blog.js              # rendu de la liste
│   ├── article.js           # rendu d'un article
│   ├── contact.js           # formulaire → collection messages
│   ├── markdown.js          # mini-parseur Markdown
│   ├── ui.js                # navigation, thème, icônes, animations
│   ├── views.js             # cartes projets / articles
│   └── utils.js             # helpers (dates, échappement, slugs…)
├── assets/                  # avatar, favicon, aperçus de projets (SVG locaux)
├── portfolio-config/         # espace d'administration privé
│   ├── index.html            # connexion Firebase Auth
│   ├── admin.css
│   └── admin.js              # profil, compétences, projets, articles, messages
├── netlify.toml             # publication directe de la racine, sans build
├── firebase.json            # configuration Firestore (règles)
├── firestore.rules          # sécurité (lecture publique, écriture administrateur)
├── .firebaserc              # projet Firebase par défaut
├── package.json             # scripts dev / seed
└── tools/seed.mjs           # import optionnel du contenu de démo dans Firestore
```

Le site est publié tel quel : aucun build, aucun dossier généré. Netlify sert directement ces fichiers.

## Démarrage local

Les modules ES ne fonctionnent pas en ouvrant `index.html` par double-clic (`file://`). Il faut un petit serveur local :

```bash
npm run dev
# puis http://localhost:5173
```

Équivalent sans npm : `npx serve .`, ou l'extension « Live Server » de VS Code.

## 1. Activer Firestore

Dans la [console Firebase](https://console.firebase.google.com/project/mon-portfolio-6add3) :

1. **Créer une base de données Firestore** (mode production), région proche de vos visiteurs (ex. `europe-west1`).
2. Créer les documents décrits ci-dessous — ou utilisez le script de seed.
3. Déployer les règles de sécurité (voir plus bas).

Tant que Firestore est vide, le site affiche automatiquement le contenu de `js/content.js`.

## 2. Modèle de données

### Document `site/main`

| Champ          | Type   | Exemple                                                        |
| -------------- | ------ | -------------------------------------------------------------- |
| `name`         | string | `Ibrahima Diallo`                                                  |
| `role`         | string | `Développeur web full-stack`                                   |
| `tagline`      | string | Phrase d'accroche du hero                                      |
| `availability` | string | `Disponible pour de nouvelles missions`                        |
| `location`     | string | `Lyon, France`                                                 |
| `email`        | string | `ibrahima.diallo1701@gmail.com`                                     |
| `avatar`       | string | `assets/avatar.svg` ou une URL https                          |
| `resumeUrl`    | string | URL du CV (laisser vide pour masquer le bouton)                |
| `bio`          | string | Plusieurs paragraphes séparés par une ligne vide               |
| `socials`      | array  | `[{ label, url, icon }]` — `icon` : `github`, `linkedin`, `mail` ou `link` |
| `stats`        | array  | `[{ value: "6+", label: "années d'expérience" }]`              |

### Collection `skills`

| Champ      | Type    | Notes                                      |
| ---------- | ------- | ------------------------------------------ |
| `name`     | string  | `JavaScript / TypeScript`                  |
| `category` | string  | `Frontend`, `Backend`, `Outils & DevOps`…  |
| `level`    | number  | 0 à 100                                    |
| `order`    | number  | ordre d'affichage (optionnel)              |

### Collection `projects`

| Champ         | Type    | Notes                                      |
| ------------- | ------- | ------------------------------------------ |
| `title`       | string  |                                            |
| `description` | string  | 2–3 phrases                                |
| `image`       | string  | chemin local (`assets/...`) ou URL https   |
| `tags`        | array   | `["React", "Firebase"]`                    |
| `demoUrl`     | string  | laisser vide pour masquer le lien          |
| `repoUrl`     | string  | laisser vide pour masquer le lien          |
| `year`        | string  | `2025`                                     |
| `featured`    | boolean | remonte le projet et affiche « À la une »  |
| `order`       | number  | ordre d'affichage                          |

### Collection `posts`

| Champ         | Type      | Notes                                             |
| ------------- | --------- | ------------------------------------------------- |
| `title`       | string    |                                                   |
| `slug`        | string    | identifiant d'URL, ex. `mon-article`              |
| `excerpt`     | string    | résumé (généré depuis le contenu si absent)       |
| `content`     | string    | Markdown (voir syntaxe plus bas)                  |
| `tags`        | array     |                                                   |
| `publishedAt` | timestamp | date de publication                               |
| `published`   | boolean   | `false` pour masquer l'article                    |

### Collection `messages`

Écrite uniquement par le formulaire de contact (jamais depuis l'interface d'admin) :

`name`, `email`, `subject`, `message` (strings) et `createdAt` (timestamp serveur).

Les messages se lisent dans la console Firebase (la règle interdit la lecture côté client). Pensez à les exporter ou à les supprimer régulièrement.

## 3. Importer le contenu de démonstration (optionnel)

Deux méthodes :

**A. À la main** — recopiez les documents depuis `js/content.js` dans la console Firestore.

**B. Script de seed** — plus rapide pour tout créer d'un coup :

```bash
npm install -D firebase-admin
```

Téléchargez une clé de compte de service (Paramètres du projet → Comptes de service → Générer une nouvelle clé privée), puis sous PowerShell :

```powershell
$env:GOOGLE_APPLICATION_CREDENTIALS = "C:\chemin\service-account.json"
npm run seed
```

Le script écrit `site/main`, les compétences, les projets et les articles. Il ne touche pas aux messages.

## 4. Déployer les règles Firestore

```bash
npm install -g firebase-tools
firebase login
firebase use mon-portfolio-6add3
firebase deploy --only firestore:rules
```

Sans ligne de commande : ouvrez **Console Firebase → Firestore Database →
Règles**, collez le contenu de `firestore.rules`, puis cliquez sur **Publier**.

Les règles appliquent :

- lecture publique du contenu (`site`, `skills`, `projects`, `posts` publiés) ;
- écriture réservée au compte administrateur connecté (`portfolio-config/`) ;
- brouillons d'articles privés (seul l'admin peut les lire) ;
- création de messages autorisée avec validation stricte (champs, longueurs, e-mail, horodatage serveur) ;
- lecture et suppression des messages réservées à l'administrateur ;
- tout le reste fermé.

## 5. Espace d'administration

L'interface est dans `portfolio-config/` et sera accessible à l'adresse
`https://codesterspace.netlify.app/portfolio-config/`.

### A. Activer la connexion

1. Console Firebase → **Authentication** → **Commencer**.
2. Onglet **Sign-in method** → activer **E-mail / mot de passe**.
3. Onglet **Users** → **Ajouter un utilisateur** :
   - e-mail : `iboufreshboy@gmail.com` ;
   - mot de passe : celui de votre choix (6 caractères minimum).
4. Recommandé : **Authentication → Settings → User actions** → décocher
   « Enable create (sign-up) » une fois le compte créé, pour empêcher toute
   inscription publique.

### B. Autoriser le domaine

Dans **Authentication → Settings → Authorized domains**, ajoutez
`codesterspace.netlify.app` si vous utilisez plus tard la connexion Google ou
les liens par e-mail.

### C. Utiliser l'administration

Ouvrez `/portfolio-config/`, connectez-vous, puis gérez :

- **Profil** : nom, rôle, accroche, coordonnées, réseaux, chiffres clés, bio ;
- **Compétences** : nom, catégorie, niveau (0–100), ordre, avec un bouton
  « Ajouter » qui ouvre des cartes pour en créer plusieurs et un bouton +
  pour ajouter une carte ; chaque carte peut être supprimée ;
- **Projets** : description, image, technologies, liens, année, mise à la une ;
- **Articles** : contenu Markdown, date, image de couverture, brouillon/publié ;
- **Messages** : lecture et suppression des messages du formulaire.

Les modifications sont immédiatement visibles sur le site après rechargement.
L'adresse autorisée est définie à deux endroits, à garder synchronisés :
`portfolio-config/admin.js` (`ADMIN_EMAIL`) et `firestore.rules` (`isAdmin()`).

## 6. Déployer le site sur Netlify

Le site est purement statique : Netlify publie directement la racine du projet, sans commande de build. Le fichier `netlify.toml` ne contient que `publish = "."`.

### A. Depuis Git (recommandé)

1. Poussez le projet sur GitHub, GitLab ou Bitbucket.
2. Sur [app.netlify.com](https://app.netlify.com), cliquez sur **Add new site → Import an existing project**, puis choisissez le dépôt.
3. Netlify lit `netlify.toml` et applique automatiquement :
   - **Build command** : vide
   - **Publish directory** : `.`
4. Lancez le déploiement.

Chaque mise à jour poussée sur la branche principale redéploie le site.

### B. En ligne de commande

```bash
npx netlify-cli login
npx netlify-cli deploy --prod --dir=.
```

La première commande ouvre le navigateur pour autoriser Netlify ; la seconde publie le dossier du projet.

### C. Glisser-déposer

Rendez-vous sur [app.netlify.com/drop](https://app.netlify.com/drop) et glissez le dossier du projet. Suffisant pour une première mise en ligne, mais il faudra répéter l'opération à chaque modification.

Une fois déployé :

- Netlify fournit une URL du type `https://nom-du-site.netlify.app` et un certificat HTTPS automatique.
- `404.html` est servi automatiquement pour les URL inconnues (la page utilise des chemins absolus, elle fonctionne donc aussi sur une URL profonde).
- Les pages restent accessibles via `blog.html` ou `/blog` ; les liens internes utilisent volontairement `.html` pour fonctionner aussi en local.
- Firestore reste hébergé par Firebase : Netlify ne sert que les fichiers HTML/CSS/JS/SVG.
- Domaine personnalisé : **Site configuration → Domain management → Add a domain**, puis suivez les indications DNS.
- Les balises `og:image` utilisent déjà `https://codesterspace.netlify.app/assets/avatar.svg`.

> Les fichiers internes (`README.md`, `firestore.rules`, `firebase.txt`, `firebase.json`, `.firebaserc`, `package.json`, `tools/`) sont publiés avec le site, mais `netlify.toml` les intercepte : leur URL renvoie la page 404. Les fichiers du site (`index.html`, `css/`, `js/`, `assets/`…) ne sont pas concernés.

> Le déploiement Firebase Hosting n'est plus utilisé. Seule la commande `firebase deploy --only firestore:rules` reste nécessaire pour Firestore.

> Si vous avez restreint la clé API Firebase par référent HTTP, ajoutez votre domaine Netlify (et `*.netlify.app/*` pour les aperçus de déploiement) dans **Google Cloud Console → APIs & Services → Credentials**. Par défaut, la clé n'est pas restreinte et rien n'est à faire.

## 7. Personnaliser

| Quoi                        | Où                                                        |
| --------------------------- | --------------------------------------------------------- |
| Textes / projets par défaut | `js/content.js`                                            |
| Couleurs, espacements       | variables `:root` et `[data-theme="light"]` dans `css/style.css` |
| Photo / monogramme          | `assets/avatar.svg` (ou une URL dans Firestore)            |
| Favicon                     | `assets/favicon.svg`                                       |
| Icônes réseaux              | objet `ICONS` dans `js/ui.js`                              |
| Titre / meta / Open Graph   | balises `<head>` des pages HTML                           |
| Projet Firebase             | `js/firebase-init.js`, `.firebaserc`                       |
| Hébergement                 | `netlify.toml` (domaine via l'interface Netlify)          |

Pour changer de projet Firebase, remplacez la configuration dans `js/firebase-init.js` et mettez à jour `.firebaserc`. La configuration Web n'est pas un secret : la sécurité repose sur les règles Firestore.

Pensez aussi à mettre à jour les URL `og:image` (actuellement `https://codesterspace.netlify.app/assets/avatar.svg`) et les noms présents dans les balises `<head>`, qui servent aux robots et aux partages.

## 8. Syntaxe Markdown des articles

```markdown
## Titre de section
### Sous-titre

Paragraphe avec **gras**, *italique*, `code` et [un lien](https://exemple.com).

- point de liste
- second point

> Citation mise en avant

```js
console.log("bloc de code");
```

![Texte alternatif](assets/image.svg)
```

Le HTML saisi dans le contenu est échappé : seules les balises générées par le parseur sont produites.

## Notes techniques

- **Performance** : une seule requête Firestore par collection et par page (`getDocs`), tri côté client, aucun listener temps réel pour du contenu éditorial.
- **Fallback** : si Firestore échoue (règles non déployées, hors ligne, quota), le site bascule sur `content.js` après 8 secondes maximum et reste utilisable.
- **Analytics** : le module n'est importé que sur un vrai domaine (jamais sur `localhost`).
- **Accessibilité** : lien d'évitement, navigation clavier, focus visible, contrastes, `aria-live` sur le formulaire, animations désactivables.
- **Sécurité** : contenu public en lecture seule, écriture des messages validée par les règles, anti-spam (champ piège + délai de 30 s), HTML échappé, URL `javascript:` bloquées.

## Pistes d'évolution

- Page d'administration protégée par Firebase Authentication pour éditer le contenu sans passer par la console.
- Notification e-mail à chaque nouveau message (Cloud Functions + extension « Trigger Email »).
- Pages projet détaillées (`/projet.html?slug=...`).
- Flux RSS et `sitemap.xml`.
- Images en WebP/AVIF et génération d'une vraie image Open Graph PNG.
