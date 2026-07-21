/** Traduit un statut HTTP ADEME en message clair (quota vs erreur serveur vs introuvable…). */
export function describeAdemeStatus(status: number): string {
  if (status >= 200 && status < 300) return 'OK.';
  switch (status) {
    case 400:
      return 'Requête refusée par l’ADEME (paramètres invalides).';
    case 401:
    case 403:
      return 'Accès ADEME refusé (clé API invalide ou requise pour cette ressource).';
    case 404:
      return 'DPE introuvable dans la base ADEME.';
    case 429:
      return 'Quota ADEME dépassé (trop de requêtes) — réessayez dans quelques instants.';
    default:
      if (status >= 500) {
        return 'Erreur serveur ADEME (indisponibilité temporaire) — ce n’est PAS un problème de quota, réessayez plus tard.';
      }
      return `Réponse ADEME inattendue (HTTP ${status}).`;
  }
}

/** Message pour une erreur réseau / délai dépassé (pas de réponse HTTP). */
export function describeAdemeNetworkError(err: unknown): string {
  if (err instanceof Error && err.name === 'AbortError') {
    return 'Délai dépassé : l’ADEME n’a pas répondu à temps (timeout).';
  }
  return 'ADEME injoignable (problème réseau).';
}

/** Extrait un message d'erreur lisible renvoyé par l'API data-fair, sinon un extrait du corps. */
export function extractAdemeErrorBody(
  parsed: unknown,
  rawText: string,
): string | undefined {
  const obj = parsed as { error?: unknown; message?: unknown } | null;
  const fromJson =
    (typeof obj?.error === 'string' && obj.error) ||
    (typeof obj?.message === 'string' && obj.message);
  if (fromJson) return fromJson;
  const trimmed = rawText.trim();
  return trimmed ? trimmed.slice(0, 300) : undefined;
}
