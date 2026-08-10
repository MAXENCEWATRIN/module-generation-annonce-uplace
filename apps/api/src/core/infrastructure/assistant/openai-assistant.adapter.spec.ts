import { afterEach, describe, expect, it, vi } from 'vitest';
import { ConfigService } from '@nestjs/config';
import { AssistantConfig } from '../../../config/assistant.config.js';
import { AnnonceHookInput } from '../../domain/_ports/annonce-assistant.port.js';
import { OpenAiAssistantAdapter } from './openai-assistant.adapter.js';

function cfg(overrides: Partial<AssistantConfig> = {}): AssistantConfig {
  return {
    enabled: true,
    provider: 'openai',
    model: 'gpt-4o-mini',
    apiKey: 'sk-test-123',
    baseUrl: 'https://api.openai.com',
    timeoutMs: 5000,
    maxRetries: 0,
    maxOutputTokens: 400,
    ...overrides,
  };
}

function adapter(overrides: Partial<AssistantConfig> = {}): OpenAiAssistantAdapter {
  const configService = {
    getOrThrow: () => cfg(overrides),
  } as unknown as ConfigService;
  return new OpenAiAssistantAdapter(configService);
}

const INPUT: AnnonceHookInput = {
  brief: 'proche métro, lumineux',
  facts: {
    transactionType: 'RENTAL',
    propertyType: 'APARTMENT',
    livableSurfaceM2: 45,
    municipality: 'Lyon',
    energyClass: 'C',
    gesClass: 'B',
    furnished: true,
  },
};

function okResponse(choice: Record<string, unknown>) {
  return {
    ok: true,
    status: 200,
    json: async () => ({ choices: [choice] }),
  } as unknown as Response;
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('OpenAiAssistantAdapter — neutralisations (null, sans appel réseau)', () => {
  it('renvoie null si désactivé, sans appeler fetch', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);

    expect(await adapter({ enabled: false }).generateHook(INPUT)).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('renvoie null si le fournisseur n’est pas openai', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);

    expect(await adapter({ provider: 'anthropic' }).generateHook(INPUT)).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('renvoie null si la clé API est absente', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);

    expect(await adapter({ apiKey: null }).generateHook(INPUT)).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('OpenAiAssistantAdapter — appel réseau', () => {
  it('renvoie le texte nettoyé et envoie la clé en Bearer (jamais dans l’URL)', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      okResponse({
        message: { content: '  «Coup de cœur à Lyon.»  ', refusal: null },
        finish_reason: 'stop',
      }),
    );
    vi.stubGlobal('fetch', fetchMock);

    const result = await adapter().generateHook(INPUT);

    expect(result).toBe('Coup de cœur à Lyon.');
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('https://api.openai.com/v1/chat/completions');
    expect(url).not.toContain('sk-test');
    const headers = (init as RequestInit).headers as Record<string, string>;
    expect(headers.authorization).toBe('Bearer sk-test-123');
    // Le corps porte le modèle, le prompt système et les faits ancrants
    const body = JSON.parse((init as RequestInit).body as string);
    expect(body.model).toBe('gpt-4o-mini');
    expect(body.max_completion_tokens).toBe(400);
    expect(body.messages[0].role).toBe('system');
    expect(body.messages[1].content).toContain('Lyon');
    expect(body.messages[1].content).toContain('proche métro');
  });

  it('renvoie null sur refus explicite (message.refusal)', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        okResponse({
          message: { content: null, refusal: 'Je ne peux pas répondre.' },
          finish_reason: 'stop',
        }),
      ),
    );
    expect(await adapter().generateHook(INPUT)).toBeNull();
  });

  it('renvoie null sur contenu filtré (finish_reason=content_filter)', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValue(
          okResponse({ message: { content: '...' }, finish_reason: 'content_filter' }),
        ),
    );
    expect(await adapter().generateHook(INPUT)).toBeNull();
  });

  it('renvoie null sur réponse tronquée (finish_reason=length)', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValue(
          okResponse({ message: { content: 'Bel appartement lyonn' }, finish_reason: 'length' }),
        ),
    );
    expect(await adapter().generateHook(INPUT)).toBeNull();
  });

  it('renvoie null sur réponse non-ok (401 : clé invalide)', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({ ok: false, status: 401 } as unknown as Response),
    );
    expect(await adapter().generateHook(INPUT)).toBeNull();
  });

  it('renvoie null quand l’appel échoue (repli), sans lever', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('network down')));
    await expect(adapter().generateHook(INPUT)).resolves.toBeNull();
  });

  it('renvoie null si la réponse ne contient aucun choix', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({ choices: [] }),
      } as unknown as Response),
    );
    expect(await adapter().generateHook(INPUT)).toBeNull();
  });
});
