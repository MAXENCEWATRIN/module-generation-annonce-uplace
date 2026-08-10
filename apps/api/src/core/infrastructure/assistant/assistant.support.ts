import { Logger } from '@nestjs/common';
import { AssistantConfig } from '../../../config/assistant.config.js';

/**
 * Plomberie PARTAGÉE par les adapters d'assistant : préconditions de neutralisation et
 * appel HTTP résilient. Chaque adapter ne garde que ce qui est propre à son fournisseur
 * (URL de l'endpoint, headers d'auth, forme du corps et de la réponse).
 */

/**
 * Préconditions communes. Renvoie `true` si l'adapter doit se neutraliser
 * (→ `null`, donc accroche déterministe) : désactivé, mal ciblé, ou sans clé.
 */
export function shouldNeutralise(
  cfg: AssistantConfig,
  expectedProvider: string,
  logger: Logger,
): boolean {
  if (!cfg.enabled) return true;
  if (cfg.provider !== expectedProvider) {
    logger.warn(
      `Fournisseur « ${cfg.provider} » non implémenté par cet adapter — accroche déterministe.`,
    );
    return true;
  }
  if (!cfg.apiKey) {
    logger.warn('Assistant activé sans clé API — accroche déterministe.');
    return true;
  }
  return false;
}

export interface PostJsonOptions {
  timeoutMs: number;
  maxRetries: number;
  logger: Logger;
}

/**
 * POST JSON avec timeout, retry sur 429/5xx et repli silencieux.
 * Renvoie le JSON parsé, ou `null` si l'appel a définitivement échoué (jamais de throw).
 */
export async function postJsonWithRetry<T>(
  url: string,
  headers: Record<string, string>,
  body: unknown,
  { timeoutMs, maxRetries, logger }: PostJsonOptions,
): Promise<T | null> {
  const maxAttempts = maxRetries + 1;
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers,
        body: JSON.stringify(body),
        signal: controller.signal,
      });

      if (res.status === 429 || res.status >= 500) {
        throw new Error(`HTTP ${res.status}`); // retryable puis repli
      }
      if (!res.ok) {
        logger.warn(`Assistant (HTTP ${res.status}) — accroche déterministe.`);
        return null;
      }

      return (await res.json()) as T;
    } catch (err) {
      const isLast = attempt === maxAttempts - 1;
      logger.warn(`Appel assistant échoué (${attempt + 1}/${maxAttempts}) : ${describe(err)}`);
      if (isLast) return null;
      await sleep(backoffMs(attempt));
    } finally {
      clearTimeout(timer);
    }
  }
  return null;
}

function backoffMs(attempt: number): number {
  return Math.min(2000, 300 * 2 ** attempt);
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** Message d'erreur sans fuite de secret. */
function describe(err: unknown): string {
  if (err instanceof Error) {
    return err.name === 'AbortError' ? 'timeout' : err.message;
  }
  return String(err);
}
