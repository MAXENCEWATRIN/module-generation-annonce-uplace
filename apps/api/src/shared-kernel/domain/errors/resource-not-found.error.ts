import { BaseHttpError } from './base-http.error.js';

/** Ressource recherchée introuvable (404). Non utilisée aujourd'hui (module sans persistance) ;
 * conservée pour fidélité de taxonomie avec le reste de la plateforme. */
export class ResourceNotFoundError extends BaseHttpError {
  readonly code = 'resource-not-found';
  readonly status = 404;
  readonly title = 'Ressource introuvable';

  constructor(
    private readonly resource: string,
    private readonly searchedByFieldName: string,
    private readonly searchedByValue: string,
  ) {
    super(`${resource} introuvable (${searchedByFieldName} = ${searchedByValue}).`);
  }

  protected extensions(): Record<string, unknown> {
    return {
      resource: this.resource,
      searchedByFieldName: this.searchedByFieldName,
      searchedByValue: this.searchedByValue,
    };
  }
}
