# Contribuer à Origin HQ

## Lancer depuis les sources

Il faut Node.js 20+ et pnpm 10 ou 11 (`corepack enable` installe pnpm).

```bash
git clone https://github.com/ElioTourvieille/origin-hq && cd origin-hq
pnpm install
pnpm dev                                   # l'UI avec de fausses données, sans agents
HQ_REPO=~/developer/hq-test pnpm dev:hq    # le vrai serveur HQ + l'UI, avec rechargement à chaud
```

`pnpm dev` est une démo avec de fausses données : rien ne tourne et rien ne quitte le navigateur. Pour tester une modification pour de vrai, utilise `pnpm dev:hq` ou `pnpm hq` sur un dépôt jetable.

| Commande | Effet |
| --- | --- |
| `pnpm dev` | UI de démo avec de fausses données sur http://localhost:5173 |
| `pnpm dev:hq` | Vrai serveur HQ + UI avec rechargement à chaud (`HQ_REPO=<path>`) |
| `pnpm hq` | Construit l'UI, puis lance HQ comme une release (`--repo <path> --port 7420`) |
| `pnpm build` | Vérifie les types, construit l'UI dans `dist/` et le serveur dans `dist-server/` |
| `pnpm typecheck` | Vérification des types uniquement |
| `npm pack` | Construit le tarball npm, pour le tester avant publication |

Lance HQ avec `HQ_DEBUG=1` pour journaliser la raison pour laquelle un message en file d'attente patiente.

## Où se trouvent les choses

```
src/
  data/      Types, interface OfficeDataSource, données fausses (data/mock) et réelles (data/ws)
  store/     Stores Zustand ; le seul code qui parle à la source de données
  office/    Le bureau pixel art PixiJS : plan, sprites, agents, tapis roulant
  ui/        Barre du haut, panneau d'équipe, activité, panneaux, réglages, liste de vérification, bienvenue
server/      Serveur HQ local : vérifications d'installation, workspaces, sessions (tmux, ou lancées par HQ sous Windows), sbx, hooks, MCP d'équipe, GitHub
bin/         La commande origin-hq
docs/        Guides utilisateur
context/     Plans d'implémentation et premier brief de construction de l'UI (001-ui-build-context.md)
```

## Versions de Docker Sandboxes

HQ appelle le CLI `sbx` et lit sa sortie. sbx 0.48 a changé plusieurs sorties (par exemple `sbx ls --json` et `sbx mcp ls --json` renvoient désormais un tableau nu) : lis donc la sortie de sbx de façon à accepter l'ancien comme le nouveau format. HQ est testé sur sbx 0.47 et 0.50.

## Publier une version

1. Incrémente `version` dans `package.json` et fusionne dans `main`.
2. Depuis un `main` propre et à jour, crée un tag `vX.Y.Z` correspondant à la version et pousse-le : `git tag vX.Y.Z && git push origin vX.Y.Z`. Le workflow `.github/workflows/release.yml` construit le paquet et le publie sur npm (avec provenance).

La publication utilise le secret de dépôt `NPM_TOKEN` (un token npm « Automation » du compte propriétaire du scope `@eliotourvieille`). Il ne faut pas lancer `npm publish` à la main : c'est le tag qui déclenche la publication.
