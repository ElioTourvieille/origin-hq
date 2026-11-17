# Prendre en main Origin HQ

Ce guide t'emmène d'une machine vierge à une équipe d'agents IA qui travaille sur ton dépôt. Compte environ 15 minutes, surtout pour installer les outils. Tu ne le fais qu'une fois.

**Il te faut :**

- Un Mac (Apple silicon, macOS 14+), un Linux (Ubuntu 24.04+) ou un PC Windows 11.
- Un compte [Docker](https://app.docker.com/signup) (gratuit) pour Docker Sandboxes.
- Un compte [GitHub](https://github.com/signup) avec accès au dépôt ElioTourvieille/origin-hq, et un dépôt pour ton projet.
- Un compte Claude (Pro, Max ou API) ou ChatGPT pour les agents eux-mêmes.

HQ vérifie tout ce qui suit au démarrage et affiche une **liste de vérification** avec la commande exacte pour chaque élément manquant : tu peux donc aussi passer directement à l'[étape 6](#6-lancer-hq) et suivre la liste.

## 1. Installer Node.js, git et le GitHub CLI

| | macOS | Linux (Ubuntu) | Windows 11 (PowerShell) |
|---|---|---|---|
| Node.js 20+ | `brew install node` | [nodesource](https://github.com/nodesource/distributions) ou `nvm install 22` | `winget install OpenJS.NodeJS.LTS` |
| git | `xcode-select --install` | `sudo apt install git` | `winget install Git.Git` |
| GitHub CLI | `brew install gh` | `sudo apt install gh` | `winget install GitHub.cli` |
| tmux | `brew install tmux` | `sudo apt install tmux` | inutile |

Pas de Homebrew sur ton Mac ? Installe-le d'abord depuis [brew.sh](https://brew.sh).

Sous Windows, ferme et rouvre le terminal après l'installation pour que les nouvelles commandes soient trouvées.

Connecte-toi ensuite à GitHub :

```bash
gh auth login
```

## 2. Installer Docker Sandboxes

Chaque agent tourne dans sa propre Docker Sandbox : une petite VM avec sa propre copie de ton dépôt. Les agents ne peuvent pas toucher au reste de ta machine.

| macOS | Linux (Ubuntu 24.04+, KVM requis) | Windows 11 |
|---|---|---|
| `brew trust docker/tap && brew install docker/tap/sbx` | `curl -fsSL https://get.docker.com \| sudo SBX=1 sh` | `winget install Docker.sbx` |

**Windows uniquement :** active **Windows Hypervisor Platform** (Démarrer → « Activer ou désactiver des fonctionnalités Windows »), puis redémarre.

Vérifie que ça a marché :

```bash
sbx version
```

## 3. Te connecter et choisir une politique réseau

```bash
sbx login
```

Cela ouvre ton navigateur pour te connecter avec ton compte Docker.

Choisis ensuite ce que les sandboxes ont le droit de joindre sur internet. **C'est obligatoire une fois sur chaque nouvelle installation** ; les sandboxes ne démarrent pas tant que ce n'est pas fait :

```bash
sbx policy init balanced
```

| Politique | Les sandboxes peuvent joindre |
|---|---|
| **balanced** (recommandée) | Le trafic de développement courant : services d'IA, registres de paquets, GitHub. Tout le reste est bloqué sauf si tu l'autorises. |
| allow-all | N'importe quoi sur internet. |
| deny-all | Rien, sauf ce que tu autorises domaine par domaine. |

Tu pourras autoriser des domaines supplémentaires pour un agent plus tard dans **Réglages → Sandbox**. Pour repartir de zéro avec une autre politique, lance `sbx policy reset`. HQ ne modifie jamais cette politique ; il ajoute seulement une règle pour que les sandboxes puissent joindre HQ lui-même.

## 4. Donner aux sandboxes l'accès à GitHub

Les agents poussent des branches et ouvrent des pull requests depuis leur sandbox. Stocke ton token GitHub dans le magasin de secrets de Docker ; le proxy de la sandbox l'ajoute aux requêtes vers GitHub, si bien que le token lui-même n'entre jamais dans la VM :

```bash
sbx secret set github --command "gh auth token"
```

Tu utilises des agents **Codex** ? Connecte-toi aussi une fois avec ChatGPT :

```bash
sbx secret set openai --oauth
```

Les agents Claude Code te demandent de te connecter au premier démarrage. Fais-le dans le terminal de l'agent, dans HQ.

## 5. Préparer un dépôt GitHub

HQ travaille sur un dépôt git qui a un remote GitHub nommé `origin`. Chaque agent le clone, travaille sur sa propre branche et y ouvre des pull requests. HQ suit ces PRs et leurs revues.

**Un projet existant** déjà sur GitHub : rien à faire. Ouvre simplement un terminal dans son dossier.

**Un nouveau projet :**

```bash
mkdir my-app && cd my-app
git init -b main
echo "# My app" > README.md
git add . && git commit -m "Initial commit"
gh repo create my-app --private --source . --push
```

Astuce : ajoute un court `plan.md` (stack, fonctionnalités, phases) et pousse-le avant de démarrer. L'agent lead le lit pour planifier le travail. Ne l'appelle pas `docs/plan.md` : HQ peut écrire ce fichier lui-même (Réglages → Projet → Exporter le plan).

## 6. Lancer HQ

Origin HQ est distribué en interne via GitHub Packages. Une seule fois, configure le registre et connecte-toi (nom d'utilisateur : ton identifiant GitHub ; mot de passe : un token personnel avec le scope `read:packages`) :

```bash
npm config set @eliotourvieille:registry https://npm.pkg.github.com
npm login --scope=@eliotourvieille --registry=https://npm.pkg.github.com
```

Depuis le dossier de ton projet :

```bash
npx @eliotourvieille/origin-hq@latest
```

`@latest` évite que npx réutilise une ancienne version gardée en cache. HQ ouvre ton navigateur. Sinon, ouvre le lien `http://127.0.0.1:7420/?token=…` affiché dans le terminal.

- **Bienvenue :** nomme le projet, choisis un lead et des workers (Claude Code ou Codex pour chacun) et un outil de revue. Tu peux aussi choisir ta stack (frameworks, authentification, paiement, base de données, analytics, sécurité) : les agents reçoivent alors les skills d'agent de ces outils et savent ce que le projet utilise. Cela est enregistré dans `.originhq/config.json` dans ton dépôt.
- **Skills Origin :** le préréglage Origin Studio vient du dépôt privé `ElioTourvieille/origin-hq-skills`. Git doit pouvoir accéder à GitHub sur ta machine (`gh auth setup-git`, avec un accès au compte propriétaire). Si l'installation échoue, les autres skills s'installent quand même, et l'onglet **Skills** des réglages permet de retirer le préréglage.
- **Liste de vérification :** tout ce qui manque encore s'affiche ici avec un bouton **Copier** et, pour les commandes sans risque, **Lancer dans le terminal**. Clique sur **Revérifier** après avoir corrigé quelque chose.

Laisse le terminal ouvert pendant que tu travailles. Sur macOS et Linux, les agents continuent de tourner même si tu fermes HQ ; sous Windows, ils s'arrêtent avec lui (voir [Windows](how-it-works.md#windows)).

## 7. Démarrer l'équipe

1. Clique sur **Démarrer l'équipe** dans la barre du haut. Le premier démarrage prend une minute ou deux, le temps de créer chaque sandbox.
2. Clique sur le lead (ou appuie sur **1**) et ouvre l'onglet **Messages**. Dis-lui ce qu'il faut construire, par exemple :
   > Lis plan.md. Crée un tableau pour la phase 1, planifie ses tâches avec les fichiers que chacune touche, et assigne-les.
3. Observe le bureau : les tâches apparaissent sur le mur du plan, les agents travaillent à leur bureau et les PRs avancent dans la porte de revue.
4. Relis et fusionne les PRs toi-même sur GitHub. HQ ne fusionne jamais. Quand tu fusionnes, la tâche est marquée comme terminée.

Un agent avec un badge rouge **Attend une réponse** t'attend. Clique dessus et réponds dans son terminal.

Pour donner des serveurs MCP aux agents (Supabase, Stripe, le tien…), va dans **Réglages → MCP** : ajoute le serveur, connecte-toi s'il le demande, et coche les agents qui doivent l'avoir.

Quand un agent a besoin d'un site que sa sandbox bloque (la doc d'un outil, une API), il demande au lieu de deviner : son panneau affiche le domaine et la raison, avec **Autoriser pour cet agent / Autoriser pour tout le monde / Refuser**. Pour autoriser d'avance les docs de ta stack, va dans **Réglages → Stack → Accès réseau**.

## Un problème ?

| Problème | Solution |
|---|---|
| Le démarrage échoue avec « network policy has not been initialized » | Étape 3 : `sbx policy init balanced`. |
| Le démarrage échoue avec une erreur de connexion Docker | Ta connexion a expiré : `sbx login`, puis **Revérifier**. |
| Les agents ne peuvent pas pousser ni ouvrir de PR | Étape 4 (`sbx secret set github …`), et vérifie que le dépôt a un `origin` GitHub (étape 5). |
| Un agent Codex attend sur « Do you trust this folder? » | Réponds-y une fois dans le terminal de l'agent. HQ ne répond jamais aux demandes de confiance à ta place. |
| `npx` échoue avec une erreur 401 ou 404 | Refais la configuration du registre et le `npm login` de l'étape 6, avec un token qui a `read:packages`. |
| « Port 7420 is in use » | Un autre HQ tourne déjà. Arrête-le ou utilise `--port 7421`. |
| Windows : `listen EACCES` | Windows a réservé ce port. Utilise `--port 8420`. |

Plus de pistes dans le [README](../README.md#dépannage). Pour comprendre ce que fait HQ derrière le bureau, lis [Comment ça marche](how-it-works.md).
