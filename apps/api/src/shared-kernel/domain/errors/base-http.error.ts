/** Corps de réponse d'erreur, format inspiré de RFC 9457 (Problem Details for HTTP APIs). */
export interface ProblemDetails {
  code: string;
  status: number;
  title: string;
  detail: string;
  timestamp: string;
  [extensionMember: string]: unknown;
}

/**
 * Base commune de toutes les erreurs HTTP du domaine.
 * Chaque sous-classe fixe `code`/`status`/`title` ; `detail` = message de l'erreur.
 */
export abstract class BaseHttpError extends Error {
  abstract readonly code: string;
  abstract readonly status: number;
  abstract readonly title: string;
  readonly timestamp: string;

  protected constructor(detail: string) {
    super(detail);
    this.name = new.target.name;
    this.timestamp = new Date().toISOString();
  }

  /** Membres d'extension RFC 9457 (ex. `missingFields`, `resource`). */
  protected extensions(): Record<string, unknown> {
    return {};
  }

  toProblemDetails(): ProblemDetails {
    return {
      code: this.code,
      status: this.status,
      title: this.title,
      detail: this.message,
      timestamp: this.timestamp,
      ...this.extensions(),
    };
  }
}
