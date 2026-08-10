import { registerAs } from '@nestjs/config';

/**
 * Configuration de l'assistant de rédaction (optionnel).
 * Volontairement générique : `provider`/`model`/`baseUrl` permettent de viser un autre
 * fournisseur sans toucher au domaine (le port reste neutre). Rien en dur : tout vient
 * de l'environnement. La clé n'est jamais exposée au front ni loguée.
 */
export interface AssistantConfig {
  /** Si false, l'assistant est désactivé (accroche déterministe uniquement). */
  enabled: boolean;
  /** Fournisseur ciblé par l'adapter actuel (ex. 'anthropic'). */
  provider: string;
  /** Modèle à utiliser (ex. 'claude-haiku-4-5'). */
  model: string;
  /** Clé API — OBLIGATOIRE si enabled ; sinon l'adapter se neutralise (renvoie null). */
  apiKey: string | null;
  /** Base URL de l'API du fournisseur. */
  baseUrl: string;
  timeoutMs: number;
  maxRetries: number;
  /** Plafond de tokens de sortie (l'accroche est courte). */
  maxOutputTokens: number;
}

const parseBool = (v: string | undefined, def: boolean): boolean =>
  v == null ? def : !['false', '0', 'no', 'off'].includes(v.trim().toLowerCase());

const DEFAULT_PROVIDER = 'anthropic';

/**
 * Défauts par fournisseur : renseigner ASSISTANT_PROVIDER + ASSISTANT_API_KEY suffit,
 * sans avoir à connaître l'URL ni un nom de modèle. Surchargeables via l'environnement.
 */
const PROVIDER_DEFAULTS: Record<string, { baseUrl: string; model: string }> = {
  anthropic: { baseUrl: 'https://api.anthropic.com', model: 'claude-haiku-4-5' },
  openai: { baseUrl: 'https://api.openai.com', model: 'gpt-4o-mini' },
};

export const assistantConfig = registerAs('assistant', (): AssistantConfig => {
  const provider =
    process.env.ASSISTANT_PROVIDER?.trim().toLowerCase() || DEFAULT_PROVIDER;
  const defaults = PROVIDER_DEFAULTS[provider] ?? PROVIDER_DEFAULTS[DEFAULT_PROVIDER];

  return {
    enabled: parseBool(process.env.ASSISTANT_ENABLED, false),
    provider,
    model: process.env.ASSISTANT_MODEL?.trim() || defaults.model,
    apiKey: process.env.ASSISTANT_API_KEY?.trim() || null,
    baseUrl:
      process.env.ASSISTANT_BASE_URL?.trim().replace(/\/+$/, '') || defaults.baseUrl,
    timeoutMs: Number(process.env.ASSISTANT_TIMEOUT_MS ?? 12000),
    maxRetries: Number(process.env.ASSISTANT_MAX_RETRIES ?? 1),
    maxOutputTokens: Number(process.env.ASSISTANT_MAX_OUTPUT_TOKENS ?? 400),
  };
});
