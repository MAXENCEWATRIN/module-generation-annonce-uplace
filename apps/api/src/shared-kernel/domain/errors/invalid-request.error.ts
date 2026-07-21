import { BaseHttpError } from './base-http.error.js';

/** Requête syntaxiquement correcte mais métier-invalide (400). */
export class InvalidRequestError extends BaseHttpError {
  readonly code = 'invalid-request';
  readonly status = 400;
  readonly title = 'Requête invalide';

  constructor(
    detail: string,
    private readonly resource = 'Resource',
    private readonly extensionMembers: Record<string, unknown> = {},
  ) {
    super(detail);
  }

  protected extensions(): Record<string, unknown> {
    return { resource: this.resource, ...this.extensionMembers };
  }
}
