# Hub copywriting

Outil de gestion des contenus de copywriting : https://hub-copyrighting.vercel.app

## Principe
- **Accueil** : tous les projets en vignettes, avec l'étape en cours, la barre d'avancement, le nombre de pages de tunnel, de produits, de fichiers à affecter, de contenus validés, de notes ✏️ et 🧪, la prochaine action et l'échéance.
- **Pilotage** (par projet) : 7 étapes (cadrage, recherche, produits, tunnel, relecture & tests, lancement, optimisation). Chaque étape a sa liste de tâches (modifiable) et des vérifications automatiques calculées à partir des fichiers. « À faire maintenant » rassemble les tâches de l'étape, les notes ✏️, les fichiers à affecter et les fiches incomplètes. On passe à l'étape suivante d'un clic.
- **Contenu du cadrage et de la recherche** : dans Pilotage, les rubriques de l'étape (cible, promesse, offre et prix, différence, limites et ton ; verbatims, concurrents, objections, angles, sources) se remplissent et s'enregistrent dans `<projet>/gestion-projet.md` (hub-projets). Les vérifications automatiques en tiennent compte (ex. au moins 20 verbatims). Bouton « Brief IA » pour faire compléter la section par une IA.
- **Avis des IA** (cadrage et recherche) : consultation en mode indépendant. « 📋 Prompt » copie la consigne d'une IA (Claude, ChatGPT, Gemini, Mistral, ou une autre) et ouvre sa conversation ; elle écrit son avis dans `<projet>/avis/<etape>/<ia>.md` ou on colle sa réponse (« ⤵ »). Chaque avis s'affiche dans un bloc pliable. « 🧩 Prompt de synthèse » (mode analyse) compare les avis et prépare la version finale de l'étape.
- **Source de vérité : le dépôt GitHub `olympeathletique-34/hub-projets`.** Chaque dossier racine est un projet (aura, zone-4e…). Rien n'est stocké ailleurs : le hub lit et écrit directement dans le dépôt.
- **Trois colonnes par projet** :
  - **Tunnel** : fichiers de `<projet>/marketing/tunnels/`, dans l'ordre du tunnel, avec leur étape (capture, vente, upsell…).
  - **Produits** : fichiers de `<projet>/produits/`, regroupés par type (ebook, quiz, outil…), avec leur rôle dans l'offre.
  - **À affecter** : les fichiers versés dans `<projet>/a-classer/` et ceux trouvés ailleurs dans le projet. En les affectant, le fichier rejoint son dossier.
- **Verser des fichiers** : glisser-déposer n'importe où (→ À affecter) ou directement sur la colonne Tunnel ou Produits.
- **Fiche** de chaque fichier : catégorie, étape ou type, rôle, statut (brouillon / à revoir / validé), résumé, pour qui, promesse.
- **Notes** sur un fichier ou sur un passage sélectionné : ✅ c'est bien · ✏️ à changer · 🧪 à tester en A/B · 💡 idée. Vue « Toutes les notes » par projet.
- **Modifier** : éditeur visuel, enregistrement direct sur GitHub (scripts coupés pendant l'édition, pour ne pas enregistrer le contenu qu'ils génèrent).
- **Brief IA** : copie la fiche et les notes à traiter, prêtes à coller dans une autre IA.
- **Parcourir** le tunnel page par page.
- **Carnet** (par projet) : capture rapide de notes à faire traiter plus tard par une IA (idée, contenu, promesse, accroche, paragraphe de vente, objection, verbatim), avec statut (à traiter, en cours, traitée, écartée), fichier visé, filtres et recherche. Enregistré dans `<projet>/carnet.md` (hub-projets). Bouton « Brief IA » pour faire traiter les notes ouvertes.
- **Réponses de Claude aux notes** : le hub repère les notes nouvelles ou modifiées (empreinte du contenu) et les envoie à Claude, avec le contexte du projet (objectif, étape, gestion-projet.md, decisions.md, identité, contenus). Claude répond sous chaque note dans `carnet.md` (pertinence, prise en compte, où l'appliquer, prompt à exécuter) et écrit un prompt d'exécution global dans `<projet>/prompt-execution.md`. Deux modes (⚙︎ Réglages) : **via ta conversation Claude, gratuit, par défaut** (« ① Copier la demande pour Claude » ouvre claude.ai, puis « ② Coller la réponse de Claude ») ou **automatique via Vercel AI Gateway, payant**.
- Thème clair par défaut, sombre en option.

## Où sont les infos
`<projet>/hub.json` : la clé `projet` (étape en cours, objectif, échéance, tâches) et une entrée par fichier (clé = chemin depuis le dossier projet). Les IA fournissent les infos de base d'une page HTML avec des balises `<meta name="hub:…">` : voir `00-hub/FICHES-HUB.md` dans hub-projets (installable depuis ⚙︎ Réglages). Les anciens `produits.json` et `tunnel.json` sont repris comme valeurs par défaut.

## Service d'analyse (Vercel)
`api/analyse.mjs` (utilisé seulement en mode automatique) : fonction Vercel qui appelle Claude via Vercel AI Gateway (authentification OIDC automatique ; crédits AI Gateway nécessaires). Variables facultatives : `ANTHROPIC_API_KEY` (appel direct à l'API Anthropic), `AI_GATEWAY_API_KEY`, `HUB_MODEL` (défaut `anthropic/claude-sonnet-5.5`), `HUB_GH_OWNER`. Un appel n'est accepté que si le token GitHub envoyé a les droits d'écriture sur le dépôt.

## Token
Token GitHub fine-grained limité à `hub-projets`, permission Contents : Read and write. Il reste dans le navigateur (clé `cf_gh_cfg`, la même que l'ancien tableau de bord).

## Ancien outil
`copyfunnel-dashboard.html` (Brevo, WordPress, génération de tunnel) reste accessible, mais n'est plus la page d'accueil. Les démos déjà publiées (`aura/`, `zone-4e/`…) ne changent pas.
