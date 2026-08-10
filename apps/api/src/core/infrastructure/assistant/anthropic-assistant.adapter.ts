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
export const ANTHROPIC_PROVIDER = 'anthropic';

interface AnthropicTextBlock {
  type: string;
  text?: string;
}
interface AnthropicResponse {
  content?: AnthropicTextBlock[];
  stop_reason?: string;
}

/**
 * Adapter implémentant le port neutre AnnonceAssistant via l'API Messages d'Anthropic,
 * en fetch brut (aucune dépendance SDK — cohérent avec l'adapter ADEME, neutralité maximale).
 * 100 % résilient : toute erreur/indisponibilité/refus/désactivation → null (repli déterministe).
 *
 * Pour viser un autre fournisseur : écrire un nouvel adapter derrière le MÊME port
 * (cf. OpenAiAssistantAdapter) — le domaine et le query-handler restent inchangés.
 */
@Injectable()
export class AnthropicAssistantAdapter implements AnnonceAssistant {
  private readonly logger = new Logger(AnthropicAssistantAdapter.name);
  private readonly cfg: AssistantConfig;

  constructor(configService: ConfigService) {
    this.cfg = configService.getOrThrow<AssistantConfig>('assistant');
  }

  async generateHook(input: AnnonceHookInput): Promise<string | null> {
    if (shouldNeutralise(this.cfg, ANTHROPIC_PROVIDER, this.logger)) return null;

    const data = await postJsonWithRetry<AnthropicResponse>(
      `${this.cfg.baseUrl}/v1/messages`,
      {
        'content-type': 'application/json',
        'anthropic-version': '2023-06-01',
        'x-api-key': this.cfg.apiKey as string, // en header, jamais dans l'URL ni loguée
      },
      {
        model: this.cfg.model,
        max_tokens: this.cfg.maxOutputTokens,
        system: SYSTEM_PROMPT,
        messages: [{ role: 'user', content: buildUserPrompt(input) }],
      },
      {
        timeoutMs: this.cfg.timeoutMs,
        maxRetries: this.cfg.maxRetries,
        logger: this.logger,
      },
    );
    if (!data) return null;

    if (data.stop_reason === 'refusal') {
      this.logger.warn('Assistant : requête refusée — accroche déterministe.');
      return null;
    }

    const text = (data.content ?? [])
      .filter((b) => b.type === 'text' && typeof b.text === 'string')
      .map((b) => b.text as string)
      .join('')
      .trim();

    return text.length > 0 ? sanitize(text) : null;
  }
}
