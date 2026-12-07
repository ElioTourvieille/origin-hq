# Comment fonctionne Origin HQ

Ce que fait HQ derrière le bureau : où les agents travaillent, comment ils se parlent, ce qui arrive sur GitHub et ce que HQ enregistre. Tu débutes ? Commence par le [guide de prise en main](getting-started.md).

- [L'équipe](#léquipe)
- [Workspaces et sessions](#workspaces-et-sessions)
- [Messages entre agents](#messages-entre-agents)
- [GitHub et revues](#github-et-revues)
- [Sandboxes et accès réseau](#sandboxes-et-accès-réseau)
- [Terminaux, liens et ports](#terminaux-liens-et-ports)
- [À traiter](#à-traiter)
- [Ta stack](#ta-stack)
- [Serveurs MCP](#serveurs-mcp)
- [Variables d'app et clés](#variables-dapp-et-clés)
- [Réglages modifiables à tout moment](#réglages-modifiables-à-tout-moment)
- [Ce que HQ enregistre, et où](#ce-que-hq-enregistre-et-où)
- [Windows](#windows)
- [Raccourcis clavier](#raccourcis-clavier)

## L'équipe

- **Le lead** planifie et assigne. Il crée les tableaux (par exemple un par phase), découpe le travail en tâches et confie chaque tâche à un worker libre. Il n'écrit jamais de code d'application.
- **Les workers** construisent. Une tâche, c'est une branche et une pull request. Un worker ne modifie que les fichiers listés dans sa tâche et demande au lead s'il en faut plus.
- Chaque agent fait tourner **Claude Code** ou **Codex**, dans une **Sandbox** (par défaut) ou en mode **Local**. Ce réglage se fait par agent dans Réglages → Équipe.

Les nouvelles équipes reçoivent des noms tirés de The Office : Michael est le lead, puis Dwight, Jim, Pam, etc. Renomme-les quand tu veux.

## Workspaces et sessions

- **Sa propre copie du dépôt.** Chaque agent reçoit un clone complet dans `~/.originhq/<project>/<agent>/`. Ton propre dossier de travail n'est jamais touché. Si ton dépôt est un fork, `gh` dans ce clone vise le fork (ton `origin`) et non le dépôt d'origine : les PRs des agents s'ouvrent sur ton fork.
- **Ses instructions.** HQ écrit `.originhq-role.md` dans ce dossier : le rôle de l'agent (le texte du ROLE.md de Réglages → Équipe), l'équipe, les règles et ses outils. HQ y ajoute aussi ses hooks et sa config MCP, et garde tout cela hors de git. Si le dossier a son propre `ROLE.md`, HQ l'inclut et ne l'écrase jamais.
- **Sa session.** Sur macOS et Linux, chaque agent tourne dans une session tmux nommée `hq-<project>-<agent>` : les agents continuent donc de travailler si tu fermes HQ ou le navigateur. Tu peux en observer un depuis n'importe quel terminal avec `tmux attach -t hq-<project>-<agent>`, ou ouvrir son panneau dans HQ.

## Messages entre agents

Les agents se parlent entre eux et avec HQ via un serveur MCP nommé `hq`, que HQ fait tourner pour eux.

- Le lead s'en sert pour créer des tableaux et des tâches et pour les assigner. N'importe quel agent peut envoyer un message.
- Un message est livré tout de suite si l'agent est inactif, ou à la fin de son étape en cours s'il est occupé.
- Tu peux écrire à n'importe quel agent depuis l'onglet **Messages** de son panneau.

## GitHub et revues

HQ lit tes PRs, leurs checks et leurs commentaires de revue avec ta connexion `gh`, environ toutes les 20 secondes.

- Il associe une PR à sa tâche grâce au `[TASK-ID]` au début du titre.
- Les nouveaux commentaires de revue sont envoyés à l'auteur de la PR pour correction.
- Quand une PR passe la revue, le lead est prévenu qu'elle est prête à fusionner.
- Quand une PR est fusionnée, sa tâche est marquée comme terminée.
- Si une PR a des conflits de fusion avec `main`, l'auteur est prévenu pour les corriger.

**HQ ne fusionne jamais.** Tu fusionnes sur GitHub.

Choisis l'outil de revue dans Réglages → Workflow : CodeRabbit, Greptile, Copilot, toi, ou le tien.

## Sandboxes et accès réseau

Chaque agent en mode Sandbox tourne dans sa propre [Docker Sandbox](https://docs.docker.com/ai/sandboxes/), une petite VM avec sa propre copie du dépôt. Elle ne peut pas joindre le reste de ta machine.

- **Politique réseau.** Tu en choisis une à l'installation de Docker Sandboxes. **Balanced** est recommandée : les services d'IA, les registres de paquets et GitHub sont autorisés, tout le reste est bloqué. HQ ne la modifie jamais ; il ajoute seulement la règle qui permet aux sandboxes de joindre HQ.
- **Quand un agent a besoin d'un site** (la doc d'un outil ou une API), il le demande avec l'outil `request_access` au lieu de contourner le blocage. Sa carte devient rouge et son panneau affiche **Autoriser pour cet agent / Autoriser pour tout le monde / Refuser**.
- **Les requêtes bloquées** dont l'agent n'a pas parlé sont listées aussi : la carte de l'agent affiche « N bloquées », et son panneau les liste avec **Autoriser / Ignorer**.
- **Autoriser un site** ajoute une règle pour cette sandbox uniquement. Ta politique de base n'est jamais touchée, et HQ ne supprime que les règles qu'il a ajoutées.
- **Le CPU et la mémoire** se règlent dans Réglages → Sandbox. Une sandbox reçoit sa taille à sa création : après un changement, clique sur **Recréer la sandbox**. Arrêter puis Démarrer garde l'ancienne taille. Recréer conserve le dossier et le code de l'agent, mais efface tout ce qui était installé dans la sandbox.

## Terminaux, liens et ports

- **Redimensionne n'importe quel panneau.** Fais glisser le bord gauche d'un panneau pour l'élargir (HQ retient la largeur dans ce navigateur ; double-clique sur le bord pour la réinitialiser), ou clique sur le bouton carré pour remplir l'écran. Les terminaux se redimensionnent avec lui, ce qui permet aux outils plein écran qui ont besoin de plus de lignes de tenir.
- **Onglet Shell.** Un shell dans la sandbox de l'agent (ou dans son dossier en mode Local), à côté de l'agent.
- **Terminal** (barre du haut). Ton propre shell sur cette machine, hors sandbox : dans ton dépôt, le dossier d'un agent, ou n'importe quel dossier que tu saisis. Fais attention dans le dossier d'un agent pendant qu'il travaille : c'est la même copie du dépôt que celle qu'il modifie.
- **Copier-coller.** Sur Mac, utilise Cmd+C et Cmd+V. Sous Windows et Linux, Ctrl+C copie quand du texte est sélectionné (sinon il arrête le programme en cours, comme d'habitude), Ctrl+Maj+C copie toujours, et Ctrl+V colle.
- **Les liens** dans n'importe quel terminal s'ouvrent dans un nouvel onglet quand tu cliques dessus, y compris les longues URL qui passent à la ligne suivante. Si ton navigateur bloque le nouvel onglet, HQ copie le lien à la place.
- **Ouverture du navigateur.** Les outils d'une sandbox qui ouvrent une page web (par exemple la connexion d'un CLI) l'ouvrent dans ton navigateur, si ce site est autorisé pour la sandbox. Sinon, l'outil affiche le lien : clique dessus dans le terminal.
- **Ports.** Quand un programme de l'onglet Shell affiche une adresse `localhost:<port>`, HQ propose de **Rediriger le port** : `localhost:<port>` sur ta machine atteint alors la sandbox. Les connexions de CLI qui redirigent ton navigateur vers `localhost` en ont besoin. Tu peux aussi rediriger n'importe quel port, et arrêter la redirection, dans l'onglet **Sandbox** de l'agent. Le programme dans la sandbox doit écouter sur toutes les adresses (`0.0.0.0`), pas seulement `127.0.0.1`.

## À traiter

**À traiter**, dans la barre du haut, regroupe tout ce qui attend ta réponse :

- les demandes des agents (faites avec l'outil `ask_user`) : créer une base de données, ajouter une clé, changer un réglage de tableau de bord. Chacune donne les étapes exactes et nomme la variable, jamais la valeur du secret ;
- les agents qui attendent une réponse dans leur terminal ;
- les sites que les agents ont demandé à joindre, et ceux que leur sandbox a bloqués ;
- les pull requests prêtes à fusionner.

Marque une demande comme **Terminé** (avec une note facultative) ou choisis **Ignorer**, et HQ prévient l'agent pour qu'il continue. Les éléments à traiter restent sur ta machine et ne sont jamais commités.

## Ta stack

Facultatif. Dans Réglages → Stack (ou pendant l'accueil), choisis ce que le projet utilise : frameworks, plus des outils d'authentification, de paiement, de base de données, d'analytics et de sécurité. Tu peux aussi ajouter les tiens sous « Autre ».

Pour un dépôt existant, **Détecter depuis le dépôt** lit `package.json` (et les packages de workspace dans un monorepo) et propose ce qu'il trouve, comme Next.js dans `apps/web`, Clerk ou Stripe. Il ne remplit que ce que tu n'as pas encore choisi, et n'enregistre rien tant que tu n'appuies pas sur Ajouter.

- Les agents voient la stack dans leurs instructions.
- Les skills d'agent officiels de chaque outil sont installés dans les dossiers des agents (`.claude/skills`, `.agents/skills`), hors de git.
- Un clic autorise les sites de docs et d'API de chaque outil pour toutes les sandboxes.

Si tu la sautes, rien ne change.

## Skills et langue des agents

L'onglet **Réglages → Skills** liste les sources de skills du projet : le préréglage Origin Studio (dépôt privé `ElioTourvieille/origin-hq-skills`) et toute source GitHub `owner/repo` que tu ajoutes avec les noms de skills voulus. Tu peux retirer une source ou remettre le préréglage. Les skills sont installés au prochain démarrage de chaque agent ; si une source échoue, les autres sont installées quand même.

Dans **Réglages → Projet**, **Langue des agents** demande aux agents d'écrire en français leurs messages, leurs commits et leurs PR (le code et les noms de branches restent en anglais). Une config existante sans ce réglage ne reçoit aucune consigne de français tant que tu n'as pas activé l'option.

## Serveurs MCP

Donne des outils supplémentaires aux agents (Supabase, Stripe, Figma, les tiens…) dans **Réglages → MCP** :

1. **Ajoute un serveur :** une URL et une clé d'API facultative, ou une commande pour un serveur local. Les outils de ta stack remplissent leur URL pour toi.
2. **Connecte-toi** si le serveur le demande. Les connexions et les clés restent dans Docker Sandboxes et n'entrent jamais dans une sandbox.
3. **Coche les agents** qui doivent l'avoir. Un agent en cours d'exécution reçoit les outils tout de suite, sans redémarrage.

Décocher un serveur prend effet quand la sandbox de cet agent est recréée, car Docker Sandboxes ne peut pas détacher un serveur d'une seule sandbox.

**Astuce Supabase :** ajoute `?project_ref=<id>` à l'URL (Supabase → Project Settings → General) pour que l'agent ne puisse joindre que ce projet. Utilise un projet de développement, pas de production.

## Variables d'app et clés

- **Les variables d'app** (Réglages → Sandbox → Variables de l'app) deviennent des variables d'environnement dans la session de l'agent et dans son onglet Shell. Ce n'est pas un fichier `.env` dans le projet. Les agents connaissent les noms, jamais les valeurs. Appuie sur **Redémarrer** dans le panneau de l'agent après les avoir modifiées.
- **Les clés de service** (Réglages → Sandbox) vont dans le magasin de secrets de Docker Sandboxes. Le proxy d'une sandbox ajoute la clé aux requêtes correspondantes, si bien que la clé elle-même n'entre jamais dans la VM.

HQ ne stocke jamais les valeurs des clés et ne lit jamais tes fichiers d'env.

## Réglages modifiables à tout moment

| Réglage | Où | S'applique |
| --- | --- | --- |
| Nom du bureau (l'enseigne au mur) | Réglages → Projet | Tout de suite, pour tout le monde sur le projet |
| Thème : Auto, Classique ou Nuit (Auto suit le mode clair ou sombre de ton système ; un thème recolore le bureau et les panneaux) | Réglages → Projet | Tout de suite, dans ce navigateur uniquement |
| Police : Pixel, Net ou Mono | Réglages → Projet | Tout de suite, dans ce navigateur uniquement. Le bureau lui-même reste en pixel. |
| Son quand un agent a besoin de toi (activé par défaut ; le titre de l'onglet indique aussi combien attendent) | Réglages → Projet | Tout de suite, dans ce navigateur uniquement |
| Outil de revue | Réglages → Workflow | Tout de suite |
| Agents, rôles, CLI, mode | Réglages → Équipe | Au prochain démarrage de l'agent, ou appuie sur **Redémarrer** dans son panneau |
| CPU et mémoire | Réglages → Sandbox | Après **Recréer la sandbox** |
| Serveurs MCP par agent | Réglages → MCP | Tout de suite pour les nouveaux serveurs |

## Ce que HQ enregistre, et où

| Fichier | Quoi | À commiter ? |
| --- | --- | --- |
| `.originhq/config.json` (dans ton dépôt) | Équipe, workflow, stack, skills, langue des agents, nom du bureau | Oui, pour que ton équipe le partage |
| `.originhq/plan.json` (dans ton dépôt) | Tableaux et tâches | Oui |
| `docs/plan.md` (dans ton dépôt) | Une copie lisible du plan, si **Réglages → Projet → Exporter le plan** est activé | Oui |
| `~/.originhq/<project>/` | Dossiers des agents, variables d'app, éléments à traiter et enregistrements propres à HQ | Non, c'est hors de ton dépôt, sur ta machine uniquement |

**Supprimer un projet :** supprime chaque agent dans Réglages → Équipe (cela retire sa sandbox et, si tu le choisis, son dossier), puis supprime `~/.originhq/<project>`.

## Windows

Le support de Windows 11 est expérimental. Lance HQ dans PowerShell ou Windows Terminal, pas dans WSL.

- Il n'y a pas de tmux : HQ lance donc les agents lui-même. **Les agents s'arrêtent quand HQ s'arrête.** Leurs sandboxes et leurs dossiers sont conservés ; clique sur **Démarrer** pour les relancer.
- Utilise le terminal du panneau de l'agent ; il n'y a pas de `tmux attach`.
- En mode Local, le fichier d'env de l'agent n'est pas chargé. Utilise le mode Sandbox pour les variables d'app.
- Le clone d'un agent en sandbox utilise des fins de ligne LF, quel que soit le `core.autocrlf` de ton git, car la sandbox tourne sous Linux. Un clone créé par une ancienne version de HQ garde ses fichiers CRLF jusqu'à ce qu'ils soient de nouveau extraits : git les gère correctement, mais si un script ne s'exécute pas, utilise `rm <file> && git checkout <file>` dans l'onglet Shell. HQ ne modifie pas un dossier que tu as choisi toi-même pour un agent : si git montre tous les fichiers comme modifiés dans la sandbox, lance `git config core.autocrlf input` dans ce dossier.

## Raccourcis clavier

| Touche | Effet |
| --- | --- |
| `1`–`9` | Ouvre cet agent |
| `Esc` | Ferme les panneaux |
| `+` / `-` | Zoom avant / arrière |
| `D` | Affiche ou masque le panneau de debug |

Fais glisser pour te déplacer dans le bureau ; fais défiler pour zoomer.
