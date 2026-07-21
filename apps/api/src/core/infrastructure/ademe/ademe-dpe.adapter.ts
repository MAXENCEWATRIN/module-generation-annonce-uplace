import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AdemeConfig } from '../../../config/ademe.config.js';
import {
  AdemeDpeGateway,
  AdemeDpeRecord,
} from '../../domain/_ports/ademe-dpe.gateway.port.js';
import {
  describeAdemeNetworkError,
  describeAdemeStatus,
} from './ademe-error.js';
import { mapAdemeLine } from './ademe-record.mapper.js';

/** Format strict d'un n° DPE (garde anti-injection avant insertion dans la requête). */
const DPE_NUMBER_PATTERN = /^[0-9A-Za-z]{13}$/;

interface DataFairResponse {
  results?: Record<string, unknown>[];
}

/**
 * Adapter implémentant le port AdemeDpeGateway (technique T3). 100 % résilient :
 * toute erreur/indisponibilité renvoie null → l'orchestrateur retombe sur l'extraction PDF.
 *
 * Sécurité : clé API jamais loguée, passée en header (pas dans l'URL), HTTPS, n° DPE validé.
 */
@Injectable()
export class AdemeDpeAdapter implements AdemeDpeGateway {
  private readonly logger = new Logger(AdemeDpeAdapter.name);
  private readonly cfg: AdemeConfig;

  constructor(configService: ConfigService) {
    this.cfg = configService.getOrThrow<AdemeConfig>('ademe');
  }

  async findByDpeNumber(dpeNumber: string): Promise<AdemeDpeRecord | null> {
    if (!this.cfg.enabled) return null;

    if (!DPE_NUMBER_PATTERN.test(dpeNumber)) {
      this.logger.warn('Numéro DPE de format invalide — appel ADEME ignoré.');
      return null;
    }

    const line = await this.fetchLine(this.buildUrl(dpeNumber));
    return line ? mapAdemeLine(line) : null;
  }

  /** Base URL figée par config (jamais fournie par l'utilisateur) → pas de SSRF. */
  private buildUrl(dpeNumber: string): string {
    const base = this.cfg.baseUrl.replace(/\/+$/, '');
    const dataset = encodeURIComponent(this.cfg.dataset);
    const qs = encodeURIComponent(`numero_dpe:"${dpeNumber}"`);
    return `${base}/${dataset}/lines?qs=${qs}&size=1`;
  }

  private async fetchLine(
    url: string,
  ): Promise<Record<string, unknown> | null> {
    const headers: Record<string, string> = { Accept: 'application/json' };
    // Clé en header (jamais dans l'URL → pas de fuite dans les logs/erreurs).
    if (this.cfg.apiKey) headers['x-apiKey'] = this.cfg.apiKey;

    const maxAttempts = this.cfg.maxRetries + 1;
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), this.cfg.timeoutMs);
      try {
        const res = await fetch(url, { headers, signal: controller.signal });

        if (res.status === 404) return null; // DPE inconnu → repli PDF
        if (res.status === 429 || res.status >= 500) {
          // 429 = quota, 5xx = indispo serveur → retryable puis repli PDF.
          throw new Error(`HTTP ${res.status} — ${describeAdemeStatus(res.status)}`);
        }
        if (!res.ok) {
          this.logger.warn(
            `ADEME (HTTP ${res.status}) : ${describeAdemeStatus(res.status)} — repli PDF.`,
          );
          return null;
        }

        const body = (await res.json()) as DataFairResponse;
        return body.results?.[0] ?? null;
      } catch (err) {
        const isLast = attempt === maxAttempts - 1;
        const reason =
          err instanceof Error && err.name === 'AbortError'
            ? describeAdemeNetworkError(err)
            : redact(err);
        this.logger.warn(
          `Appel ADEME échoué (${attempt + 1}/${maxAttempts}) : ${reason}`,
        );
        if (isLast) return null; // dégrade proprement → repli PDF
        await sleep(backoffMs(attempt));
      } finally {
        clearTimeout(timer);
      }
    }
    return null;
  }
}

/** Backoff exponentiel borné + jitter. */
function backoffMs(attempt: number): number {
  const base = Math.min(2000, 200 * 2 ** attempt);
  return base + Math.floor(Math.random() * 100);
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** Message d'erreur expurgé de tout éventuel paramètre apiKey. */
function redact(err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err);
  return msg.replace(/(apiKey=)[^&\s]+/gi, '$1***');
}
