# Contexte pour Claude Code

Ce dépôt est un **POC standalone** destiné à être **intégré à `uplace-app`** une fois mature.
Son architecture back et son design system front sont **délibérément calqués** sur les
conventions réelles de `uplace-app` pour que la fusion future soit la plus mécanique possible.
Ce document explique ce qui a été mirroré, comment, et les écarts assumés.

## Correspondance avec `uplace-app`

### Backend (`apps/api` ↔ `uplace-app/backend-ddd`)

| Ici | Dans `uplace-app` | Statut |
| --- | --- | --- |
| `src/shared-kernel/domain/errors/*.error.ts` | `shared-kernel/domain/errors/*.error.ts` | ✅ mirroré (RFC 9457 : `code`/`status`/`title`/`detail`/`timestamp`) |
| `src/core/domain/<contexte>/` | `core/domain/<contexte>/` | ✅ mirroré (`dpe-annonce/` = notre seul contexte) |
| `src/core/domain/_ports/*.port.ts` | `core/domain/_ports/*.port.ts` | ✅ mirroré (interfaces + token `Symbol`) |
| `src/core/queries/<nom>/{http.controller,query-handler}.ts` | `core/queries/<prefixe>/<nom>/{http.controller,query-handler}.ts` | ✅ mirroré |
| `src/core/infrastructure/*` | `core/infrastructure/*` | ✅ mirroré (adapters implémentant les ports) |
| `src/core/core.module.ts` (wiring centralisé) | `core/core.module.ts` | ✅ mirroré |
| Pas de `@nestjs/cqrs` (query-handlers appelés directement) | idem (types inline + classes `UseCase`/`QueryHandler`) | ✅ mirroré |
| Vitest, tests co-localisés, instanciation directe + `vi.fn()` | idem | ✅ mirroré |
| ESM strict (imports `.js`, `"type": "module"`) | idem | ✅ mirroré |
| Swagger (`@ApiTags`/`@ApiOperation` + plugin CLI d'auto-inférence) | Swagger obligatoire sur tous les controllers | ✅ mirroré |

### Frontend (`apps/web` ↔ `uplace-app/frontend`)

| Ici | Dans `uplace-app` | Statut |
| --- | --- | --- |
| Tailwind v4 + `@tailwindcss/vite`, tokens dans `index.css` (`@theme inline`) | idem | ✅ mirroré |
| Vert primaire `hsl(158, 78%, 43%)`, rayon `0.6rem`, etc. | idem | ✅ valeurs identiques |
| `src/components/ui/{button,input,label,textarea,select,badge,card}.tsx` (ShadCN-style, CVA) | `chrome/components/ui/*` | ✅ mirroré (composants copiés localement, pas de lib npm) |
| `src/lib/utils.ts` (`cn()` = clsx + tailwind-merge) | `lib/utils.ts` | ✅ mirroré |
| `lucide-react`, alias `@/*` | idem | ✅ mirroré |

## Écarts assumés (et pourquoi)

Le module n'a **ni base de données ni authentification** (stateless par contrainte du projet) —
tout ce qui, chez `uplace-app`, dépend de la persistance ou des rôles utilisateurs n'a donc pas
d'équivalent ici :

- **Pas de repository/Drizzle** : le domaine n'a pas d'agrégat persisté. `DpeReport`/`Annonce` sont
  des modèles de lecture construits à la volée ; les "ports" du module sont des sources
  d'extraction (ADEME, PDF), pas des repositories.
- **Pas de domain events / outbox** : rien n'est émis ni persisté, chaque requête est un calcul pur.
- **Pas de guards d'auth/rôles** (`@Public()`, `@IsRole()`…) : le module n'a pas de notion
  d'utilisateur. Seul `ThrottlerGuard` (rate limiting) est conservé, pertinent pour protéger les
  quotas de l'API ADEME.
- **`generate-annonce` ET `prettify-annonce` vivent dans `queries/`, pas `use-cases/`** : les deux
  endpoints sont des **lectures pures** (aucune mutation d'état), ce qui correspond à la
  définition CQRS de "query" chez `uplace-app` (`use-cases/` y est réservé aux écritures qui
  émettent des domain events).
- **DTO de requête partagé** (`core/queries/_shared/annonce-request.dto.ts`) plutôt qu'un
  `http.request.ts` dupliqué par query-handler : les deux endpoints ont une forme de requête
  strictement identique ; dupliquer la validation aurait été une source de divergence silencieuse.
- **`title` des erreurs en français** (`"Requête invalide"` plutôt que l'anglais littéral
  `"Invalid Request"` de `uplace-app`) : ce module est entièrement francophone ; seule la
  *forme* (RFC 9457) est mirorée, pas le contenu textuel.
- **ESM via `nest build` (tsc) + `NodeNext`**, pas la pipeline `@swc/cli` brute de `uplace-app` :
  objectif identique (ESM, imports `.js`) atteint via l'intégration SWC/tsc officiellement
  supportée par NestJS, pour limiter le risque sur l'injection de dépendances par réflexion.
  Vérifié : boot réel, DI, `pdf-parse` (CJS) en interop, appel ADEME — tout fonctionne.
- **`@nestjs/swagger@^7`** (pas `^11`) : compatible avec notre `@nestjs/core@^10` actuel.

## Dossier `debug/` — sans équivalent, à supprimer avant fusion

`apps/api/src/debug/` et les onglets "Debug PDF (temp)" / "ADEME (temp)" du front sont des
outils de diagnostic **temporaires**, propres à ce POC, sans équivalent dans `uplace-app`.
Balisés `⚠️ TEMPORAIRE (debug)` partout où ils sont branchés — à retirer avant toute intégration.

## Autres contraintes du projet (rappel)

- Stateless, aucune base de données.
- Langue : le code, les commentaires et les messages utilisateur sont en français.
- Voir [README.md](README.md) pour l'architecture fonctionnelle détaillée (extraction ADEME-first,
  endpoints, démarrage).
