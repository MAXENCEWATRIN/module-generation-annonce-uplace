import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AdemeConfig } from '../config/ademe.config.js';
import {
  describeAdemeNetworkError,
  describeAdemeStatus,
  extractAdemeErrorBody,
} from '../core/infrastructure/ademe/ademe-error.js';

interface DataFairLines {
  total?: number;
  results?: Record<string, unknown>[];
}

export interface AdemeRawResult {
  dataset: string;
  enabled: boolean;
  /** URL appelée, expurgée de tout secret. */
  requestUrl?: string;
  httpStatus?: number;
  /** Message clair sur l'issue (quota, erreur serveur, introuvable…). */
  message?: string;
  total?: number;
  /** Ligne JSON brute (tous les champs ADEME), ou null si introuvable. */
  record?: Record<string, unknown> | null;
  /** Message d'erreur renvoyé par l'ADEME (corps de réponse) en cas de statut non-2xx. */
  ademeError?: string;
  error?: string;
}

/**
 * ⚠️ CLIENT TEMPORAIRE — OUTIL DE DEBUG. À SUPPRIMER AVANT PRODUCTION.
 *
 * Interroge l'ADEME et renvoie la ligne JSON BRUTE et COMPLÈTE (sans `select`, sans mapping),
 * pour inspecter tous les champs disponibles. Distinct du client de prod (résilient, mappé).
 */
@Injectable()
export class AdemeRawDebugClient {
  private readonly cfg: AdemeConfig;

  constructor(configService: ConfigService) {
    this.cfg = configService.getOrThrow<AdemeConfig>('ademe');
  }

  async fetchRaw(dpeNumber: string): Promise<AdemeRawResult> {
    const base = { dataset: this.cfg.dataset, enabled: this.cfg.enabled };

    const num = (dpeNumber ?? '').trim().toUpperCase();
    if (!/^[0-9A-Z]{13}$/.test(num)) {
      return { ...base, error: 'Format n° DPE invalide (13 caractères alphanumériques).' };
    }

    const url = `${this.cfg.baseUrl.replace(/\/+$/, '')}/${encodeURIComponent(
      this.cfg.dataset,
    )}/lines?qs=${encodeURIComponent(`numero_dpe:"${num}"`)}&size=1`;

    const headers: Record<string, string> = { Accept: 'application/json' };
    if (this.cfg.apiKey) headers['x-apiKey'] = this.cfg.apiKey;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.cfg.timeoutMs);
    try {
      const res = await fetch(url, { headers, signal: controller.signal });
      const rawText = await res.text();
      let body: DataFairLines | null = null;
      try {
        body = rawText ? (JSON.parse(rawText) as DataFairLines) : null;
      } catch {
        body = null;
      }

      const message = describeAdemeStatus(res.status);
      if (!res.ok) {
        return {
          ...base,
          requestUrl: url, // pas de clé dans l'URL (header) → sûr à afficher
          httpStatus: res.status,
          message,
          ademeError: extractAdemeErrorBody(body, rawText),
        };
      }
      return {
        ...base,
        requestUrl: url,
        httpStatus: res.status,
        message,
        total: body?.total ?? 0,
        record: body?.results?.[0] ?? null,
      };
    } catch (err) {
      return { ...base, requestUrl: url, error: describeAdemeNetworkError(err) };
    } finally {
      clearTimeout(timer);
    }
  }
}
