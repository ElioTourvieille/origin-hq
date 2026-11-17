# Origin HQ — design de l'adaptation du fork JSM HQ

Date : 2026-11-17 · Statut : en attente de validation

## Objectif

Créer **Origin HQ**, un outil interne à Origin Studio dérivé de `jsmastery-pro/jsm-hq` (licence MIT).
Il orchestre une équipe d'agents de code IA (Claude Code, Codex) sur un dépôt Git, dans des Docker Sandboxes,
avec un suivi visuel (bureau pixel art) et une validation humaine des PR.

Hors périmètre : publication publique, SaaS multi-utilisateur, migration vers Next.js / NestJS,
changement de design ou de polices (reporté, voir « Plus tard »).

## 1. Base, licence et nom

- Fork du dépôt. `LICENSE` (MIT, © JavaScript Mastery) est conservée telle quelle ; on ajoute une ligne
  de copyright Origin Studio pour nos modifications.
- Mention « Basé sur JSM HQ (MIT) » dans le README.
- `TRADEMARKS.md` est supprimé : il protège les noms et logos JSM, qu'on ne reprend pas.
- Renommage : « JSM HQ » devient **Origin HQ** (binaire `origin-hq`, package `@origin-studio/origin-hq`,
  distribué en interne : npm privé ou installation depuis Git). Fichiers concernés (repérés par grep) :
  `package.json`, `bin/jsm-hq.mjs`, `index.html`, `README.md`, `CONTRIBUTING.md`, `SECURITY.md`,
  `docs/`, `scripts/`, `server/{sbx,agentFiles,adapters,planExport,commands,store,paths,main}.ts`,
  `server/backends/tmux.ts`, `src/ui/**` (TopBar, ProjectSettings, TeamSettings, SetupChecklist, WelcomeModal),
  `src/data/**`, `src/store/ui.ts`, `src/office/OfficeCanvas.tsx`, `src/theme/fonts.ts`.
- Attention aux identifiants techniques liés au nom (dossier home du projet dans `server/paths.ts`,
  session tmux, nom des sandboxes) : le renommage doit rester cohérent partout.
- Logo : à fournir par Origin Studio ; en attendant, un placeholder texte.

## 2. Français

- Pas de lib d'i18n (aucune n'existe dans le repo, ~140 textes JSX). Un dictionnaire typé
  `src/i18n/fr.ts` + helper `t()` ; les composants de `src/ui/` et les libellés d'état de
  `src/theme/tokens.ts` (« Working » → « En cours », etc.) passent par lui.
- `README.md`, `docs/getting-started.md`, `docs/how-it-works.md` traduits en français.
- Prompts des agents (`server/agentFiles.ts`, `server/planner.ts`) : conservés en anglais pour ne pas
  dégrader le comportement ; on ajoute une consigne « répondre, commenter et rédiger les PR en français ».
  Réglage activable dans les paramètres du projet.

## 3. Skills, MCP et extensibilité (point central)

Le mécanisme existant est déjà extensible et on le conserve :

- **Skills** : décrits par des `SkillSpec` (`src/data/stack.ts`), installés dans un cache par projet via
  `npx skills add <source> --skill …` puis copiés dans `.claude/skills/` (Claude Code) et `.agents/skills/` (Codex).
  Les copies sont exclues de git et nettoyées quand la stack change.
- **MCP** : gérés par `server/mcp.ts` / `server/sbxMcp.ts` (plan `010-mcp-servers`), modifiables depuis les paramètres.

Changements :

- Les skills par défaut passent de `JavaScript-Mastery-Pro/jsm-skills-workflow` à un **jeu Origin** :
  `origin-studio-workflow`, `nestjs-feature-module`, revue PR, revue sécurité, analytics.
  Source : un dépôt GitHub Origin Studio contenant les `SKILL.md` (à créer ou à désigner).
- **Rien n'est figé** : l'utilisateur peut toujours ajouter, retirer ou remplacer des skills (n'importe quelle
  source GitHub) et des serveurs MCP via les paramètres. Les skills Origin sont un *préréglage*, pas une liste fermée.
- `skills-lock.json` est régénéré avec les nouvelles sources.
- Rôles d'agents : le lead et les workers gardent le fonctionnement actuel ; on ajoute des rôles
  reviewer PR et reviewer sécurité adossés aux skills Origin (à vérifier dans `server/planner.ts` et
  `src/data/mock/presets.ts` comment les rôles sont définis).

## 4. Design (inchangé)

- Palette PICO-8 (`src/theme/tokens.ts`), polices (`pixelify-sans`, `vt323`, Inter, JetBrains Mono)
  et bureau pixel art (`src/office/`) restent identiques pour l'instant.
- Seuls les textes changent (français, nom Origin HQ).

## 5. Vérification

- `pnpm typecheck` et `pnpm build` passent.
- `scripts/smoke-test.mjs` adapté au nouveau nom et exécuté.
- Test de bout en bout sur un dépôt de test (lead + 1 worker + 1 PR) sur la machine de l'équipe,
  car il faut Docker Sandboxes (`sbx`), `gh` et tmux.
- Contrôle : plus aucune occurrence de « JSM »/« jsm » hors mention de crédit et `LICENSE`.

## Plus tard (hors de cette spec)

- Restyle du design aux couleurs Origin Studio et nouveaux sprites.
- Éventuel passage de l'UI à Next.js si l'outil devient un service.

## Questions ouvertes

- Où héberger les skills Origin (dépôt GitHub à créer ou existant ?).
- Logo et identité d'Origin HQ.
- Distribution interne : npm privé ou installation depuis Git.
