import { registerAs } from '@nestjs/config';

/** Configuration de l'intégration ADEME (source primaire d'extraction). */
export interface AdemeConfig {
  /** Si false, l'ADEME est désactivée (extraction PDF uniquement). */
  enabled: boolean;
  /** Base data-fair, ex. https://data.ademe.fr/data-fair/api/v1/datasets */
  baseUrl: string;
  /** Slug du dataset DPE logements existants. */
  dataset: string;
  /**
   * Clé API ADEME — OPTIONNELLE (l'accès anonyme fonctionne ; la clé relève le quota).
   * Jamais en dur : fournie par variable d'environnement / secret manager. Jamais exposée au front.
   */
  apiKey: string | null;
  timeoutMs: number;
  maxRetries: number;
}

const parseBool = (v: string | undefined, def: boolean): boolean =>
  v == null ? def : !['false', '0', 'no', 'off'].includes(v.trim().toLowerCase());

export const ademeConfig = registerAs(
  'ademe',
  (): AdemeConfig => ({
    enabled: parseBool(process.env.ADEME_ENABLED, true),
    baseUrl:
      process.env.ADEME_BASE_URL?.trim() ||
      'https://data.ademe.fr/data-fair/api/v1/datasets',
    dataset: process.env.ADEME_DATASET?.trim() || 'dpe03existant',
    apiKey: process.env.ADEME_API_KEY?.trim() || null,
    timeoutMs: Number(process.env.ADEME_TIMEOUT_MS ?? 4000),
    maxRetries: Number(process.env.ADEME_MAX_RETRIES ?? 2),
  }),
);
