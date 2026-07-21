# Module de génération d'annonce immobilière (Uplace)

Module **standalone**, **stateless** (aucune persistance) qui transforme un **rapport DPE (PDF)**
en données d'annonce immobilière conformes aux obligations légales françaises.

Extraction **ADEME-first** : on interroge d'abord la base ouverte ADEME (par n° DPE), puis on
retombe sur l'extraction PDF (couche texte) si l'ADEME est indisponible ou incomplète.
Aucun OCR propriétaire.

> Ce POC est destiné à être **intégré à `uplace-app`** à terme. Son architecture back et son
> design system front sont volontairement **calqués sur les conventions de `uplace-app`**
> (structure de dossiers, style CQRS/DDD, Vitest, ESM, Tailwind v4 + ShadCN) pour que la fusion
> future soit la plus mécanique possible. Voir [CLAUDE.md](CLAUDE.md) pour le détail des
> correspondances et des écarts assumés.

## Architecture

Monorepo pnpm :

```
apps/
  api/      NestJS + TypeScript (ESM) — REST API, conventions DDD façon uplace-app/backend-ddd
  web/      React 19 + Vite + TypeScript — Tailwind v4 + ShadCN/Radix (design system uplace-app)
packages/
  shared/   Contrats DTO partagés back ↔ front
```

### Couches de l'API (`apps/api/src`)

- `shared-kernel/` — primitives transverses : erreurs HTTP (Problem Details / RFC 9457), filtre d'exception générique
- `core/domain/`   — `dpe-annonce/` (modèle métier, value objects, erreurs), `_ports/` (interfaces)
- `core/queries/`  — un dossier par cas d'usage (`generate-annonce/`, `prettify-annonce/`) : `http.controller.ts` + `query-handler.ts` ; `_shared/` pour ce qui est commun aux deux (DTO de requête, builder, writer)
- `core/infrastructure/` — adapters (ADEME, extraction PDF)
- `core/core.module.ts` — wiring centralisé (pas de sous-module par feature)

Pas de `@nestjs/cqrs` : les query-handlers sont de simples classes appelées directement par les
controllers (comme dans `uplace-app/backend-ddd`), pas un bus de commandes/queries.

## Endpoints

| Méthode | Route                   | Réponse                                    |
| ------- | ----------------------- | ------------------------------------------ |
| POST    | `/api/annonce`          | `AnnonceDto` (JSON / POJO)                 |
| POST    | `/api/annonce/prettify` | `text/plain` (annonce prête à copier-coller) |

Les deux endpoints attendent un `multipart/form-data` : le fichier PDF (`dpe`) + les champs de saisie.
Documentation interactive (Swagger) : `http://localhost:3000/api/docs`.

## Extraction (orchestrateur priorisé)

`DpeExtractionChainAdapter` résout le n° DPE (saisie `numeroDpe` ou scan PDF), puis exécute les
**sources dans l'ordre de priorité** et fusionne champ par champ (meilleure confiance gagne).
Court-circuit dès que les champs requis sont couverts (évite le PDF lourd quand l'ADEME suffit).

| # | Source                                     | Statut          | Priorité |
| - | ------------------------------------------ | --------------- | -------- |
| 3 | **API ADEME** (par n° DPE, layout-independent) | **implémentée** | 1 (primaire) |
| 1 | Couche texte + ancres/regex (`pdf-parse`)  | **implémentée** | 2 (repli)    |
| 2 | Extraction positionnelle (x/y)             | port prêt       | —        |
| 4 | Lecture QR code · 5 Métadonnées · 6 OCR    | port prêt       | —        |

Ajouter une source = implémenter `DpeSourceExtractor` et l'enregistrer dans le token DI
`DPE_SOURCE_EXTRACTORS` (l'ordre du tableau = la priorité). Aucun impact sur le domaine.

Donnée absente/illisible → `null` dans le DTO, `[À COMPLÉTER]` dans le texte prettify.

### ADEME & sécurité

- Base ouverte data-fair (`data.ademe.fr`), interrogée par n° DPE. **Clé API optionnelle**
  (anonyme fonctionnel ; la clé relève seulement le quota) → voir `.env.example`.
- Résilient : timeout, retries, 404/indispo → repli PDF. Le module marche même ADEME éteinte
  (`ADEME_ENABLED=false`).
- 🔐 La clé reste **strictement côté back** (jamais en variable `VITE_*`), passée en header (jamais
  dans l'URL/les logs), n° DPE validé avant requête (anti-injection), endpoints rate-limités.
- Erreurs renvoyées au format **Problem Details** (RFC 9457) : `{ code, status, title, detail,
  timestamp, ...extensions }` (ex. `missingFields` sur une saisie locative incomplète).

## Démarrage

```bash
corepack pnpm install
corepack pnpm --filter @uplace/shared build   # types partagés

# (optionnel) config ADEME — fonctionne sans, valeurs par défaut OK
cp apps/api/.env.example apps/api/.env

# Back (port 3000)
corepack pnpm --filter @uplace/api start:dev

# Front (port 5173, proxy /api -> http://localhost:3000)
corepack pnpm --filter @uplace/web dev
```

## Tests

```bash
corepack pnpm --filter @uplace/api test    # Vitest
corepack pnpm --filter @uplace/web build   # typecheck + build (pas de tests front pour l'instant)
```
