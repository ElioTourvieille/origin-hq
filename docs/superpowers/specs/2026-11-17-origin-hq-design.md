# Origin HQ — design de l'adaptation du fork JSM HQ

Date : 2026-11-17 · Statut : validée (décisions skills, logo et distribution intégrées)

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
- Logo : fourni (`Logo_minimaliste_Origin_HQ.png`, icône maison bleue + « Origin HQ »). Le mot « Origin » y est
  blanc sur fond blanc : le fichier est prévu pour fond sombre et le fond n'est pas transparent.
  Décision : on utilise **l'icône seule** (recadrée) pour le favicon, la barre du haut et le README, et on
  affiche le nom « Origin HQ » en texte avec la police actuelle. Une version SVG ou PNG transparente du logo
  complet pourra remplacer ce montage plus tard.

## 2. Français

- Pas de lib d'i18n (aucune n'existe dans le repo, ~140 textes JSX). Un dictionnaire typé
  `src/i18n/fr.ts` + helper `t()` ; les composants de `src/ui/` et les libellés d'état de
  `src/theme/tokens.ts` (« Working » → « En cours », etc.) passent par lui.
- `README.md`, `docs/getting-started.md`, `docs/how-it-works.md` traduits en français.
- Prompts des agents (`server/agentFiles.ts`, `server/planner.ts`) : conservés en anglais pour ne pas
  dégrader le comportement ; on ajoute une consigne « répondre, commenter et rédiger les PR en français ».
  Réglage activable dans les paramètres du projet.

## 3. Skills, MCP et extensibilité (point central)

Constat après lecture du code : le produit n'a aucune liste de skills par défaut. Les skills installés viennent
du catalogue de stack (`src/data/stack.ts`) ; `skills-lock.json` et `.claude/skills` à la racine ne servent qu'au
développement du repo d'origine (supprimés dans le fork, leur licence n'étant pas la nôtre) ; le champ
`AgentConfig.skills` est descriptif. On réutilise le mécanisme d'installation existant :

- **Skills** : décrits par des `SkillSpec` (`src/data/stack.ts`), installés dans un cache par projet via
  `npx skills add <source> --skill …` puis copiés dans `.claude/skills/` (Claude Code) et `.agents/skills/` (Codex).
  Les copies sont exclues de git et nettoyées quand la stack change.
- **MCP** : gérés par `server/mcp.ts` / `server/sbxMcp.ts` (plan `010-mcp-servers`), modifiables depuis les paramètres.

Changements :

- Un **préréglage Origin** de 8 skills (`origin-studio-workflow`, `nestjs-feature-module`, `origin-pr-reviewer`,
  `origin-nestjs-reviewer`, `origin-security-reviewer`, `origin-analytics-auditor`, `origin-seed-generator`,
  `origin-ui-mockup-checker`) est appliqué aux nouveaux projets.
  Source : un dépôt GitHub privé de l'organisation, **`origin-studio/origin-hq-skills`**, avec un dossier par skill
  (`skills/<nom>/SKILL.md`), c'est-à-dire la structure attendue par `npx skills add`. Le dépôt est alimenté à partir
  des skills et agents du plugin `origin-studio-method` déjà utilisé par l'équipe (une seule source de vérité,
  versionnée par tags). L'accès repose sur l'authentification `gh` déjà exigée par l'outil.
- **Rien n'est figé** : l'utilisateur peut toujours ajouter, retirer ou remplacer des skills (n'importe quelle
  source GitHub) et des serveurs MCP via les paramètres. Les skills Origin sont un *préréglage*, pas une liste fermée.
- Nouveau champ `HqConfig.skills`, fusionné avec les skills de la stack à l'installation, et nouvel onglet
  Réglages → Skills pour ajouter ou retirer n'importe quelle source `owner/repo` (saisie validée, car elle finit
  en arguments de `npx`).
- Rôles d'agents : inchangés. Les revues PR, sécurité, NestJS, analytics, seed et maquettes d'Origin sont
  livrées comme skills (convertis depuis les agents du plugin) que les agents peuvent invoquer ; des rôles
  dédiés pourront venir plus tard.
- Hors périmètre de cette version : les messages d'activité émis par le serveur restent en anglais.

## 4. Design (inchangé)

- Palette PICO-8 (`src/theme/tokens.ts`), polices (`pixelify-sans`, `vt323`, Inter, JetBrains Mono)
  et bureau pixel art (`src/office/`) restent identiques pour l'instant.
- Seuls les textes changent (français, nom Origin HQ).

## 5. Vérification

- `pnpm test:unit` (garde de renommage, garde i18n, langue des agents, skills), `pnpm typecheck` et `pnpm build` passent.
- Plan d'implémentation : `docs/superpowers/plans/2026-11-17-origin-hq.md`.
- `scripts/smoke-test.mjs` adapté au nouveau nom et exécuté.
- Test de bout en bout sur un dépôt de test (lead + 1 worker + 1 PR) sur la machine de l'équipe,
  car il faut Docker Sandboxes (`sbx`), `gh` et tmux.
- Contrôle : plus aucune occurrence de « JSM »/« jsm » hors mention de crédit et `LICENSE`.

## Plus tard (hors de cette spec)

- Restyle du design aux couleurs Origin Studio et nouveaux sprites.
- Éventuel passage de l'UI à Next.js si l'outil devient un service.

## 6. Distribution interne

- Décision : **GitHub Packages** (registre npm privé de l'organisation), paquet `@origin-studio/origin-hq`.
  Le scope correspond déjà au nom du paquet, les versions sont figées (pas de dérive entre machines)
  et l'accès suit les droits GitHub de l'équipe, sans service supplémentaire.
- Publication par un workflow GitHub Actions déclenché sur tag `v*` (adaptation de `.github/workflows`).
- Installation côté équipe : `.npmrc` avec `@origin-studio:registry=https://npm.pkg.github.com`, puis
  `npx @origin-studio/origin-hq@latest` depuis un dépôt Git, comme l'outil d'origine.
- Repli si GitHub Packages pose problème : installation directe depuis Git
  (`npm i -g github:origin-studio/origin-hq#vX.Y.Z`), qui exige que le build soit lancé à l'installation.

## Questions ouvertes

- Le nom exact de l'organisation GitHub (`origin-studio` est supposé) et la création des deux dépôts
  (`origin-hq`, `origin-hq-skills`) : à confirmer avant la première publication.
- Version transparente du logo complet (voir section 1).
