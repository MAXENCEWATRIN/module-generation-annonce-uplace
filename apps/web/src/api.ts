import type { AnnonceDto, ProblemDetailsDto } from '@uplace/shared';

/** Base de l'API : vide => URLs relatives (proxy Vite en dev). */
const API_BASE = import.meta.env.VITE_API_URL ?? '';

/** Erreur applicative normalisée (Problem Details RFC 9457, ou erreur de validation Nest). */
export class ApiError extends Error {
  constructor(
    message: string,
    readonly code: string | null = null,
    readonly details: string[] = [],
    readonly httpStatus: number | null = null,
    readonly title: string | null = null,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

async function toApiError(res: Response): Promise<ApiError> {
  let payload: unknown = null;
  try {
    payload = await res.json();
  } catch {
    return new ApiError(
      `Erreur serveur (HTTP ${res.status}).`,
      null,
      [],
      res.status,
    );
  }

  // Problem Details (RFC 9457) : { code, status, title, detail, timestamp, ...extensions }
  const pd = payload as Partial<ProblemDetailsDto>;
  if (pd && typeof pd.code === 'string' && typeof pd.detail === 'string') {
    const missingFields = pd.missingFields;
    const details = Array.isArray(missingFields)
      ? missingFields.filter((f): f is string => typeof f === 'string')
      : [];
    return new ApiError(pd.detail, pd.code, details, res.status, pd.title ?? null);
  }

  // Erreur de validation Nest (400) : { message: string | string[] }
  const ve = payload as { message?: string | string[] };
  const messages = Array.isArray(ve.message)
    ? ve.message
    : ve.message
      ? [ve.message]
      : [`Erreur (HTTP ${res.status}).`];
  return new ApiError(messages[0], 'VALIDATION_ERROR', messages, res.status);
}

/** Endpoint classique : renvoie le DTO structuré. */
export async function generateAnnonce(form: FormData): Promise<AnnonceDto> {
  const res = await fetch(`${API_BASE}/api/annonce`, {
    method: 'POST',
    body: form,
  });
  if (!res.ok) throw await toApiError(res);
  return (await res.json()) as AnnonceDto;
}

/** Endpoint prettify : renvoie le texte prêt à copier-coller. */
export async function prettifyAnnonce(form: FormData): Promise<string> {
  const res = await fetch(`${API_BASE}/api/annonce/prettify`, {
    method: 'POST',
    body: form,
  });
  if (!res.ok) throw await toApiError(res);
  return res.text();
}

// ⚠️ TEMPORAIRE (debug) — à retirer avec l'endpoint /api/debug/extraction.

export interface DebugExtractedRow {
  field: string;
  value: string | null;
  confidence: number;
  source: string | null;
  raw: string | null;
}

export interface DebugExtractionResult {
  filename?: string;
  byteSize: number;
  charCount: number;
  hasTextLayer: boolean;
  rawText: string;
  extracted: DebugExtractedRow[];
}

/** Renvoie le texte brut du PDF + ce que T1 a capturé champ par champ. */
export async function debugExtraction(
  form: FormData,
): Promise<DebugExtractionResult> {
  const res = await fetch(`${API_BASE}/api/debug/extraction`, {
    method: 'POST',
    body: form,
  });
  if (!res.ok) throw await toApiError(res);
  return (await res.json()) as DebugExtractionResult;
}

export interface AdemeRawResult {
  dataset: string;
  enabled: boolean;
  requestUrl?: string;
  httpStatus?: number;
  /** Message clair sur l'issue (quota, erreur serveur, introuvable…). */
  message?: string;
  total?: number;
  record?: Record<string, unknown> | null;
  /** Message d'erreur renvoyé par l'ADEME (corps de réponse). */
  ademeError?: string;
  /** Erreur réseau / timeout côté appelant. */
  error?: string;
}

/** Renvoie la réponse BRUTE et complète de l'ADEME pour un n° DPE. */
export async function debugAdeme(numeroDpe: string): Promise<AdemeRawResult> {
  const res = await fetch(`${API_BASE}/api/debug/ademe`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ numeroDpe }),
  });
  if (!res.ok) throw await toApiError(res);
  return (await res.json()) as AdemeRawResult;
}
