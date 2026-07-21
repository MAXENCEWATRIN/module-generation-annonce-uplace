import { afterEach, describe, expect, it, vi } from 'vitest';
import { ConfigService } from '@nestjs/config';
import { AdemeConfig } from '../../../config/ademe.config.js';
import { AdemeDpeAdapter } from './ademe-dpe.adapter.js';

function makeClient(overrides: Partial<AdemeConfig> = {}): AdemeDpeAdapter {
  const cfg: AdemeConfig = {
    enabled: true,
    baseUrl: 'https://data.ademe.fr/data-fair/api/v1/datasets',
    dataset: 'dpe03existant',
    apiKey: null,
    timeoutMs: 1000,
    maxRetries: 1,
    ...overrides,
  };
  const configService = {
    getOrThrow: () => cfg,
  } as unknown as ConfigService;
  return new AdemeDpeAdapter(configService);
}

const okResponse = (results: unknown[]) => ({
  status: 200,
  ok: true,
  json: async () => ({ results }),
});

const VALID = '2287E0334980E';

describe('AdemeDpeAdapter', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    delete (global as { fetch?: unknown }).fetch;
  });

  it('renvoie null si ADEME désactivée (sans appel réseau)', async () => {
    const fetchMock = vi.fn();
    (global as { fetch?: unknown }).fetch = fetchMock;
    const client = makeClient({ enabled: false });

    expect(await client.findByDpeNumber(VALID)).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('renvoie null pour un n° DPE de format invalide (garde anti-injection)', async () => {
    const fetchMock = vi.fn();
    (global as { fetch?: unknown }).fetch = fetchMock;
    const client = makeClient();

    expect(await client.findByDpeNumber('bad"; drop')).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('mappe le premier résultat en cas de succès', async () => {
    (global as { fetch?: unknown }).fetch = vi
      .fn()
      .mockResolvedValue(okResponse([{ numero_dpe: VALID, etiquette_dpe: 'D' }]));
    const client = makeClient();

    const r = await client.findByDpeNumber(VALID);
    expect(r?.numeroDpe).toBe(VALID);
    expect(r?.energyClass).toBe('D');
  });

  it('renvoie null sur 404 (DPE inconnu)', async () => {
    (global as { fetch?: unknown }).fetch = vi
      .fn()
      .mockResolvedValue({ status: 404, ok: false, json: async () => ({}) });
    expect(await makeClient().findByDpeNumber(VALID)).toBeNull();
  });

  it('réessaie sur 500 puis réussit', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({ status: 500, ok: false, json: async () => ({}) })
      .mockResolvedValueOnce(okResponse([{ numero_dpe: VALID }]));
    (global as { fetch?: unknown }).fetch = fetchMock;

    const r = await makeClient({ maxRetries: 1 }).findByDpeNumber(VALID);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(r?.numeroDpe).toBe(VALID);
  });

  it('dégrade en null si toutes les tentatives échouent', async () => {
    (global as { fetch?: unknown }).fetch = vi
      .fn()
      .mockRejectedValue(new Error('network down'));
    expect(await makeClient({ maxRetries: 1 }).findByDpeNumber(VALID)).toBeNull();
  });
});
