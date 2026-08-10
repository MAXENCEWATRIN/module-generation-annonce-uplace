import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AssistantConfig } from '../../../config/assistant.config.js';
import {
  AnnonceAssistant,
  AnnonceHookInput,
} from '../../domain/_ports/annonce-assistant.port.js';
import { postJsonWithRetry, shouldNeutralise } from './assistant.support.js';
import { SYSTEM_PROMPT, buildUserPrompt, sanitize } from './hook-prompt.js';

/** Fournisseur ciblé par cet adapter (cf. ASSISTANT_PROVIDER). */
export const OPENAI_PROVIDER = 'openai';

interface OpenAiChoice {
  message?: { content?: string | null; refusal?: string | null };
  finish_reason?: string;
}
interface OpenAiResponse {
  choices?: OpenAiChoice[];
}

/**
 * Adapter implémentant le port neutre AnnonceAssistant via l'API Chat Completions d'OpenAI,
 * en fetch brut (aucune dépendance SDK — même parti que l'adapter Anthropic).
 * 100 % résilient : toute erreur/indisponibilité/refus/désactivation → null (repli déterministe).
 *
 * Le prompt et le cadrage métier sont mutualisés dans `hook-prompt.ts` : cet adapter ne
 * connaît que la forme de l'API OpenAI (endpoint, header Bearer, corps, réponse).
 */
@Injectable()
export class OpenAiAssistantAdapter implements AnnonceAssistant {
  private readonly logger = new Logger(OpenAiAssistantAdapter.name);
  private readonly cfg: AssistantConfig;

  constructor(configService: ConfigService) {
    this.cfg = configService.getOrThrow<AssistantConfig>('assistant');
  }

  async generateHook(input: AnnonceHookInput): Promise<string | null> {
    if (shouldNeutralise(this.cfg, OPENAI_PROVIDER, this.logger)) return null;

    const data = await postJsonWithRetry<OpenAiResponse>(
      `${this.cfg.baseUrl}/v1/chat/completions`,
      {
        'content-type': 'application/json',
        // Bearer en header, jamais dans l'URL ni loguée.
        authorization: `Bearer ${this.cfg.apiKey as string}`,
      },
      {
        model: this.cfg.model,
        // `max_completion_tokens` (et non `max_tokens`, déprécié) : forme courante de l'API.
        max_completion_tokens: this.cfg.maxOutputTokens,
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: buildUserPrompt(input) },
        ],
      },
      {
        timeoutMs: this.cfg.timeoutMs,
        maxRetries: this.cfg.maxRetries,
        logger: this.logger,
      },
    );
    if (!data) return null;

    const choice = data.choices?.[0];
    if (!choice) return null;

    // Refus explicite (structured refusal) ou filtrage de contenu → repli déterministe.
    if (choice.message?.refusal) {
      this.logger.warn('Assistant : requête refusée — accroche déterministe.');
      return null;
    }
    if (choice.finish_reason === 'content_filter') {
      this.logger.warn('Assistant : contenu filtré — accroche déterministe.');
      return null;
    }
    // Plafond de tokens atteint : l'accroche serait tronquée en milieu de phrase.
    if (choice.finish_reason === 'length') {
      this.logger.warn(
        'Assistant : réponse tronquée (ASSISTANT_MAX_OUTPUT_TOKENS trop bas) — accroche déterministe.',
      );
      return null;
    }

    const text = (choice.message?.content ?? '').trim();
    return text.length > 0 ? sanitize(text) : null;
  }
}
