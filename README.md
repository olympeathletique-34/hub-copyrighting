# Hub copywriting

Outil de gestion des contenus de copywriting : https://hub-copyrighting.vercel.app

## Principe
- **Accueil** : tous les projets en vignettes, avec l'étape en cours, la barre d'avancement, le nombre de pages de tunnel, de produits, de fichiers à affecter, de contenus validés, de notes ✏️ et 🧪, la prochaine action et l'échéance.
- **Pilotage** (par projet) : méthode « du produit au tunnel complet » en 7 étapes : **Étude de marché → Offre et décisions → Produits → Tunnel → Relecture & tests → Lancement → Optimisation**.
  - À chaque étape, un **prompt par IA** (Claude, ChatGPT, Gemini, Mistral, + autre IA) : « 📋 Prompt » le copie et ouvre la conversation de l'IA. Mode indépendant (chaque IA travaille seule) sauf la relecture (mode analyse). Chaque IA rend sa réponse dans `<projet>/avis/<etape>/<ia>.md` (ou on la colle avec « ⤵ ») ; un bloc pliable par IA.
  - **Étude de marché** : prompt en 7 étapes (Wiebe / RMBC / Leloup) dont la matière première est le texte des produits et pages du dépôt, + bilan de chaque contenu existant (garder / modifier où / supprimer / créer) + questions. Brief de départ facultatif (niche, format, prix, cible).
  - **Synthèse** : « 🧩 Prompt de synthèse » (mode analyse) puis « ⤵ Coller la synthèse » : remplit la fiche (douleurs, échecs, désirs, conscience, mécanisme, offre, architecture du tunnel, hooks, objections, mantra, modifications des contenus) dans `gestion-projet.md`.
  - **Questions des IA** : importées depuis leurs réponses, tu réponds dans le hub ; enregistrées dans `<projet>/questions.md` et transmises comme décisions dans tous les prompts suivants.
  - **Produits / Tunnel** : chaque IA écrit ses versions dans de nouveaux fichiers suffixés par son nom (pubs, capture, emails, vente, order bump, upsell, downsell, high ticket, merci), avec les balises `hub:` dont `hub:auteur` ; le hub les affiche avec le nom de l'IA.
  - Vérifications automatiques par étape (réponses reçues, fiche remplie, questions répondues, pages présentes…) et liste « À faire maintenant ». « Réinitialiser le pilotage » repart de zéro avec la nouvelle méthode (ancien cadrage gardé dans l'historique GitHub).
- **Carnet** (par projet) : capture rapide de notes à faire traiter plus tard par une IA (idée, contenu, promesse, accroche, paragraphe de vente, objection, verbatim), avec statut (à traiter, en cours, traitée, écartée), fichier visé, filtres et recherche. Enregistré dans `<projet>/carnet.md` (hub-projets). Bouton « Brief IA » pour faire traiter les notes ouvertes.
- **Réponses de Claude aux notes** : le hub repère les notes nouvelles ou modifiées (empreinte du contenu) et les envoie à Claude, avec le contexte du projet (objectif, étape, gestion-projet.md, decisions.md, identité, contenus). Claude répond sous chaque note dans `carnet.md` (pertinence, prise en compte, où l'appliquer, prompt à exécuter) et écrit un prompt d'exécution global dans `<projet>/prompt-execution.md`. Deux modes (⚙︎ Réglages) : **via ta conversation Claude, gratuit, par défaut** (« ① Copier la demande pour Claude » ouvre claude.ai, puis « ② Coller la réponse de Claude ») ou **automatique via Vercel AI Gateway, payant**.
- Thème clair par défaut, sombre en option.

## Versions des IA
Aux étapes Produits et Tunnel, chaque IA écrit sa propre version dans le dépôt (`produits/<nom>-<ia>.html`, `marketing/tunnels/<étape>-<ia>.html`). L'onglet **Versions** regroupe, pour chaque produit et chaque page du tunnel, l'original et la version de chaque IA. On les compare côte à côte, on **retient** la meilleure (statut « Validé ») : les autres passent en archive, rien n'est supprimé, et on peut changer d'avis. La version retenue devient le contenu de référence (onglet Contenus, prompts suivants) et se modifie dans l'éditeur du hub.

## Partager un contenu par lien
Bouton **🔗 Partager** (onglet Versions et fiche d'un contenu, pages HTML et textes). Le hub copie le contenu dans `_partage/<identifiant secret>.html` du dépôt hub-projets ; le projet Vercel `partages-oa` ne sert que ce dossier (https://partages-oa.vercel.app). Lecture seule, sans compte, non indexé. C'est une copie : « Mettre à jour » la rafraîchit, « Couper le lien » la supprime. Le suivi est dans `hub.json` (champ `partage` de la fiche).

## Où sont les infos
`<projet>/hub.json` : la clé `projet` (étape en cours, objectif, échéance, tâches) et une entrée par fichier (clé = chemin depuis le dossier projet). Les IA fournissent les infos de base d'une page HTML avec des balises `<meta name="hub:…">` : voir `00-hub/FICHES-HUB.md` dans hub-projets (installable depuis ⚙︎ Réglages). Les anciens `produits.json` et `tunnel.json` sont repris comme valeurs par défaut.

## Service d'analyse (Vercel)
`api/analyse.mjs` (utilisé seulement en mode automatique) : fonction Vercel qui appelle Claude via Vercel AI Gateway (authentification OIDC automatique ; crédits AI Gateway nécessaires). Variables facultatives : `ANTHROPIC_API_KEY` (appel direct à l'API Anthropic), `AI_GATEWAY_API_KEY`, `HUB_MODEL` (défaut `anthropic/claude-sonnet-5.5`), `HUB_GH_OWNER`. Un appel n'est accepté que si le token GitHub envoyé a les droits d'écriture sur le dépôt.

## Token
Token GitHub fine-grained limité à `hub-projets`, permission Contents : Read and write. Il reste dans le navigateur (clé `cf_gh_cfg`, la même que l'ancien tableau de bord).

## Ancien outil
`copyfunnel-dashboard.html` (Brevo, WordPress, génération de tunnel) reste accessible, mais n'est plus la page d'accueil. Les démos déjà publiées (`aura/`, `zone-4e/`…) ne changent pas.
