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

  const assistantBaseUrl = (config.ASSISTANT_BASE_URL as string | undefined)?.trim();
  if (assistantBaseUrl && !assistantBaseUrl.startsWith('https://')) {
    errors.push('ASSISTANT_BASE_URL doit être en HTTPS.');
  }

  // Assistant activé sans clé : on prévient au démarrage (l'adapter se neutraliserait sinon).
  const assistantEnabled = ['true', '1', 'yes', 'on'].includes(
    ((config.ASSISTANT_ENABLED as string | undefined) ?? '').trim().toLowerCase(),
  );
  const assistantKey = (config.ASSISTANT_API_KEY as string | undefined)?.trim();
  if (assistantEnabled && !assistantKey) {
    errors.push('ASSISTANT_ENABLED=true nécessite ASSISTANT_API_KEY.');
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
  numeric('ASSISTANT_TIMEOUT_MS');
  numeric('ASSISTANT_MAX_RETRIES');
  numeric('ASSISTANT_MAX_OUTPUT_TOKENS');

  if (errors.length > 0) {
    throw new Error(`Configuration invalide :\n- ${errors.join('\n- ')}`);
  }
  return config;
}
