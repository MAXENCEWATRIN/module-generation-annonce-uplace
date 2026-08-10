/**
 * Réglages de déploiement, lus directement dans `process.env`.
 *
 * Volontairement hors `registerAs`/ConfigService : ces valeurs sont nécessaires à la
 * *construction* du graphe de modules (import conditionnel de DebugModule, service
 * statique), donc avant que l'injection de dépendances ne soit disponible.
 */

const parseBool = (v: string | undefined, def: boolean): boolean =>
  v == null || v.trim() === ''
    ? def
    : !['false', '0', 'no', 'off'].includes(v.trim().toLowerCase());

const isProduction = (): boolean => process.env.NODE_ENV === 'production';

/**
 * Endpoints de diagnostic (`/api/debug/*`) — ⚠️ TEMPORAIRE (debug).
 * Fermés par défaut en production : ils exposent des extractions brutes et consomment
 * le quota ADEME sans limite métier.
 */
export const isDebugEnabled = (): boolean =>
  parseBool(process.env.DEBUG_ENDPOINTS_ENABLED, !isProduction());

/**
 * Documentation Swagger (`/api/docs`). Fermée par défaut en production : elle donne la
 * cartographie complète de l'API à un visiteur non authentifié.
 */
export const isSwaggerEnabled = (): boolean =>
  parseBool(process.env.SWAGGER_ENABLED, !isProduction());

/**
 * Répertoire du front compilé à servir par l'API (déploiement mono-service, URL unique).
 * Vide/absent = le front n'est pas servi par l'API (cas du dev, où Vite s'en charge).
 */
export const webDistPath = (): string | null =>
  process.env.WEB_DIST_PATH?.trim() || null;

export interface BasicAuthCredentials {
  user: string;
  password: string;
}

/**
 * Identifiants de l'authentification HTTP Basic protégeant tout le service.
 * `null` = pas d'authentification (les deux variables doivent être renseignées).
 */
export const basicAuthCredentials = (): BasicAuthCredentials | null => {
  const user = process.env.BASIC_AUTH_USER?.trim();
  const password = process.env.BASIC_AUTH_PASSWORD;
  return user && password ? { user, password } : null;
};
