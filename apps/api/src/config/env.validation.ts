/**
 * Validation des variables d'environnement au démarrage (fail-fast).
 * Volontairement légère (pas de dépendance supplémentaire). La clé ADEME reste OPTIONNELLE.
 */
export function validateEnv(
  config: Record<string, unknown>,
): Record<string, unknown> {
  const errors: string[] = [];

  const baseUrl = (config.ADEME_BASE_URL as string | undefined)?.trim();
  if (baseUrl && !baseUrl.startsWith('https://')) {
    errors.push('ADEME_BASE_URL doit être en HTTPS.');
  }

  const numeric = (key: string) => {
    const raw = config[key];
    if (raw != null && raw !== '' && Number.isNaN(Number(raw))) {
      errors.push(`${key} doit être numérique.`);
    }
  };
  numeric('ADEME_TIMEOUT_MS');
  numeric('ADEME_MAX_RETRIES');
  numeric('THROTTLE_TTL_MS');
  numeric('THROTTLE_LIMIT');

  if (errors.length > 0) {
    throw new Error(`Configuration invalide :\n- ${errors.join('\n- ')}`);
  }
  return config;
}
