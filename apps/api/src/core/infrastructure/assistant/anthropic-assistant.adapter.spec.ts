import { afterEach, describe, expect, it, vi } from 'vitest';
import { ConfigService } from '@nestjs/config';
import { AssistantConfig } from '../../../config/assistant.config.js';
import { AnnonceHookInput } from '../../domain/_ports/annonce-assistant.port.js';
import { AnthropicAssistantAdapter } from './anthropic-assistant.adapter.js';

function cfg(overrides: Partial<AssistantConfig> = {}): AssistantConfig {
  return {
    enabled: true,
    provider: 'anthropic',
    model: 'claude-haiku-4-5',
    apiKey: 'sk-test-123',
    baseUrl: 'https://api.anthropic.com',
    timeoutMs: 5000,
    maxRetries: 0,
    maxOutputTokens: 400,
    ...overrides,
  };
}

function adapter(overrides: Partial<AssistantConfig> = {}): AnthropicAssistantAdapter {
  const configService = {
    getOrThrow: () => cfg(overrides),
  } as unknown as ConfigService;
  return new AnthropicAssistantAdapter(configService);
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

function okResponse(text: string, stop_reason = 'end_turn') {
  return {
    ok: true,
    status: 200,
    json: async () => ({ content: [{ type: 'text', text }], stop_reason }),
  } as unknown as Response;
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('AnthropicAssistantAdapter — neutralisations (null, sans appel réseau)', () => {
  it('renvoie null si désactivé, sans appeler fetch', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);

    expect(await adapter({ enabled: false }).generateHook(INPUT)).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('renvoie null si le fournisseur n’est pas anthropic', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);

    expect(await adapter({ provider: 'openai' }).generateHook(INPUT)).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('renvoie null si la clé API est absente', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);

    expect(await adapter({ apiKey: null }).generateHook(INPUT)).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('AnthropicAssistantAdapter — appel réseau', () => {
  it('renvoie le texte nettoyé et envoie la clé en header (jamais dans l’URL)', async () => {
    const fetchMock = vi.fn().mockResolvedValue(okResponse('  «Coup de cœur à Lyon.»  '));
    vi.stubGlobal('fetch', fetchMock);

    const result = await adapter().generateHook(INPUT);

    expect(result).toBe('Coup de cœur à Lyon.');
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('https://api.anthropic.com/v1/messages');
    expect(url).not.toContain('sk-test');
    const headers = (init as RequestInit).headers as Record<string, string>;
    expect(headers['x-api-key']).toBe('sk-test-123');
    expect(headers['anthropic-version']).toBe('2023-06-01');
    // Les faits ancrants sont transmis dans le corps
    const body = JSON.parse((init as RequestInit).body as string);
    expect(body.model).toBe('claude-haiku-4-5');
    expect(body.messages[0].content).toContain('Lyon');
    expect(body.messages[0].content).toContain('proche métro');
  });

  it('renvoie null sur refus (stop_reason=refusal)', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(okResponse('...', 'refusal')));
    expect(await adapter().generateHook(INPUT)).toBeNull();
  });

  it('renvoie null sur réponse non-ok (400)', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({ ok: false, status: 400 } as unknown as Response),
    );
    expect(await adapter().generateHook(INPUT)).toBeNull();
  });

  it('renvoie null quand l’appel échoue (repli), sans lever', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('network down')));
    await expect(adapter().generateHook(INPUT)).resolves.toBeNull();
  });

  it('renvoie null si la réponse ne contient aucun bloc texte', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({ content: [], stop_reason: 'end_turn' }),
      } as unknown as Response),
    );
    expect(await adapter().generateHook(INPUT)).toBeNull();
  });
});
