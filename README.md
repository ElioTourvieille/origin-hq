<img src="public/logo-icon.png" alt="Origin HQ" width="72" />

# Origin HQ

**Fais travailler une équipe d'agents de code IA sur ton dépôt, et regarde-les à l'œuvre dans un bureau en pixel art.**

[![licence](https://img.shields.io/badge/licence-MIT-blue)](LICENSE)

![Le bureau d'Origin HQ : un lead et deux développeurs à leur poste, le tableau des tâches au mur, les pull requests sur le tableau et la porte de revue sur le tapis roulant](docs/images/office.png)

Un agent **lead** planifie le travail et distribue les tâches. Chaque **worker** a son propre bureau, sa propre copie de ton dépôt et sa propre Docker Sandbox, puis ouvre une pull request. Tu vois tout se dérouler : le plan au mur, les agents à leur bureau, les PRs qui avancent dans la revue.

Les agents font tourner **Claude Code** ou **Codex**. Tout s'exécute sur ta machine.

## Pourquoi l'utiliser

- **Une vraie équipe, pas un seul chat.** Le lead découpe le travail en petites tâches (une tâche, une branche, une PR) et les assigne. Les agents s'écrivent entre eux via HQ.
- **Sûr par défaut.** Chaque agent travaille dans sa propre Docker Sandbox, une petite VM qui ne peut pas toucher au reste de ton ordinateur. Les sites web sont bloqués tant que tu ne les autorises pas.
- **Tu gardes la main.** Tout ce dont un agent a besoin de ta part (une décision, une clé d'API, un site bloqué) apparaît dans **À traiter**. HQ ne fusionne jamais à ta place.
- **Ton workflow.** Des pull requests sur GitHub, relues par CodeRabbit, Greptile, Copilot ou toi.
- **Connaît ta stack.** Choisis tes outils (Next.js, Clerk, Stripe, Supabase…) et les agents reçoivent leurs skills d'agent officiels et l'accès à leurs docs.

## Installation en un coup d'œil

| Étape | Commande | Quand |
| --- | --- | --- |
| 1. Token GitHub | Crée un [token classic](https://github.com/settings/tokens) avec le scope `read:packages` | Une fois |
| 2. Registre | `npm config set @eliotourvieille:registry https://npm.pkg.github.com` | Une fois par machine |
| 3. Connexion | `npm login --scope=@eliotourvieille --registry=https://npm.pkg.github.com` (identifiant GitHub + token en mot de passe) | Une fois par machine |
| 4. Accès git aux skills | `gh auth setup-git` | Une fois par machine |
| 5. Lancer | `cd mon-projet && npx @eliotourvieille/origin-hq@latest` | À chaque session |

Ensuite, tout se passe dans le navigateur (port 7420 par défaut). Pour arrêter HQ, `Ctrl+C` dans le terminal : les agents continuent de tourner dans tmux.

## Démarrage rapide

Depuis un dépôt git qui a un remote GitHub. Origin HQ est distribué en interne via GitHub Packages : avant le premier lancement, configure le registre et connecte-toi une fois.

```bash
npm config set @eliotourvieille:registry https://npm.pkg.github.com
npm login --scope=@eliotourvieille --registry=https://npm.pkg.github.com
```

Pour `npm login`, utilise ton identifiant GitHub comme nom d'utilisateur et, comme mot de passe, un [token personnel](https://github.com/settings/tokens) (classic) avec le scope `read:packages`. Tu dois aussi avoir accès au dépôt GitHub ElioTourvieille/origin-hq.

Puis lance HQ :

```bash
npx @eliotourvieille/origin-hq@latest
```

HQ s'ouvre dans ton navigateur et te guide pour la suite :

1. **Bienvenue :** nomme le projet et choisis un lead et des workers (Claude Code ou Codex pour chacun).
2. **Liste de vérification :** tout ce qui manque sur ta machine est listé avec la commande pour le corriger.
3. **Démarrer l'équipe** dans la barre du haut, puis écris au lead, par exemple : *« Planifie deux petites tâches pour Dwight et assigne-lui la première. »*

**Skills Origin :** le préréglage Origin Studio vient du dépôt privé `ElioTourvieille/origin-hq-skills`. Il faut que git puisse accéder à GitHub sur la machine qui lance HQ (`gh auth setup-git`, avec un accès au compte propriétaire). Si l'installation échoue, les autres skills s'installent quand même, et l'onglet **Skills** des réglages permet de retirer le préréglage.

**Première fois ?** Le [guide de prise en main](docs/getting-started.md) t'emmène d'une machine vierge à une équipe opérationnelle en 15 minutes environ, sur macOS, Linux et Windows.

**Juste pour essayer ?** Utilise un dépôt jetable :

```bash
mkdir hq-test && cd hq-test
git init -b main && echo "# HQ test" > README.md && git add . && git commit -m init
npx @eliotourvieille/origin-hq@latest
```

### Options

```
origin-hq --repo <path>   le dépôt à gérer (par défaut : le dossier courant)
          --port <n>      port de HQ (par défaut : 7420)
          --no-open       n'ouvre pas le navigateur
          --version, --help
```

Tu l'utilises souvent ? `npm install -g @eliotourvieille/origin-hq` (il faut la même configuration du registre et le même `npm login`), puis lance `origin-hq` dans n'importe quel dépôt.

## Prérequis

| Quoi | Pourquoi |
| --- | --- |
| Node.js 20+ | Fait tourner HQ |
| git et un dépôt GitHub | Chaque agent le clone, pousse une branche et ouvre une PR |
| GitHub CLI (`gh`) | Lit les PRs et les revues |
| Docker Sandboxes (`sbx`) | Chaque agent tourne dans sa propre VM |
| tmux (macOS, Linux) | Les agents continuent de tourner si tu fermes HQ |
| Un compte Claude ou ChatGPT | Pour les agents eux-mêmes |

Les sandboxes demandent **macOS 14+ sur Apple silicon, Windows 11 ou Ubuntu 24.04+**. Sur les autres machines, passe les agents en **Local** dans Réglages → Équipe : ils lancent Claude Code ou Codex directement sur ta machine, avec les demandes d'autorisation activées.

Pas besoin de tout installer à la main avant. HQ vérifie chaque élément et affiche la commande exacte. Le [guide de prise en main](docs/getting-started.md) détaille chaque étape.

## Comment ça marche

![Le panneau d'un agent : son terminal en direct, sa sandbox, les sites qu'il a essayé de joindre, et les onglets de sa tâche et de ses messages](docs/images/agent-drawer.png)

1. **Tu dis au lead ce qu'il faut construire.** Il crée un tableau de petites tâches, chacune avec les fichiers qu'elle a le droit de modifier, et les assigne.
2. **Les workers construisent dans leurs sandboxes.** Chacun récupère `main`, crée une branche, écrit le code et ouvre une PR intitulée `[TASK-ID] …`.
3. **HQ suit les PRs sur GitHub.** Les commentaires de revue repartent vers l'auteur ; une PR qui passe est signalée au lead ; une PR fusionnée marque la tâche comme terminée.
4. **Les agents demandent quand ils sont bloqués.** Une question, un site bloqué ou une clé manquante apparaît dans **À traiter** et sur la carte de l'agent.
5. **Tu relis et tu fusionnes.**

Clique sur un agent pour ouvrir son panneau : son terminal en direct, un shell dans sa sandbox, sa tâche, ses messages et les sites qu'il a essayé de joindre. Fais glisser le bord du panneau pour l'élargir, ou agrandis-le. **Terminal** dans la barre du haut ouvre ton propre shell dans le dépôt ou dans le dossier d'un agent.

Plus de détails sur les workspaces, les sandboxes, les serveurs MCP, les variables d'app et ce que HQ enregistre : **[Comment ça marche](docs/how-it-works.md)**.

## Dépannage

| Problème | Solution |
| --- | --- |
| Une vérification d'installation affiche « ! » alors que l'outil fonctionne | Tu as peut-être une ancienne version de HQ. Lance `npx @eliotourvieille/origin-hq@latest` (npx peut garder une ancienne version en cache). |
| Le démarrage échoue : « network policy has not been initialized » | Une nouvelle installation de Docker Sandboxes demande une politique de base, une seule fois : `sbx policy init balanced`. |
| Les agents ne démarrent pas, avec une erreur de connexion | Ta connexion Docker a expiré. Lance `sbx login`, puis **Revérifier** dans la liste de vérification. |
| Les agents ne peuvent pas pousser ni ouvrir de PR | Lance `sbx secret set github --command "gh auth token"` et vérifie que le dépôt a un `origin` GitHub. |
| Un agent Codex attend sur « Do you trust this folder? » | Réponds-y une fois dans le terminal de l'agent. HQ ne répond jamais aux demandes de confiance à ta place. |
| La connexion d'un CLI dans une sandbox ouvre le navigateur, puis échoue sur `localhost:<port>` | Clique sur **Rediriger le port** dans le panneau de l'agent, puis recharge la page. |
| L'état d'un agent ne change jamais | La sandbox ne peut pas joindre HQ. `sbx policy ls` doit montrer `localhost:<port>` et `host.docker.internal:<port>` autorisés ; HQ les ajoute au démarrage. |
| « Port 7420 is in use » | Un autre HQ tourne déjà. Arrête-le, ou utilise `--port 7421`. |
| `npm error 401` ou `404` sur `@eliotourvieille/origin-hq` | Tu n'es pas connecté à GitHub Packages, ou ton token n'a pas `read:packages`. Refais `npm login --scope=@eliotourvieille --registry=https://npm.pkg.github.com`. |
| Windows : `listen EACCES` au démarrage | Windows a réservé ce port. Utilise `--port 8420`. |
| `posix_spawnp failed` à l'ouverture d'un terminal | Lance `npx clear-npx-cache`, puis `npx @eliotourvieille/origin-hq@latest`. |

**Supprimer un projet :** supprime chaque agent dans Réglages → Équipe (cela retire sa sandbox et, si tu le choisis, son dossier), puis supprime `~/.originhq/<project>`.

## Docs

- [Prise en main](docs/getting-started.md) : installer tout le nécessaire et lancer ta première équipe.
- [Comment ça marche](docs/how-it-works.md) : workspaces, sandboxes, GitHub, MCP, réglages et fichiers.
- [Contribuer](CONTRIBUTING.md) : lancer HQ depuis les sources et publier une version.
- [Sécurité](SECURITY.md) : signaler une vulnérabilité en privé.

## Licence

Code : [MIT](LICENSE). Basé sur [JSM HQ](https://github.com/jsmastery-pro/jsm-hq) (MIT, © JavaScript Mastery).

## Mettre à jour et publier une version

- **Utilisateurs :** `npx @eliotourvieille/origin-hq@latest` récupère toujours la dernière version publiée.
- **Mainteneurs :** monte `version` dans `package.json`, committe, puis `git tag vX.Y.Z && git push origin vX.Y.Z`. Le workflow `Release` vérifie que le tag correspond à la version, lance les tests et publie le paquet sur GitHub Packages. Voir [CONTRIBUTING.md](CONTRIBUTING.md).
