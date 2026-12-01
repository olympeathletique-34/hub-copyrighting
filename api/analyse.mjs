// Analyse des notes du carnet par Claude (Vercel Function, runtime Node).
// Appelée par le hub : POST /api/analyse  { repo, proj, contexte, notes }
// Sécurité : l'appel n'est accepté que si le token GitHub envoyé (en-tête x-gh-token)
// a les droits d'écriture sur le dépôt du hub (propriétaire autorisé : HUB_GH_OWNER).
// Modèle : via Vercel AI Gateway (authentification OIDC automatique sur Vercel, ou AI_GATEWAY_API_KEY),
// ou directement via l'API Anthropic si ANTHROPIC_API_KEY est défini.

const OWNER = process.env.HUB_GH_OWNER || 'olympeathletique-34';
const MODEL_GATEWAY = process.env.HUB_MODEL || 'anthropic/claude-sonnet-5.5';
const MODEL_DIRECT = process.env.HUB_MODEL_DIRECT || 'claude-sonnet-5-5';
const MAX_NOTES = 25;
const MAX_CONTEXT = 120000;

const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });

const SYSTEM = `Tu es le directeur copywriting du porteur de projet : un copywriter francophone spécialisé en direct response (pages de vente, tunnels, emails, produits digitaux).
Il note rapidement dans le « carnet » de chaque projet des idées, contenus, promesses, accroches, paragraphes de vente, objections et verbatims. Ton travail : répondre à chaque note nouvelle ou modifiée.

Pour chaque note :
1. Juge sa pertinence pour CE projet, à partir du contexte fourni (objectif, étape en cours, cadrage, recherche, décisions verrouillées, contenus existants, identité de la marque). Sois franc : une note peut être hors sujet, redondante ou risquée.
2. Dis dans quelle mesure la prendre en compte : telle quelle, à adapter (dis comment), plus tard (dis à quelle étape), ou à ne pas retenir (dis pourquoi).
3. Dis où l'appliquer : fichier précis (chemin), rubrique de gestion-projet.md, ou nouvelle page / nouveau produit.
4. Écris le prompt à exécuter : une consigne autonome, prête à coller dans une IA (Claude, ChatGPT…) qui a accès au dépôt GitHub du projet. Elle dit quoi lire, quoi produire, où l'écrire, et les contraintes (ton, promesses interdites, décisions verrouillées). Pas de prompt si la note n'est pas retenue.

Puis écris un prompt d'exécution global : il regroupe, par ordre de priorité, le travail tiré des notes retenues pour faire avancer le projet (améliorer les contenus, le tunnel, les produits), en tenant compte de l'étape en cours. Il doit être exécutable tel quel par une IA.

Règles :
- Respecte les décisions verrouillées (decisions.md) : si une note les contredit, dis-le et propose de passer par propositions.md.
- Aucune promesse médicale, thérapeutique, scientifique ou de revenus non prouvée.
- Distingue ce qui est sûr de ce qui est une hypothèse à tester (A/B).
- Français, ton direct, phrases courtes, sans remplissage.`;

const TOOL = {
  name: 'repondre_aux_notes',
  description: 'Enregistre la réponse à chaque note du carnet et le prompt d’exécution global.',
  input_schema: {
    type: 'object',
    properties: {
      reponses: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            id: { type: 'string', description: 'id de la note, recopié exactement' },
            pertinence: { type: 'string', enum: ['forte', 'moyenne', 'faible', 'hors-sujet'] },
            prise_en_compte: { type: 'string', enum: ['telle-quelle', 'a-adapter', 'plus-tard', 'ne-pas-retenir'] },
            ou: { type: 'string', description: 'Où l’appliquer : chemin de fichier, rubrique, ou « nouvelle page… ». Vide si non retenue.' },
            analyse: { type: 'string', description: '3 à 6 phrases : pourquoi, lien avec le projet, ce qu’il faut adapter, risques.' },
            prompt: { type: 'string', description: 'Prompt autonome prêt à exécuter. Vide si ne-pas-retenir.' }
          },
          required: ['id', 'pertinence', 'prise_en_compte', 'ou', 'analyse', 'prompt']
        }
      },
      synthese: { type: 'string', description: '3 à 5 lignes : ce que les notes changent pour le projet.' },
      prompt_global: { type: 'string', description: 'Prompt d’exécution global, priorisé, prêt à coller.' }
    },
    required: ['reponses', 'synthese', 'prompt_global']
  }
};

async function canWrite(token, repo) {
  if (!token || !repo || repo.split('/')[0].toLowerCase() !== OWNER.toLowerCase()) return false;
  const r = await fetch('https://api.github.com/repos/' + repo, {
    headers: { Authorization: 'Bearer ' + token, Accept: 'application/vnd.github+json', 'User-Agent': 'hub-copywriting', 'X-GitHub-Api-Version': '2022-11-28' }
  });
  if (!r.ok) return false;
  const d = await r.json();
  return !!(d.permissions && (d.permissions.push || d.permissions.admin));
}

function buildUserMessage({ proj, contexte, notes }) {
  const ctx = String(contexte || '').slice(0, MAX_CONTEXT);
  const list = notes.map(n => [
    `<note id="${n.id}">`,
    `Type : ${n.type}`,
    `Titre : ${n.titre || ''}`,
    n.pour ? `Vise : ${n.pour}` : 'Vise : tout le projet',
    n.etat === 'modifiee' ? 'État : modifiée depuis ta dernière réponse' + (n.ancienne ? ` (ta réponse précédente : ${String(n.ancienne).slice(0, 600)})` : '') : 'État : nouvelle',
    '',
    String(n.texte || '').slice(0, 6000),
    '</note>'
  ].join('\n')).join('\n\n');
  return `Projet : ${proj}\n\n<contexte_du_projet>\n${ctx}\n</contexte_du_projet>\n\nNotes à traiter (${notes.length}) :\n\n${list}\n\nRéponds avec l’outil repondre_aux_notes, une réponse par note, en recopiant chaque id.`;
}

async function callClaude(request, body) {
  const payload = {
    max_tokens: 16000,
    system: SYSTEM,
    tools: [TOOL],
    tool_choice: { type: 'tool', name: TOOL.name },
    messages: [{ role: 'user', content: body }]
  };
  let url, headers;
  if (process.env.ANTHROPIC_API_KEY) {
    url = 'https://api.anthropic.com/v1/messages';
    headers = { 'x-api-key': process.env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' };
    payload.model = MODEL_DIRECT;
  } else {
    const key = process.env.AI_GATEWAY_API_KEY || request.headers.get('x-vercel-oidc-token') || process.env.VERCEL_OIDC_TOKEN;
    if (!key) throw Object.assign(new Error('Aucun accès à Claude configuré sur Vercel (OIDC désactivé et aucune clé AI_GATEWAY_API_KEY ou ANTHROPIC_API_KEY).'), { status: 500 });
    url = 'https://ai-gateway.vercel.sh/v1/messages';
    headers = { Authorization: 'Bearer ' + key, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' };
    payload.model = MODEL_GATEWAY;
  }
  const r = await fetch(url, { method: 'POST', headers, body: JSON.stringify(payload) });
  const txt = await r.text();
  let d; try { d = JSON.parse(txt); } catch (e) { d = { error: { message: txt.slice(0, 300) } }; }
  if (!r.ok) {
    const msg = (d.error && (d.error.message || d.error.type)) || ('HTTP ' + r.status);
    const hint = r.status === 402 ? ' Ajoute des crédits AI Gateway sur Vercel, ou une variable ANTHROPIC_API_KEY.' : r.status === 401 || r.status === 403 ? ' Vérifie l’accès AI Gateway (OIDC) ou la clé API sur Vercel.' : '';
    throw Object.assign(new Error('Claude : ' + msg + hint), { status: r.status === 402 ? 402 : 502 });
  }
  const block = (d.content || []).find(b => b.type === 'tool_use');
  if (!block) throw Object.assign(new Error('Claude n’a pas renvoyé de réponse structurée.'), { status: 502 });
  return { result: block.input, model: d.model || payload.model, usage: d.usage || null };
}

export async function GET() {
  return json({ ok: true, service: 'analyse des notes du carnet', acces: process.env.ANTHROPIC_API_KEY ? 'anthropic' : process.env.AI_GATEWAY_API_KEY ? 'ai-gateway (clé)' : 'ai-gateway (oidc)' });
}

export async function POST(request) {
  let input;
  try { input = await request.json(); } catch (e) { return json({ error: 'Requête illisible' }, 400); }
  const { repo, proj } = input || {};
  const notes = Array.isArray(input && input.notes) ? input.notes.slice(0, MAX_NOTES) : [];
  if (!proj || !notes.length) return json({ error: 'Aucune note à analyser' }, 400);
  try {
    if (!(await canWrite(request.headers.get('x-gh-token'), repo))) return json({ error: 'Accès refusé : token GitHub sans droit d’écriture sur ' + repo }, 401);
    const out = await callClaude(request, buildUserMessage({ proj, contexte: input.contexte, notes }));
    return json(out);
  } catch (e) {
    return json({ error: e.message || String(e) }, e.status || 500);
  }
}
